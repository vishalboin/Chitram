import { STUDIO_BOT_PROFILES } from '../data/boxOfficeAvatars';
import { buildRoundFromQuestion, getPartyReadyQuestions } from './questionBank';
import {
  COUNTDOWN_MS,
  POP_FREEZE_MS,
  PROMPT_SWAP_MS,
  RALLY_SWAP_MS,
  clampPartySettings,
  computeEscalationLevel,
  computePromptPassCap,
  createPartyPlayer,
  generateRoomCode,
  getNextAlivePlayerId,
  pickBotAnswer,
  processTurnSubmission,
  resolveFuseMeltdown,
  rollFuseDurationMs,
  sanitizePlayerName,
} from './partyEngine';
import { RoundPrompt } from '../types/game';
import {
  ArenaPropTheme,
  BoxOfficeAvatarId,
  ClientToServerMessage,
  PartyRoomState,
  ServerToClientMessage,
} from '../types/party';

let cachedPool: ReturnType<typeof getPartyReadyQuestions> | null = null;
function getLocalPool() {
  if (!cachedPool) {
    cachedPool = getPartyReadyQuestions(25);
  }
  return cachedPool;
}

/**
 * Self-contained client-side solo-vs-bots game session using the exact same
 * pure partyEngine rules as the multiplayer server. Acts as an instant fallback
 * whenever the network socket is still connecting or blocked.
 */
export class LocalPartySession {
  public readonly playerId = 'local_player';
  private onMessage: (msg: ServerToClientMessage) => void;
  private state: PartyRoomState | null = null;
  private usedPromptKeys = new Set<string>();
  private activeRoundPrompt: RoundPrompt | null = null;
  private usedCanonicalKeys = new Set<string>();
  private fuseEndsAtMs: number | null = null;
  private turnToken = 0;
  private passSeq = 0;
  private popSeq = 0;
  private calloutSeq = 1;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private botTimers: Array<ReturnType<typeof setTimeout>> = [];

  constructor(onMessage: (msg: ServerToClientMessage) => void) {
    this.onMessage = onMessage;
  }

  public startBotsMatch(params: {
    playerName: string;
    avatarId: BoxOfficeAvatarId;
    maxPlayers: number;
    propTheme?: ArenaPropTheme;
  }): void {
    this.dispose();
    const settings = clampPartySettings({
      maxPlayers: params.maxPlayers,
      propTheme: params.propTheme ?? 'reel-burn',
      isPrivate: true,
      fillWithBots: true,
    });

    const players = [
      createPartyPlayer({
        id: this.playerId,
        name: sanitizePlayerName(params.playerName),
        avatarId: params.avatarId,
        seatIndex: 0,
        startingLives: settings.startingLives,
        isHost: true,
      }),
    ];

    const usedNames = new Set([players[0].name]);
    for (let seat = 1; seat < settings.maxPlayers; seat++) {
      const profile =
        STUDIO_BOT_PROFILES.find((bp) => !usedNames.has(bp.name)) ??
        STUDIO_BOT_PROFILES[seat % STUDIO_BOT_PROFILES.length];
      const botName = usedNames.has(profile.name) ? `Bot ${seat + 1} [BOT]` : profile.name;
      usedNames.add(botName);
      players.push(
        createPartyPlayer({
          id: `local_bot_${seat}`,
          name: botName,
          avatarId: profile.avatarId,
          seatIndex: seat,
          startingLives: settings.startingLives,
          isBot: true,
        })
      );
    }

    this.state = {
      code: generateRoomCode(new Set()),
      phase: 'waiting',
      settings,
      players,
      prompt: null,
      usedAnswers: [],
      holderId: null,
      holderSinceMs: null,
      phaseEndsAtMs: null,
      countdownEndsAtMs: null,
      escalationLevel: 0,
      passCountInPrompt: 0,
      promptPassCap: computePromptPassCap(settings.maxPlayers),
      promptSwapReason: null,
      roundNumber: 0,
      winnerId: null,
      lastPass: null,
      lastPop: null,
      serverNowMs: Date.now(),
    };

    this.beginMatch();
  }

  public handleClientMessage(msg: ClientToServerMessage): void {
    if (!this.state) return;
    switch (msg.type) {
      case 'game:typing':
        this.handleTyping(msg.text);
        break;
      case 'game:submit':
        this.handleSubmit(msg.text);
        break;
      case 'game:play-again':
        if (this.state.phase === 'ended') {
          this.beginMatch();
        }
        break;
      case 'room:leave':
        this.dispose();
        break;
    }
  }

  public dispose(): void {
    this.clearBotTimers();
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.state = null;
    this.activeRoundPrompt = null;
    this.usedCanonicalKeys.clear();
    this.usedPromptKeys.clear();
  }

  private emitState(): void {
    if (!this.state) return;
    this.state.serverNowMs = Date.now();
    const cloned = JSON.parse(JSON.stringify(this.state)) as PartyRoomState;
    this.onMessage({ type: 'room:state', state: cloned });
  }

  private beginMatch(): void {
    if (!this.state) return;
    this.clearBotTimers();
    const now = Date.now();
    for (const p of this.state.players) {
      p.lives = this.state.settings.startingLives;
      p.meterTotal = 0;
      p.meterSegs = [];
      p.liveTyping = '';
      p.lastCallout = undefined;
      p.stats = { passes: 0, rarePasses: 0, popsTaken: 0 };
    }
    this.state.phase = 'countdown';
    this.state.roundNumber = 0;
    this.state.winnerId = null;
    this.state.lastPass = null;
    this.state.lastPop = null;
    this.state.usedAnswers = [];
    this.state.holderId = null;
    this.state.holderSinceMs = null;
    this.state.escalationLevel = 0;
    this.state.promptPassCap = computePromptPassCap(this.state.players.length);
    this.state.promptSwapReason = null;
    this.state.countdownEndsAtMs = now + COUNTDOWN_MS;
    this.state.phaseEndsAtMs = now + COUNTDOWN_MS;

    if (this.tickTimer === null) {
      this.tickTimer = setInterval(() => this.tick(), 120);
    }
    this.emitState();
  }

  private loadNextPrompt(nextHolderOverride?: string | null): void {
    if (!this.state) return;
    this.clearBotTimers();
    const pool = getLocalPool();
    let candidates = pool.filter((item) => !this.usedPromptKeys.has(item.entry.key));
    if (candidates.length === 0) {
      this.usedPromptKeys.clear();
      candidates = pool;
    }

    let roundPrompt: RoundPrompt | null = null;
    for (let attempt = 0; attempt < 8 && !roundPrompt; attempt++) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (!picked) break;
      this.usedPromptKeys.add(picked.entry.key);
      roundPrompt = buildRoundFromQuestion(picked.entry, this.state.roundNumber + 1);
    }

    if (!roundPrompt) {
      roundPrompt = buildRoundFromQuestion(pool[0].entry, this.state.roundNumber + 1)!;
    }

    const now = Date.now();
    const fuseMs = rollFuseDurationMs(this.state.settings);
    const holderId =
      nextHolderOverride &&
      this.state.players.some((p) => p.id === nextHolderOverride && p.lives > 0)
        ? nextHolderOverride
        : getNextAlivePlayerId(this.state.players, null);

    this.activeRoundPrompt = roundPrompt;
    this.usedCanonicalKeys.clear();
    this.fuseEndsAtMs = now + fuseMs;
    this.turnToken += 1;

    this.state.roundNumber += 1;
    this.state.phase = 'playing';
    this.state.prompt = {
      id: roundPrompt.id,
      category: roundPrompt.category,
      shortLabel: roundPrompt.shortLabel,
      prompt: roundPrompt.prompt,
      poolSize: roundPrompt.answers.length,
    };
    const aliveCount = this.state.players.filter((p) => p.lives > 0).length;
    this.state.usedAnswers = [];
    this.state.passCountInPrompt = 0;
    this.state.promptPassCap = computePromptPassCap(aliveCount, roundPrompt.answers.length);
    this.state.promptSwapReason = null;
    this.state.holderId = holderId;
    this.state.holderSinceMs = now;
    this.state.phaseEndsAtMs = null;
    this.state.countdownEndsAtMs = null;
    this.state.escalationLevel = 0;
    for (const p of this.state.players) p.liveTyping = '';

    this.emitState();
    this.scheduleBotTurnIfNeeded();
  }

  private handleTyping(text: string): void {
    if (!this.state || this.state.phase !== 'playing') return;
    if (this.state.holderId !== this.playerId) return;
    const player = this.state.players.find((p) => p.id === this.playerId);
    if (!player) return;
    player.liveTyping = text.slice(0, 40);
    this.emitState();
  }

  private handleSubmit(rawText: string): void {
    if (!this.state || this.state.phase !== 'playing' || !this.activeRoundPrompt || !this.fuseEndsAtMs) {
      return;
    }
    const rem = Math.max(0, this.fuseEndsAtMs - Date.now());
    const res = processTurnSubmission({
      playerId: this.playerId,
      rawInput: rawText,
      prompt: this.activeRoundPrompt,
      usedCanonicalKeys: this.usedCanonicalKeys,
      players: this.state.players,
      holderId: this.state.holderId,
      remainingFuseMs: rem,
      passCountInPrompt: this.state.passCountInPrompt,
      settings: this.state.settings,
    });

    if (!res.accepted) {
      const player = this.state.players.find((p) => p.id === this.playerId);
      if (player) {
        player.lastCallout = {
          id: this.calloutSeq++,
          text: res.reason ?? 'Try another Telugu film!',
          kind: 'error',
        };
      }
      this.onMessage({
        type: 'game:reject',
        playerId: this.playerId,
        reason: res.reason ?? 'Not valid for this prompt.',
        isTrap: Boolean(res.isTrap),
      });
      this.emitState();
      return;
    }

    this.applyAcceptedTurn(this.playerId, res);
  }

  private applyAcceptedTurn(
    playerId: string,
    res: ReturnType<typeof processTurnSubmission>
  ): void {
    if (!this.state) return;
    this.clearBotTimers();
    const now = Date.now();
    const player = this.state.players.find((p) => p.id === playerId);
    if (player) {
      player.lastCallout = {
        id: this.calloutSeq++,
        text: res.gainedLife ? `${res.movieTitle!} · +1 TICKET!` : res.movieTitle!,
        tier: res.tier,
        kind: res.gainedLife ? 'gain-life' : 'pass',
      };
    }

    this.state.usedAnswers = [...this.state.usedAnswers, res.movieTitle!];
    this.state.passCountInPrompt += 1;
    this.state.holderId = res.nextHolderId ?? null;
    this.state.holderSinceMs = now;
    this.state.escalationLevel = 0;
    this.turnToken += 1;
    this.state.lastPass = {
      seq: ++this.passSeq,
      fromPlayerId: playerId,
      toPlayerId: res.nextHolderId ?? playerId,
      movieTitle: res.movieTitle!,
      year: res.year,
      tier: res.tier!,
      meterGain: res.meterGain ?? 120,
      gainedLife: Boolean(res.gainedLife),
      spinDir: this.passSeq % 2 === 0 ? 1 : -1,
    };

    if (res.promptCompleted) {
      this.fuseEndsAtMs = null;
      this.state.phase = 'prompt_swap';
      this.state.promptSwapReason = 'rally';
      this.state.phaseEndsAtMs = now + RALLY_SWAP_MS;
      this.emitState();
      return;
    }

    this.fuseEndsAtMs = now + (res.nextFuseMs ?? this.state.settings.minTurnMs);
    this.emitState();
    this.scheduleBotTurnIfNeeded();
  }

  private scheduleBotTurnIfNeeded(): void {
    if (!this.state || this.state.phase !== 'playing' || !this.activeRoundPrompt || !this.fuseEndsAtMs) {
      return;
    }
    const holder = this.state.players.find((p) => p.id === this.state?.holderId);
    if (!holder || !holder.isBot || holder.lives <= 0) return;

    const token = this.turnToken;
    const remainingMs = Math.max(800, this.fuseEndsAtMs - Date.now());
    const answer = pickBotAnswer(this.activeRoundPrompt, this.usedCanonicalKeys);
    const botPanics = !answer || (remainingMs < 2400 && Math.random() < 0.45);
    if (botPanics) {
      this.botTimers.push(
        setTimeout(() => {
          if (!this.state || this.turnToken !== token || this.state.phase !== 'playing') return;
          holder.liveTyping = 'Thinki';
          this.emitState();
        }, 650)
      );
      return;
    }

    const thinkDelay = Math.min(remainingMs * 0.45, 950 + Math.random() * 1400);
    const totalTypeTime = Math.min(remainingMs * 0.35, Math.max(600, answer.length * 70));
    const steps = Math.min(6, Math.max(2, Math.ceil(answer.length / 3)));

    for (let s = 1; s <= steps; s++) {
      const delay = thinkDelay + (totalTypeTime * s) / steps;
      this.botTimers.push(
        setTimeout(() => {
          if (!this.state || this.turnToken !== token || this.state.phase !== 'playing') return;
          if (this.state.holderId !== holder.id) return;
          holder.liveTyping = answer.slice(0, Math.ceil((answer.length * s) / steps));
          this.emitState();
        }, delay)
      );
    }

    this.botTimers.push(
      setTimeout(() => {
        if (!this.state || this.turnToken !== token || this.state.phase !== 'playing') return;
        if (!this.activeRoundPrompt || !this.fuseEndsAtMs) return;
        const rem = Math.max(0, this.fuseEndsAtMs - Date.now());
        const res = processTurnSubmission({
          playerId: holder.id,
          rawInput: answer,
          prompt: this.activeRoundPrompt,
          usedCanonicalKeys: this.usedCanonicalKeys,
          players: this.state.players,
          holderId: this.state.holderId,
          remainingFuseMs: rem,
          passCountInPrompt: this.state.passCountInPrompt,
          settings: this.state.settings,
        });
        if (res.accepted) {
          this.applyAcceptedTurn(holder.id, res);
        }
      }, thinkDelay + totalTypeTime + 180)
    );
  }

  private tick(): void {
    if (!this.state) return;
    const now = Date.now();
    if (this.state.phase === 'countdown' && this.state.countdownEndsAtMs && now >= this.state.countdownEndsAtMs) {
      this.loadNextPrompt();
      return;
    }

    if (this.state.phase === 'playing' && this.fuseEndsAtMs && this.state.holderSinceMs) {
      const remaining = this.fuseEndsAtMs - now;
      if (remaining <= 0) {
        this.triggerMeltdown();
        return;
      }
      const nextLevel = computeEscalationLevel(now - this.state.holderSinceMs, remaining);
      if (nextLevel !== this.state.escalationLevel) {
        this.state.escalationLevel = nextLevel;
        this.emitState();
      }
      return;
    }

    if (this.state.phase === 'pop_freeze' && this.state.phaseEndsAtMs && now >= this.state.phaseEndsAtMs) {
      const alive = this.state.players.filter((p) => p.lives > 0);
      if (alive.length <= 1) {
        this.state.phase = 'ended';
        this.state.winnerId = alive[0]?.id ?? null;
        this.state.phaseEndsAtMs = null;
        this.emitState();
        return;
      }
      this.state.phase = 'prompt_swap';
      this.state.promptSwapReason = 'meltdown';
      this.state.phaseEndsAtMs = now + PROMPT_SWAP_MS;
      this.emitState();
      return;
    }

    if (this.state.phase === 'prompt_swap' && this.state.phaseEndsAtMs && now >= this.state.phaseEndsAtMs) {
      const nextHolder =
        this.state.promptSwapReason === 'rally' && this.state.holderId
          ? this.state.holderId
          : getNextAlivePlayerId(this.state.players, this.state.holderId);
      this.loadNextPrompt(nextHolder);
    }
  }

  private triggerMeltdown(): void {
    if (!this.state) return;
    this.clearBotTimers();
    this.turnToken += 1;
    const outcome = resolveFuseMeltdown(this.state.players, this.state.holderId);
    if (!outcome) return;

    const victim = this.state.players.find((p) => p.id === outcome.victimId);
    if (victim) {
      victim.lastCallout = {
        id: this.calloutSeq++,
        text: outcome.eliminated ? 'PACK UP!' : 'ASSAM!',
        kind: 'pop',
      };
    }

    const sampleAnswers = (this.activeRoundPrompt?.answers ?? [])
      .filter((a) => !this.usedCanonicalKeys.has(a.canonical.toLowerCase()))
      .slice(0, 3)
      .map((a) => a.canonical);

    this.state.phase = 'pop_freeze';
    this.state.promptSwapReason = 'meltdown';
    this.state.phaseEndsAtMs = Date.now() + POP_FREEZE_MS;
    this.state.escalationLevel = 5;
    this.state.lastPop = {
      seq: ++this.popSeq,
      victimId: outcome.victimId,
      eliminated: outcome.eliminated,
      propTheme: this.state.settings.propTheme,
      remainingLives: outcome.remainingLives,
      sampleAnswers,
    };

    this.emitState();
  }

  private clearBotTimers(): void {
    for (const t of this.botTimers) clearTimeout(t);
    this.botTimers = [];
  }
}
