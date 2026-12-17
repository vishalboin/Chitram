import { WebSocket } from 'ws';
import { STUDIO_BOT_PROFILES } from '../data/boxOfficeAvatars';
import { buildRoundFromQuestion, getPartyReadyQuestions } from '../engine/questionBank';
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
  sanitizeRoomCode,
} from '../engine/partyEngine';
import { RoundPrompt } from '../types/game';
import {
  ArenaPropTheme,
  BoxOfficeAvatarId,
  ClientToServerMessage,
  PartyPlayer,
  PartyRoomState,
  PartySettings,
  PublicRoomSummary,
  ServerToClientMessage,
} from '../types/party';

interface ClientSession {
  id: string;
  transport: 'ws' | 'http';
  ws: WebSocket | null;
  roomCode: string | null;
  httpQueue: ServerToClientMessage[];
  pollWaiters: Array<() => void>;
  lastSeenAtMs: number;
}

interface InternalRoom {
  state: PartyRoomState;
  usedPromptKeys: Set<string>;
  activeRoundPrompt: RoundPrompt | null;
  usedCanonicalKeys: Set<string>;
  fuseEndsAtMs: number | null;
  turnToken: number;
  passSeq: number;
  popSeq: number;
  calloutSeq: number;
  tickTimer: NodeJS.Timeout | null;
  botTimers: NodeJS.Timeout[];
  cleanupTimer: NodeJS.Timeout | null;
}

let cachedPartyEntries: ReturnType<typeof getPartyReadyQuestions> | null = null;
function getPool() {
  if (!cachedPartyEntries) {
    cachedPartyEntries = getPartyReadyQuestions(25);
  }
  return cachedPartyEntries;
}

export class PartyRoomManager {
  private clients = new Map<string, ClientSession>();
  private rooms = new Map<string, InternalRoom>();
  private nextClientNum = 1;
  private pruneTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.pruneTimer = setInterval(() => {
      this.pruneStaleHttpSessions();
    }, 15_000);
    if (typeof this.pruneTimer.unref === 'function') {
      this.pruneTimer.unref();
    }
  }

  public dispose(): void {
    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
    for (const code of [...this.rooms.keys()]) {
      this.destroyRoom(code);
    }
    for (const client of this.clients.values()) {
      for (const wake of client.pollWaiters) wake();
      client.pollWaiters = [];
    }
    this.clients.clear();
  }

  public handleConnection(ws: WebSocket): string {
    const id = `pl_${this.nextClientNum++}_${Math.random().toString(36).slice(2, 6)}`;
    const session: ClientSession = {
      id,
      transport: 'ws',
      ws,
      roomCode: null,
      httpQueue: [],
      pollWaiters: [],
      lastSeenAtMs: Date.now(),
    };
    this.clients.set(id, session);
    this.sendToSession(session, { type: 'session:welcome', playerId: id });
    this.sendToSession(session, { type: 'rooms:list', rooms: this.getPublicRoomSummaries() });
    return id;
  }

  public createHttpSession(): { clientId: string; events: ServerToClientMessage[] } {
    const id = `pl_${this.nextClientNum++}_${Math.random().toString(36).slice(2, 6)}`;
    const session: ClientSession = {
      id,
      transport: 'http',
      ws: null,
      roomCode: null,
      httpQueue: [],
      pollWaiters: [],
      lastSeenAtMs: Date.now(),
    };
    this.clients.set(id, session);
    this.sendToSession(session, { type: 'session:welcome', playerId: id });
    this.sendToSession(session, { type: 'rooms:list', rooms: this.getPublicRoomSummaries() });
    return {
      clientId: id,
      events: this.drainImmediate(id),
    };
  }

  public hasSession(clientId: string): boolean {
    return this.clients.has(clientId);
  }

  public drainImmediate(clientId: string): ServerToClientMessage[] {
    const session = this.clients.get(clientId);
    if (!session) return [];
    session.lastSeenAtMs = Date.now();
    if (session.httpQueue.length === 0) return [];
    const out = session.httpQueue;
    session.httpQueue = [];
    return out;
  }

  public waitForHttpEvents(
    clientId: string,
    timeoutMs: number = 12_000,
    signal?: AbortSignal
  ): Promise<ServerToClientMessage[]> {
    const session = this.clients.get(clientId);
    if (!session) return Promise.resolve([]);
    session.lastSeenAtMs = Date.now();

    if (session.httpQueue.length > 0) {
      return Promise.resolve(this.drainImmediate(clientId));
    }

    return new Promise((resolve) => {
      let settled = false;
      let timer: NodeJS.Timeout | null = null;

      const finish = () => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        if (signal) signal.removeEventListener('abort', finish);
        const idx = session.pollWaiters.indexOf(finish);
        if (idx !== -1) session.pollWaiters.splice(idx, 1);
        resolve(this.drainImmediate(clientId));
      };

      session.pollWaiters.push(finish);
      timer = setTimeout(finish, timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();
      if (signal) {
        if (signal.aborted) {
          finish();
        } else {
          signal.addEventListener('abort', finish, { once: true });
        }
      }
    });
  }

  public pruneStaleHttpSessions(maxIdleMs: number = 45_000): void {
    const now = Date.now();
    for (const [id, session] of [...this.clients.entries()]) {
      if (session.transport !== 'http') continue;
      if (session.pollWaiters.length > 0) continue;
      if (now - session.lastSeenAtMs > maxIdleMs) {
        this.handleDisconnect(id);
      }
    }
  }

  public handleDisconnect(clientId: string): void {
    const session = this.clients.get(clientId);
    if (!session) return;
    if (session.roomCode) {
      this.leaveRoom(clientId);
    }
    for (const wake of session.pollWaiters) wake();
    session.pollWaiters = [];
    this.clients.delete(clientId);
  }

  public handleMessage(clientId: string, raw: string): void {
    const session = this.clients.get(clientId);
    if (!session) return;
    session.lastSeenAtMs = Date.now();

    let msg: ClientToServerMessage;
    try {
      msg = JSON.parse(raw) as ClientToServerMessage;
    } catch {
      this.sendToSession(session, { type: 'room:error', message: 'Invalid message format.' });
      return;
    }

    switch (msg.type) {
      case 'rooms:list':
        this.sendToSession(session, { type: 'rooms:list', rooms: this.getPublicRoomSummaries() });
        break;
      case 'room:create':
        this.createRoom(clientId, msg.playerName, msg.avatarId, msg.settings);
        break;
      case 'room:join':
        this.joinRoom(clientId, msg.code, msg.playerName, msg.avatarId);
        break;
      case 'room:quickplay':
        this.quickPlay(
          clientId,
          msg.playerName,
          msg.avatarId,
          msg.maxPlayers,
          msg.propTheme,
          Boolean(msg.soloWithBots)
        );
        break;
      case 'room:leave':
        this.leaveRoom(clientId);
        break;
      case 'room:update-settings':
        this.updateSettings(clientId, msg.settings);
        break;
      case 'room:add-bot':
        this.addBotToRoom(clientId);
        break;
      case 'room:remove-bot':
        this.removeBotFromRoom(clientId, msg.botId);
        break;
      case 'game:start':
        this.startGame(clientId);
        break;
      case 'game:play-again':
        this.playAgain(clientId);
        break;
      case 'game:typing':
        this.handleTyping(clientId, msg.text);
        break;
      case 'game:submit':
        this.handleSubmit(clientId, msg.text);
        break;
    }
  }

  private sendToSession(session: ClientSession, payload: ServerToClientMessage): void {
    if (session.transport === 'ws') {
      if (session.ws && session.ws.readyState === WebSocket.OPEN) {
        session.ws.send(JSON.stringify(payload));
      }
      return;
    }

    // HTTP transport: enqueue a snapshot-safe clone and wake long-poll waiters
    const cloned = JSON.parse(JSON.stringify(payload)) as ServerToClientMessage;
    session.httpQueue.push(cloned);
    if (session.httpQueue.length > 64) {
      session.httpQueue.splice(0, session.httpQueue.length - 64);
    }
    if (session.pollWaiters.length > 0) {
      const waiters = [...session.pollWaiters];
      for (const wake of waiters) wake();
    }
  }

  private broadcastRoom(room: InternalRoom): void {
    room.state.serverNowMs = Date.now();
    const payload: ServerToClientMessage = { type: 'room:state', state: room.state };
    const encoded = JSON.stringify(payload);
    for (const p of room.state.players) {
      if (p.isBot) continue;
      const client = this.clients.get(p.id);
      if (!client) continue;
      if (client.transport === 'ws') {
        if (client.ws && client.ws.readyState === WebSocket.OPEN) {
          client.ws.send(encoded);
        }
      } else {
        this.sendToSession(client, payload);
      }
    }
  }

  private broadcastPublicRooms(): void {
    const rooms = this.getPublicRoomSummaries();
    const payload: ServerToClientMessage = { type: 'rooms:list', rooms };
    const encoded = JSON.stringify(payload);
    for (const c of this.clients.values()) {
      if (c.roomCode) continue;
      if (c.transport === 'ws') {
        if (c.ws && c.ws.readyState === WebSocket.OPEN) {
          c.ws.send(encoded);
        }
      } else {
        this.sendToSession(c, payload);
      }
    }
  }

  public getPublicRoomSummaries(): PublicRoomSummary[] {
    const list: PublicRoomSummary[] = [];
    for (const room of this.rooms.values()) {
      if (room.state.settings.isPrivate) continue;
      const humans = room.state.players.filter((p) => !p.isBot && p.connected);
      if (humans.length === 0) continue;
      const host = room.state.players.find((p) => p.isHost) ?? room.state.players[0];
      list.push({
        code: room.state.code,
        hostName: host?.name ?? 'Host',
        playerCount: room.state.players.length,
        maxPlayers: room.state.settings.maxPlayers,
        phase: room.state.phase,
        propTheme: room.state.settings.propTheme,
      });
    }
    return list.slice(0, 24);
  }

  private createRoom(
    clientId: string,
    playerName: string,
    avatarId: BoxOfficeAvatarId,
    partialSettings: Partial<PartySettings>
  ): InternalRoom | null {
    const session = this.clients.get(clientId);
    if (!session) return null;
    if (session.roomCode) {
      this.leaveRoom(clientId);
    }

    const code = generateRoomCode(new Set(this.rooms.keys()));
    const settings = clampPartySettings(partialSettings);
    const player = createPartyPlayer({
      id: clientId,
      name: sanitizePlayerName(playerName),
      avatarId,
      seatIndex: 0,
      startingLives: settings.startingLives,
      isHost: true,
    });

    const room: InternalRoom = {
      state: {
        code,
        phase: 'waiting',
        settings,
        players: [player],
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
      },
      usedPromptKeys: new Set<string>(),
      activeRoundPrompt: null,
      usedCanonicalKeys: new Set<string>(),
      fuseEndsAtMs: null,
      turnToken: 0,
      passSeq: 0,
      popSeq: 0,
      calloutSeq: 1,
      tickTimer: null,
      botTimers: [],
      cleanupTimer: null,
    };

    this.rooms.set(code, room);
    session.roomCode = code;

    this.broadcastRoom(room);
    this.broadcastPublicRooms();
    return room;
  }

  private joinRoom(
    clientId: string,
    rawCode: string,
    playerName: string,
    avatarId: BoxOfficeAvatarId
  ): void {
    const session = this.clients.get(clientId);
    if (!session) return;
    const code = sanitizeRoomCode(rawCode);
    const room = this.rooms.get(code);
    if (!room) {
      this.sendToSession(session, { type: 'room:error', message: `Room ${code || '????'} not found.` });
      return;
    }

    if (session.roomCode && session.roomCode !== code) {
      this.leaveRoom(clientId);
    }

    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }

    const existing = room.state.players.find((p) => p.id === clientId);
    if (existing) {
      existing.connected = true;
      session.roomCode = code;
      this.broadcastRoom(room);
      return;
    }

    if (room.state.players.length >= room.state.settings.maxPlayers) {
      // If bots are occupying seats in waiting phase, replace a bot so a human can enter
      const removableBotIdx =
        room.state.phase === 'waiting'
          ? room.state.players.findIndex((p) => p.isBot)
          : -1;
      if (removableBotIdx !== -1) {
        room.state.players.splice(removableBotIdx, 1);
      } else {
        this.sendToSession(session, { type: 'room:error', message: `Room ${code} is full.` });
        return;
      }
    }

    const usedSeats = new Set(room.state.players.map((p) => p.seatIndex));
    let seatIndex = 0;
    while (usedSeats.has(seatIndex)) seatIndex++;

    const joined = createPartyPlayer({
      id: clientId,
      name: sanitizePlayerName(playerName),
      avatarId,
      seatIndex,
      startingLives: room.state.phase === 'waiting' ? room.state.settings.startingLives : 0,
      isHost: room.state.players.every((p) => p.isBot),
    });

    room.state.players.push(joined);
    room.state.players.sort((a, b) => a.seatIndex - b.seatIndex);
    session.roomCode = code;

    this.broadcastRoom(room);
    this.broadcastPublicRooms();
  }

  private quickPlay(
    clientId: string,
    playerName: string,
    avatarId: BoxOfficeAvatarId,
    maxPlayers: number,
    propTheme: ArenaPropTheme,
    soloWithBots: boolean
  ): void {
    const targetSize = Math.min(8, Math.max(2, Math.round(maxPlayers || 4)));

    if (!soloWithBots) {
      // Look for an open public waiting room matching size
      for (const room of this.rooms.values()) {
        if (
          !room.state.settings.isPrivate &&
          room.state.phase === 'waiting' &&
          room.state.players.length < room.state.settings.maxPlayers &&
          room.state.players.some((p) => !p.isBot && p.connected)
        ) {
          this.joinRoom(clientId, room.state.code, playerName, avatarId);
          return;
        }
      }
    }

    const room = this.createRoom(clientId, playerName, avatarId, {
      maxPlayers: targetSize,
      propTheme,
      isPrivate: soloWithBots,
      fillWithBots: soloWithBots,
    });
    if (!room) return;

    if (soloWithBots) {
      this.fillRoomWithBots(room);
      this.beginMatch(room);
    }
  }

  private leaveRoom(clientId: string): void {
    const session = this.clients.get(clientId);
    if (!session || !session.roomCode) return;
    const room = this.rooms.get(session.roomCode);
    session.roomCode = null;
    if (!room) return;

    const idx = room.state.players.findIndex((p) => p.id === clientId);
    if (idx === -1) return;

    const wasHost = room.state.players[idx].isHost;
    if (room.state.phase === 'waiting' || room.state.phase === 'ended') {
      room.state.players.splice(idx, 1);
    } else {
      room.state.players[idx].connected = false;
      room.state.players[idx].lives = 0;
      if (room.state.holderId === clientId) {
        const nextId = getNextAlivePlayerId(room.state.players, clientId);
        if (nextId) {
          room.state.holderId = nextId;
          room.state.holderSinceMs = Date.now();
          this.scheduleBotTurnIfNeeded(room);
        }
      }
    }

    const connectedHumans = room.state.players.filter((p) => !p.isBot && p.connected);
    if (connectedHumans.length === 0) {
      this.destroyRoom(room.state.code);
      this.broadcastPublicRooms();
      return;
    }

    if (wasHost) {
      connectedHumans[0].isHost = true;
    }

    this.broadcastRoom(room);
    this.broadcastPublicRooms();
  }

  private updateSettings(clientId: string, partial: Partial<PartySettings>): void {
    const room = this.getHostRoom(clientId);
    if (!room) return;
    const next = clampPartySettings({ ...room.state.settings, ...partial });
    room.state.settings = next;
    if (room.state.phase === 'waiting') {
      for (const p of room.state.players) {
        p.lives = next.startingLives;
      }
    }
    this.broadcastRoom(room);
    this.broadcastPublicRooms();
  }

  private addBotToRoom(clientId: string): void {
    const room = this.getHostRoom(clientId);
    if (!room || room.state.phase !== 'waiting') return;
    if (room.state.players.length >= room.state.settings.maxPlayers) return;
    this.addSingleBot(room);
    this.broadcastRoom(room);
  }

  private removeBotFromRoom(clientId: string, botId: string): void {
    const room = this.getHostRoom(clientId);
    if (!room || room.state.phase !== 'waiting') return;
    const idx = room.state.players.findIndex((p) => p.id === botId && p.isBot);
    if (idx !== -1) {
      room.state.players.splice(idx, 1);
      this.broadcastRoom(room);
    }
  }

  private addSingleBot(room: InternalRoom): boolean {
    if (room.state.players.length >= room.state.settings.maxPlayers) return false;
    const usedSeats = new Set(room.state.players.map((p) => p.seatIndex));
    let seatIndex = 0;
    while (usedSeats.has(seatIndex)) seatIndex++;

    const usedNames = new Set(room.state.players.map((p) => p.name));
    const profile =
      STUDIO_BOT_PROFILES.find((bp) => !usedNames.has(bp.name)) ??
      STUDIO_BOT_PROFILES[room.state.players.length % STUDIO_BOT_PROFILES.length];

    const bot = createPartyPlayer({
      id: `bot_${seatIndex}_${Math.random().toString(36).slice(2, 6)}`,
      name: usedNames.has(profile.name) ? `Bot ${seatIndex + 1} [BOT]` : profile.name,
      avatarId: profile.avatarId,
      seatIndex,
      startingLives: room.state.settings.startingLives,
      isBot: true,
    });
    room.state.players.push(bot);
    room.state.players.sort((a, b) => a.seatIndex - b.seatIndex);
    return true;
  }

  private fillRoomWithBots(room: InternalRoom): void {
    while (room.state.players.length < room.state.settings.maxPlayers) {
      if (!this.addSingleBot(room)) break;
    }
  }

  private getHostRoom(clientId: string): InternalRoom | null {
    const session = this.clients.get(clientId);
    if (!session?.roomCode) return null;
    const room = this.rooms.get(session.roomCode);
    if (!room) return null;
    const player = room.state.players.find((p) => p.id === clientId);
    if (!player?.isHost) return null;
    return room;
  }

  private startGame(clientId: string): void {
    const room = this.getHostRoom(clientId);
    if (!room || room.state.phase !== 'waiting') return;
    if (room.state.settings.fillWithBots && room.state.players.length < room.state.settings.maxPlayers) {
      this.fillRoomWithBots(room);
    }
    if (room.state.players.length < 2) {
      const session = this.clients.get(clientId);
      if (session) {
        this.sendToSession(session, {
          type: 'room:error',
          message: 'Need at least 2 players (or add a Studio Bot) to start.',
        });
      }
      return;
    }
    this.beginMatch(room);
  }

  private playAgain(clientId: string): void {
    const room = this.getHostRoom(clientId);
    if (!room || room.state.phase !== 'ended') return;
    this.beginMatch(room);
  }

  private beginMatch(room: InternalRoom): void {
    this.clearBotTimers(room);
    const now = Date.now();
    for (const p of room.state.players) {
      p.lives = room.state.settings.startingLives;
      p.meterTotal = 0;
      p.meterSegs = [];
      p.liveTyping = '';
      p.lastCallout = undefined;
      p.stats = { passes: 0, rarePasses: 0, popsTaken: 0 };
    }
    room.state.phase = 'countdown';
    room.state.roundNumber = 0;
    room.state.winnerId = null;
    room.state.lastPass = null;
    room.state.lastPop = null;
    room.state.usedAnswers = [];
    room.state.holderId = null;
    room.state.holderSinceMs = null;
    room.state.escalationLevel = 0;
    room.state.promptPassCap = computePromptPassCap(room.state.players.length);
    room.state.promptSwapReason = null;
    room.state.countdownEndsAtMs = now + COUNTDOWN_MS;
    room.state.phaseEndsAtMs = now + COUNTDOWN_MS;

    this.ensureTickLoop(room);
    this.broadcastRoom(room);
    this.broadcastPublicRooms();
  }

  private loadNextPrompt(room: InternalRoom, nextHolderOverride?: string | null): void {
    this.clearBotTimers(room);
    const pool = getPool();
    let candidates = pool.filter((item) => !room.usedPromptKeys.has(item.entry.key));
    if (candidates.length === 0) {
      room.usedPromptKeys.clear();
      candidates = pool;
    }

    let roundPrompt: RoundPrompt | null = null;
    for (let attempt = 0; attempt < 8 && !roundPrompt; attempt++) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (!picked) break;
      room.usedPromptKeys.add(picked.entry.key);
      roundPrompt = buildRoundFromQuestion(picked.entry, room.state.roundNumber + 1);
    }

    if (!roundPrompt) {
      const fallback = pool[0];
      roundPrompt = buildRoundFromQuestion(fallback.entry, room.state.roundNumber + 1)!;
    }

    const now = Date.now();
    const fuseMs = rollFuseDurationMs(room.state.settings);
    const holderId =
      nextHolderOverride &&
      room.state.players.some((p) => p.id === nextHolderOverride && p.lives > 0)
        ? nextHolderOverride
        : getNextAlivePlayerId(room.state.players, null);

    room.activeRoundPrompt = roundPrompt;
    room.usedCanonicalKeys.clear();
    room.fuseEndsAtMs = now + fuseMs;
    room.turnToken += 1;

    room.state.roundNumber += 1;
    room.state.phase = 'playing';
    room.state.prompt = {
      id: roundPrompt.id,
      category: roundPrompt.category,
      shortLabel: roundPrompt.shortLabel,
      prompt: roundPrompt.prompt,
      poolSize: roundPrompt.answers.length,
    };
    const aliveCount = room.state.players.filter((p) => p.lives > 0).length;
    room.state.usedAnswers = [];
    room.state.passCountInPrompt = 0;
    room.state.promptPassCap = computePromptPassCap(aliveCount, roundPrompt.answers.length);
    room.state.promptSwapReason = null;
    room.state.holderId = holderId;
    room.state.holderSinceMs = now;
    room.state.phaseEndsAtMs = null;
    room.state.countdownEndsAtMs = null;
    room.state.escalationLevel = 0;

    for (const p of room.state.players) {
      p.liveTyping = '';
    }

    this.broadcastRoom(room);
    this.scheduleBotTurnIfNeeded(room);
  }

  private handleTyping(clientId: string, text: string): void {
    const session = this.clients.get(clientId);
    if (!session?.roomCode) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.state.phase !== 'playing') return;
    if (room.state.holderId !== clientId) return;

    const player = room.state.players.find((p) => p.id === clientId);
    if (!player) return;
    player.liveTyping = text.slice(0, 40);
    this.broadcastRoom(room);
  }

  private handleSubmit(clientId: string, rawText: string): void {
    const session = this.clients.get(clientId);
    if (!session?.roomCode) return;
    const room = this.rooms.get(session.roomCode);
    if (!room || room.state.phase !== 'playing' || !room.activeRoundPrompt || !room.fuseEndsAtMs) {
      return;
    }

    const now = Date.now();
    const remainingFuseMs = Math.max(0, room.fuseEndsAtMs - now);

    const res = processTurnSubmission({
      playerId: clientId,
      rawInput: rawText,
      prompt: room.activeRoundPrompt,
      usedCanonicalKeys: room.usedCanonicalKeys,
      players: room.state.players,
      holderId: room.state.holderId,
      remainingFuseMs,
      passCountInPrompt: room.state.passCountInPrompt,
      settings: room.state.settings,
    });

    if (!res.accepted) {
      const player = room.state.players.find((p) => p.id === clientId);
      if (player) {
        player.lastCallout = {
          id: room.calloutSeq++,
          text: res.reason ?? 'Try another Telugu film!',
          kind: 'error',
        };
      }
      this.sendToSession(session, {
        type: 'game:reject',
        playerId: clientId,
        reason: res.reason ?? 'Not valid for this prompt.',
        isTrap: Boolean(res.isTrap),
      });
      this.broadcastRoom(room);
      return;
    }

    this.applyAcceptedTurn(room, clientId, res);
  }

  private applyAcceptedTurn(
    room: InternalRoom,
    playerId: string,
    res: ReturnType<typeof processTurnSubmission>
  ): void {
    this.clearBotTimers(room);
    const now = Date.now();
    const player = room.state.players.find((p) => p.id === playerId);
    if (player) {
      player.lastCallout = {
        id: room.calloutSeq++,
        text: res.gainedLife
          ? `${res.movieTitle!} · +1 TICKET!`
          : res.movieTitle!,
        tier: res.tier,
        kind: res.gainedLife ? 'gain-life' : 'pass',
      };
    }

    room.state.usedAnswers = [...room.state.usedAnswers, res.movieTitle!];
    room.state.passCountInPrompt += 1;
    room.state.holderId = res.nextHolderId ?? null;
    room.state.holderSinceMs = now;
    room.state.escalationLevel = 0;
    room.turnToken += 1;
    room.state.lastPass = {
      seq: ++room.passSeq,
      fromPlayerId: playerId,
      toPlayerId: res.nextHolderId ?? playerId,
      movieTitle: res.movieTitle!,
      year: res.year,
      tier: res.tier!,
      meterGain: res.meterGain ?? 120,
      gainedLife: Boolean(res.gainedLife),
      spinDir: room.passSeq % 2 === 0 ? 1 : -1,
    };

    if (res.promptCompleted) {
      room.fuseEndsAtMs = null;
      room.state.phase = 'prompt_swap';
      room.state.promptSwapReason = 'rally';
      room.state.phaseEndsAtMs = now + RALLY_SWAP_MS;
      this.broadcastRoom(room);
      return;
    }

    room.fuseEndsAtMs = now + (res.nextFuseMs ?? room.state.settings.minTurnMs);
    this.broadcastRoom(room);
    this.scheduleBotTurnIfNeeded(room);
  }

  private scheduleBotTurnIfNeeded(room: InternalRoom): void {
    if (room.state.phase !== 'playing' || !room.activeRoundPrompt || !room.fuseEndsAtMs) return;
    const holder = room.state.players.find((p) => p.id === room.state.holderId);
    if (!holder || !holder.isBot || holder.lives <= 0) return;

    const token = room.turnToken;
    const remainingMs = Math.max(800, room.fuseEndsAtMs - Date.now());
    const answer = pickBotAnswer(room.activeRoundPrompt, room.usedCanonicalKeys);

    // Bots occasionally freeze under extreme time pressure (< 2.5s) or if pool exhausted
    const botPanics = !answer || (remainingMs < 2400 && Math.random() < 0.45);
    if (botPanics) {
      const bluff = 'Thinking...';
      const t = setTimeout(() => {
        if (room.turnToken !== token || room.state.phase !== 'playing') return;
        holder.liveTyping = bluff.slice(0, 6);
        this.broadcastRoom(room);
      }, 650);
      room.botTimers.push(t);
      return;
    }

    const thinkDelay = Math.min(remainingMs * 0.45, 950 + Math.random() * 1400);
    const totalTypeTime = Math.min(remainingMs * 0.35, Math.max(600, answer.length * 70));
    const steps = Math.min(6, Math.max(2, Math.ceil(answer.length / 3)));

    for (let s = 1; s <= steps; s++) {
      const delay = thinkDelay + (totalTypeTime * s) / steps;
      const t = setTimeout(() => {
        if (room.turnToken !== token || room.state.phase !== 'playing') return;
        if (room.state.holderId !== holder.id) return;
        const charCount = Math.ceil((answer.length * s) / steps);
        holder.liveTyping = answer.slice(0, charCount);
        this.broadcastRoom(room);
      }, delay);
      room.botTimers.push(t);
    }

    const submitTimer = setTimeout(() => {
      if (room.turnToken !== token || room.state.phase !== 'playing') return;
      if (!room.activeRoundPrompt || !room.fuseEndsAtMs) return;
      const rem = Math.max(0, room.fuseEndsAtMs - Date.now());
      const res = processTurnSubmission({
        playerId: holder.id,
        rawInput: answer,
        prompt: room.activeRoundPrompt,
        usedCanonicalKeys: room.usedCanonicalKeys,
        players: room.state.players,
        holderId: room.state.holderId,
        remainingFuseMs: rem,
        passCountInPrompt: room.state.passCountInPrompt,
        settings: room.state.settings,
      });
      if (res.accepted) {
        this.applyAcceptedTurn(room, holder.id, res);
      }
    }, thinkDelay + totalTypeTime + 180);

    room.botTimers.push(submitTimer);
  }

  private ensureTickLoop(room: InternalRoom): void {
    if (room.tickTimer) return;
    room.tickTimer = setInterval(() => this.tickRoom(room), 120);
  }

  private tickRoom(room: InternalRoom): void {
    const now = Date.now();
    const { state } = room;

    if (state.phase === 'countdown' && state.countdownEndsAtMs && now >= state.countdownEndsAtMs) {
      this.loadNextPrompt(room);
      return;
    }

    if (state.phase === 'playing' && room.fuseEndsAtMs && state.holderSinceMs) {
      const remaining = room.fuseEndsAtMs - now;
      if (remaining <= 0) {
        this.triggerMeltdown(room);
        return;
      }

      const nextLevel = computeEscalationLevel(now - state.holderSinceMs, remaining);
      if (nextLevel !== state.escalationLevel) {
        state.escalationLevel = nextLevel;
        this.broadcastRoom(room);
      }
      return;
    }

    if (state.phase === 'pop_freeze' && state.phaseEndsAtMs && now >= state.phaseEndsAtMs) {
      const alive = state.players.filter((p) => p.lives > 0);
      if (alive.length <= 1) {
        state.phase = 'ended';
        state.winnerId = alive[0]?.id ?? null;
        state.phaseEndsAtMs = null;
        this.broadcastRoom(room);
        return;
      }
      state.phase = 'prompt_swap';
      state.promptSwapReason = 'meltdown';
      state.phaseEndsAtMs = now + PROMPT_SWAP_MS;
      this.broadcastRoom(room);
      return;
    }

    if (state.phase === 'prompt_swap' && state.phaseEndsAtMs && now >= state.phaseEndsAtMs) {
      const nextHolder =
        state.promptSwapReason === 'rally' && state.holderId
          ? state.holderId
          : getNextAlivePlayerId(state.players, state.holderId);
      this.loadNextPrompt(room, nextHolder);
    }
  }

  private triggerMeltdown(room: InternalRoom): void {
    this.clearBotTimers(room);
    room.turnToken += 1;
    const outcome = resolveFuseMeltdown(room.state.players, room.state.holderId);
    if (!outcome) return;

    const victim = room.state.players.find((p) => p.id === outcome.victimId);
    if (victim) {
      victim.lastCallout = {
        id: room.calloutSeq++,
        text: outcome.eliminated ? 'PACK UP!' : 'ASSAM!',
        kind: 'pop',
      };
    }

    const usedSet = room.usedCanonicalKeys;
    const sampleAnswers = (room.activeRoundPrompt?.answers ?? [])
      .filter((a) => !usedSet.has(a.canonical.toLowerCase()))
      .slice(0, 3)
      .map((a) => a.canonical);

    room.state.phase = 'pop_freeze';
    room.state.promptSwapReason = 'meltdown';
    room.state.phaseEndsAtMs = Date.now() + POP_FREEZE_MS;
    room.state.escalationLevel = 5;
    room.state.lastPop = {
      seq: ++room.popSeq,
      victimId: outcome.victimId,
      eliminated: outcome.eliminated,
      propTheme: room.state.settings.propTheme,
      remainingLives: outcome.remainingLives,
      sampleAnswers,
    };

    this.broadcastRoom(room);
  }

  private clearBotTimers(room: InternalRoom): void {
    for (const t of room.botTimers) clearTimeout(t);
    room.botTimers = [];
  }

  private destroyRoom(code: string): void {
    const room = this.rooms.get(code);
    if (!room) return;
    this.clearBotTimers(room);
    if (room.tickTimer) clearInterval(room.tickTimer);
    if (room.cleanupTimer) clearTimeout(room.cleanupTimer);
    this.rooms.delete(code);
  }
}
