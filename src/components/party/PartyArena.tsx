import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  ChevronDown,
  Copy,
  Play,
  RotateCcw,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  ClientToServerMessage,
  PartyRoomState,
} from '../../types/party';
import { getBoxOfficeAvatar } from '../../data/boxOfficeAvatars';
import { TIERS } from '../../engine/scoring';
import { useVisualViewport } from '../../hooks/useVisualViewport';
import { computeArenaSeatGeometry } from '../../utils/mobileViewport';
import {
  playPartyMeltdown,
  playPartyPassChime,
  playPartyStagePulse,
  playPartyVictoryFanfare,
} from '../../utils/partySound';
import { ArenaPropCenterpiece, SeatScreenCoord } from './ArenaPropCenterpiece';
import { BoxOfficeAvatarBadge } from './BoxOfficeAvatarBadge';
import { CompactMobileStage } from './CompactMobileStage';
import { TheaterSeat } from './TheaterSeat';

interface PartyArenaProps {
  room: PartyRoomState;
  myPlayerId: string | null;
  rejection: { key: number; reason: string; isTrap: boolean } | null;
  errorMessage: string | null;
  muted: boolean;
  onToggleMute: () => void;
  onSend: (msg: ClientToServerMessage) => void;
  onLeave: () => void;
}

export function PartyArena({
  room,
  myPlayerId,
  rejection,
  errorMessage,
  muted,
  onToggleMute,
  onSend,
  onLeave,
}: PartyArenaProps) {
  const seatStageRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [bounds, setBounds] = useState({ width: 1440, height: 640 });
  const [guessText, setGuessText] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [countdownNum, setCountdownNum] = useState(3);
  const [turnElapsedMs, setTurnElapsedMs] = useState(0);

  const vp = useVisualViewport(inputFocused);
  const isKeyboardCompact = vp.isKeyboardCompact && room.phase !== 'waiting' && room.phase !== 'ended';

  const lastSoundPassRef = useRef(0);
  const lastSoundPopRef = useRef(0);
  const prevLevelRef = useRef(0);
  const prevPhaseRef = useRef(room.phase);
  const prevRoundRef = useRef(room.roundNumber);
  const lastClearedPassSeqRef = useRef(0);
  const clockOffsetRef = useRef(0);

  // Track server-vs-client clock skew cleanly for crisp timer sync
  useEffect(() => {
    clockOffsetRef.current = Date.now() - room.serverNowMs;
  }, [room.serverNowMs]);

  // Measure live seat-stage bounds shared identically by centerpiece & seat ring
  useEffect(() => {
    const el = seatStageRef.current;
    if (!el) return;
    const update = () => {
      setBounds({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Countdown tick display (3, 2, 1)
  useEffect(() => {
    if (room.phase !== 'countdown' || !room.countdownEndsAtMs) return;
    const update = () => {
      const rem = Math.max(0, (room.countdownEndsAtMs ?? 0) - Date.now());
      setCountdownNum(Math.max(1, Math.ceil(rem / 1000)));
    };
    update();
    const t = window.setInterval(update, 100);
    return () => window.clearInterval(t);
  }, [room.phase, room.countdownEndsAtMs]);

  // Live 100ms turn timer ticker synced to room.holderSinceMs
  useEffect(() => {
    if (room.phase !== 'playing' || !room.holderSinceMs) {
      setTurnElapsedMs(0);
      return;
    }
    const tick = () => {
      const estServerNow = Date.now() - clockOffsetRef.current;
      setTurnElapsedMs(Math.max(0, estServerNow - (room.holderSinceMs ?? estServerNow)));
    };
    tick();
    const t = window.setInterval(tick, 100);
    return () => window.clearInterval(t);
  }, [room.phase, room.holderSinceMs, room.holderId]);

  const me = room.players.find((p) => p.id === myPlayerId) ?? null;
  const isHost = Boolean(me?.isHost);
  const isMyTurn = room.phase === 'playing' && room.holderId === myPlayerId;
  const activeHolder = room.players.find((p) => p.id === room.holderId) ?? null;

  // Clear draft ONLY when a brand-new prompt starts or when YOUR own answer passes
  useEffect(() => {
    if (room.roundNumber !== prevRoundRef.current) {
      prevRoundRef.current = room.roundNumber;
      setGuessText('');
      setQueuedNotice(null);
    }
  }, [room.roundNumber]);

  useEffect(() => {
    if (
      room.lastPass &&
      room.lastPass.seq !== lastClearedPassSeqRef.current &&
      room.lastPass.fromPlayerId === myPlayerId
    ) {
      lastClearedPassSeqRef.current = room.lastPass.seq;
      setGuessText('');
      setQueuedNotice(null);
    }
  }, [room.lastPass, myPlayerId]);

  // Keep input focused on desktop only (never pop virtual keyboard unexpectedly on touch phones),
  // and immediately broadcast any pre-typed answer when spotlight arrives
  useEffect(() => {
    if (room.phase === 'playing' && !vp.isTouchDevice && !vp.isMobileWidth) {
      window.setTimeout(() => {
        inputRef.current?.focus({ preventScroll: true });
      }, 20);
    }
    if (isMyTurn) {
      setQueuedNotice(null);
      if (guessText.trim()) {
        onSend({ type: 'game:typing', text: guessText });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMyTurn, room.phase, room.roundNumber, vp.isTouchDevice, vp.isMobileWidth]);

  // Global type-anywhere shortcut during playing phase on hardware keyboards
  useEffect(() => {
    if (room.phase !== 'playing' || vp.isTouchDevice) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (document.activeElement === inputRef.current) return;
      if (e.key.length === 1 && /^[a-zA-Z0-9 '\-]$/.test(e.key)) {
        inputRef.current?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [room.phase, vp.isTouchDevice]);

  // Trigger audio feedback on pass, stage escalation, meltdown, and victory
  useEffect(() => {
    if (room.lastPass && room.lastPass.seq !== lastSoundPassRef.current) {
      lastSoundPassRef.current = room.lastPass.seq;
      playPartyPassChime(room.lastPass.tier, room.lastPass.gainedLife);
    }
  }, [room.lastPass]);

  useEffect(() => {
    if (room.lastPop && room.lastPop.seq !== lastSoundPopRef.current) {
      lastSoundPopRef.current = room.lastPop.seq;
      playPartyMeltdown();
    }
  }, [room.lastPop]);

  useEffect(() => {
    if (room.phase === 'playing' && room.escalationLevel > prevLevelRef.current) {
      playPartyStagePulse(room.escalationLevel);
    }
    prevLevelRef.current = room.escalationLevel;
  }, [room.escalationLevel, room.phase]);

  useEffect(() => {
    if (room.phase === 'ended' && prevPhaseRef.current !== 'ended') {
      playPartyVictoryFanfare();
    }
    prevPhaseRef.current = room.phase;
  }, [room.phase]);

  // Compute elliptical ring coordinates inside seatStageRef with safe margin for taller unboxed mascots & bubbles
  const isCompact = bounds.width < 680;
  const geom = computeArenaSeatGeometry(bounds.width, bounds.height);
  const {
    safePadX,
    safePadYTop,
    safePadYBottom,
    centerX,
    centerY,
    radiusX,
    radiusY,
    propScale,
  } = geom;

  const seatLayout = useMemo(() => {
    const ordered = [...room.players].sort((a, b) => a.seatIndex - b.seatIndex);
    const n = Math.max(1, ordered.length);
    const myIdx = Math.max(
      0,
      ordered.findIndex((p) => p.id === myPlayerId)
    );

    const coords = new Map<string, SeatScreenCoord>();
    ordered.forEach((p, i) => {
      const rel = (i - myIdx + n) % n;
      // Start at bottom-center (PI/2) and distribute clockwise
      const angle = Math.PI / 2 + (rel / n) * Math.PI * 2;
      const rawX = centerX + Math.cos(angle) * radiusX;
      const rawY = centerY + Math.sin(angle) * radiusY;
      coords.set(p.id, {
        id: p.id,
        x: Math.max(safePadX, Math.min(bounds.width - safePadX, rawX)),
        y: Math.max(safePadYTop, Math.min(bounds.height - safePadYBottom, rawY)),
        color: getBoxOfficeAvatar(p.avatarId).color,
      });
    });
    return { ordered, coords };
  }, [room.players, myPlayerId, centerX, centerY, radiusX, radiusY, safePadX, safePadYTop, safePadYBottom, bounds.width, bounds.height]);

  const targetCoord = room.holderId ? seatLayout.coords.get(room.holderId) ?? null : null;
  const winnerCoord = room.winnerId ? seatLayout.coords.get(room.winnerId) ?? null : null;
  const winner = room.winnerId ? room.players.find((p) => p.id === room.winnerId) ?? null : null;

  const isDangerOnMe = isMyTurn && room.escalationLevel >= 4;

  const handleTypingChange = (val: string) => {
    setGuessText(val);
    setQueuedNotice(null);
    if (isMyTurn) {
      onSend({ type: 'game:typing', text: val });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessText.trim()) return;
    if (!isMyTurn) {
      setQueuedNotice('Answer ready — hit Enter when the spotlight hits your seat!');
      return;
    }
    onSend({ type: 'game:submit', text: guessText });
  };

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(room.code).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1400);
  };

  // Compute safety-floor turn timer & Rarity conic ring (Puffer Party style)
  const effectiveFloorMs =
    room.passCountInPrompt >= 16
      ? Math.min(room.settings.minTurnMs, 6000)
      : room.passCountInPrompt >= 12
      ? Math.min(room.settings.minTurnMs, 7500)
      : room.settings.minTurnMs;
  const safeRemainingMs = Math.max(0, effectiveFloorMs - turnElapsedMs);
  const inOvertime = room.phase === 'playing' && safeRemainingMs <= 0;
  const timerDigits = inOvertime
    ? `+${Math.max(1, Math.floor((turnElapsedMs - effectiveFloorMs) / 1000) + 1)}s`
    : `${Math.max(1, Math.ceil(safeRemainingMs / 1000))}s`;

  const meterRingGradient = useMemo(() => {
    const segs = me?.meterSegs ?? [];
    let acc = 0;
    const stops: string[] = [];
    for (const seg of segs) {
      const start = acc;
      acc = Math.min(100, acc + (seg.amount / Math.max(1, room.settings.meterTarget)) * 100);
      stops.push(`${TIERS[seg.tier].color} ${start.toFixed(1)}% ${acc.toFixed(1)}%`);
    }
    stops.push(`#252532 ${acc.toFixed(1)}% 100%`);
    return `conic-gradient(from 0deg, ${stops.join(', ')})`;
  }, [me?.meterSegs, room.settings.meterTarget]);

  const rootViewportStyle = vp.isMobileWidth
    ? {
        position: 'fixed' as const,
        left: 0,
        right: 0,
        top: `${vp.visibleTop}px`,
        height: `${vp.visibleHeight}px`,
      }
    : undefined;

  return (
    <div
      data-keyboard-compact={isKeyboardCompact ? 'true' : 'false'}
      style={rootViewportStyle}
      className="relative flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-[#0E0E11] text-[#F3EFE6]"
    >
      {/* Danger Crimson Edge Vignette shown strictly when hot potato is critical on YOUR seat */}
      {isDangerOnMe && (
        <div
          aria-hidden="true"
          className="animate-edge-throb pointer-events-none fixed inset-0 z-30"
          style={{
            boxShadow: 'inset 0 0 110px rgba(200, 75, 75, 0.7)',
          }}
        />
      )}

      {/* Compact Top HUD Strip */}
      <header
        className={`relative z-30 flex items-center justify-between gap-2 px-3 sm:px-6 ${
          isKeyboardCompact ? 'h-10 pt-0.5' : 'h-14'
        }`}
      >
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onLeave}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2B2B36] bg-[#14141A]/95 px-2.5 text-xs font-medium text-[#C8C4BA] transition-colors hover:border-[#454554] hover:text-[#F3EFE6] whitespace-nowrap shrink-0 ${
              isKeyboardCompact ? 'min-h-[34px]' : 'min-h-[40px] sm:px-3'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Leave</span>
          </button>

          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={`Copy room code ${room.code}`}
            className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2B2B36] bg-[#14141A]/95 px-2.5 font-mono-tabular text-xs font-semibold text-[#E2A83B] transition-colors hover:border-[#E2A83B]/60 whitespace-nowrap shrink-0 ${
              isKeyboardCompact ? 'min-h-[34px]' : 'min-h-[40px] sm:px-3'
            }`}
          >
            <span>{room.code}</span>
            {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Keyboard Dismiss (when typing on mobile) + Mute Audio Control */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isKeyboardCompact && inputFocused && (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                inputRef.current?.blur();
                setInputFocused(false);
              }}
              onClick={() => {
                inputRef.current?.blur();
                setInputFocused(false);
              }}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#2B2B36] bg-[#14141A]/95 px-2.5 text-[11px] font-medium text-[#C8C4BA] hover:text-[#F3EFE6] whitespace-nowrap shrink-0"
            >
              <ChevronDown className="h-3.5 w-3.5" />
              <span>Stage</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
            className={`flex items-center justify-center rounded-lg border border-[#2B2B36] bg-[#14141A]/95 text-[#96938B] transition-colors hover:text-[#F3EFE6] ${
              isKeyboardCompact ? 'min-h-[34px] min-w-[34px]' : 'min-h-[40px] min-w-[40px]'
            }`}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Top-Center Active Cinema Prompt Marquee */}
      <div className="pointer-events-none relative z-30 mx-auto w-full max-w-2xl px-4 text-center">
        {room.phase === 'waiting' && (
          <div className="pointer-events-auto mx-auto inline-flex flex-col items-center rounded-xl border border-[#2B2B36] bg-[#14141A]/95 px-5 py-3 shadow-xl">
            <span className="text-[11px] font-mono-tabular tracking-wider text-[#96938B]">
              WAITING ROOM · {room.players.length}/{room.settings.maxPlayers} SEATED
            </span>
            <p className="mt-1 text-sm font-medium text-[#F3EFE6]">
              Share code <span className="font-mono-tabular font-bold text-[#E2A83B]">{room.code}</span> or add Studio Bots to roll.
            </p>
            {isHost && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {room.players.length < room.settings.maxPlayers && (
                  <button
                    type="button"
                    onClick={() => onSend({ type: 'room:add-bot' })}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#32323D] bg-[#1D1D25] px-3 py-1.5 text-xs font-semibold text-[#F3EFE6] hover:border-[#E2A83B]/60 whitespace-nowrap shrink-0"
                  >
                    <Bot className="h-3.5 w-3.5 text-[#E2A83B]" />
                    <span>Add Bot</span>
                  </button>
                )}
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onSend({ type: 'game:start' })}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E2A83B] px-5 py-1.5 text-xs font-semibold text-[#0E0E11] hover:bg-[#ebb54f] whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>Start Show</span>
                </button>
              </div>
            )}
          </div>
        )}

        {room.phase === 'countdown' && (
          <div className="mx-auto inline-flex flex-col items-center rounded-xl border border-[#E2A83B]/45 bg-[#14141A]/95 px-6 py-3 shadow-xl">
            <span className="text-[11px] font-mono-tabular tracking-wider text-[#E2A83B]">
              ROLLING CAMERA
            </span>
            <span className="font-display text-5xl text-[#F3EFE6]">{countdownNum}</span>
          </div>
        )}

        {(room.phase === 'playing' || room.phase === 'pop_freeze' || room.phase === 'prompt_swap') &&
          room.prompt && (
            <div
              data-testid="party-prompt-card"
              className={`mx-auto rounded-xl border border-[#2B2B36] bg-[#14141A]/95 shadow-[0_10px_28px_rgba(0,0,0,0.65)] ${
                isKeyboardCompact ? 'px-3.5 py-2' : 'px-4 py-2.5 sm:px-5 sm:py-3'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-[10px] font-mono-tabular text-[#96938B] sm:text-[11px]">
                <span>ROUND {room.roundNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#E2A83B]">{room.prompt.category}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {room.passCountInPrompt}/{room.promptPassCap || Math.max(4, room.players.length * 3)} passes
                </span>
              </div>
              <h2
                className={`mt-1 text-balance font-semibold leading-snug text-[#F3EFE6] ${
                  isKeyboardCompact ? 'text-[15px]' : 'text-base sm:text-xl'
                }`}
              >
                {room.prompt.prompt}
              </h2>
              {room.phase === 'pop_freeze' && room.lastPop && (
                <div className="mt-1 text-xs font-medium text-[#F5B0B0]">
                  PRINT MELTED!{' '}
                  {room.lastPop.sampleAnswers.length > 0 && (
                    <span className="text-[#96938B]">
                      · e.g. {room.lastPop.sampleAnswers.join(', ')}
                    </span>
                  )}
                </div>
              )}
              {room.phase === 'prompt_swap' && (
                <div
                  className={`mt-1 text-xs font-medium ${
                    room.promptSwapReason === 'rally' ? 'text-[#4AD885]' : 'text-[#E2A83B]'
                  }`}
                >
                  {room.promptSwapReason === 'rally'
                    ? 'REEL CLEARED! Switching to next prompt…'
                    : 'Loading next reel prompt…'}
                </div>
              )}
            </div>
          )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="relative z-30 mx-auto mt-1.5 max-w-md rounded-lg border border-[#C84B4B] bg-[#241316] px-3 py-1.5 text-center text-xs text-[#F5B0B0]"
        >
          {errorMessage}
        </div>
      )}

      {/* Shared Stage: Full Theatrical Arena Ring OR Keyboard-Safe Horizontal Spotlight Strip on Mobile */}
      {isKeyboardCompact ? (
        <CompactMobileStage
          room={room}
          orderedPlayers={seatLayout.ordered}
          myPlayerId={myPlayerId}
          activeHolder={activeHolder}
          isMyTurn={isMyTurn}
        />
      ) : (
        <div ref={seatStageRef} className="pointer-events-none relative z-20 flex-1 overflow-hidden">
          <ArenaPropCenterpiece
            phase={room.phase}
            escalationLevel={room.escalationLevel}
            sleeping={room.phase === 'waiting'}
            centerX={centerX}
            centerY={centerY}
            width={bounds.width}
            height={bounds.height}
            targetCoord={targetCoord}
            winnerCoord={winnerCoord}
            lastPass={room.lastPass}
            lastPop={room.lastPop}
            scaleFactor={propScale}
          />

          {seatLayout.ordered.map((player) => {
            const coord = seatLayout.coords.get(player.id);
            if (!coord) return null;
            const isActiveHolder = room.phase === 'playing' && room.holderId === player.id;
            const bubbleAlign =
              coord.x < bounds.width * 0.34
                ? 'left'
                : coord.x > bounds.width * 0.66
                ? 'right'
                : 'center';
            return (
              <TheaterSeat
                key={player.id}
                player={player}
                isMe={player.id === myPlayerId}
                isActiveHolder={isActiveHolder}
                escalationLevel={isActiveHolder ? room.escalationLevel : 0}
                faceRight={coord.x <= centerX + 8}
                bubbleAlign={bubbleAlign}
                isWinner={room.phase === 'ended' && room.winnerId === player.id}
                x={coord.x}
                y={coord.y}
                settings={room.settings}
                lastPass={room.lastPass}
                lastPop={room.lastPop}
                rejectionKey={rejection?.key ?? 0}
                compact={isCompact}
              />
            );
          })}
        </div>
      )}

      {/* Bottom Input Dock — Circular Puffer-Style Timer Dial + Always-Editable Input + 5-Stage Fuse Bar */}
      {room.phase === 'playing' && (
        <div
          className={`relative z-30 mx-auto w-full max-w-xl px-3 sm:px-4 ${
            isKeyboardCompact
              ? 'pb-2 pt-0.5'
              : 'pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-1'
          }`}
        >
          {(!isKeyboardCompact || (rejection && isMyTurn) || queuedNotice) && (
            <div
              className={`mb-1 min-h-[16px] text-center text-xs font-semibold ${
                rejection && isMyTurn ? 'text-[#F5B0B0]' : 'text-[#E2A83B]'
              }`}
              role="status"
            >
              {rejection && isMyTurn ? rejection.reason : queuedNotice ?? ''}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className={`flex items-center gap-2.5 rounded-xl border p-1.5 shadow-[0_12px_34px_rgba(0,0,0,0.75)] transition-colors ${
              isDangerOnMe
                ? 'border-[#FF5A4E] bg-[#1E1315]'
                : isMyTurn
                ? 'border-[#E2A83B] bg-[#161512]'
                : guessText.trim()
                ? 'border-[#54472A] bg-[#141310]/95'
                : 'border-[#282832] bg-[#121217]/95'
            }`}
          >
            {/* Circular Chronometer Dial + Rarity Conic Ring (inspired by Krillion Puffer Party) */}
            <div
              data-testid="party-timer-dial"
              title={
                inOvertime
                  ? 'Overtime — 35mm reel can melt at any moment!'
                  : `${timerDigits} safety floor on current turn · Outer ring tracks +1 Ticket bonus`
              }
              className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full"
            >
              {/* Rarity Meter Conic Progress Ring */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full p-[3px]"
                style={{
                  background: meterRingGradient,
                  WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
                  mask: 'radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px))',
                }}
              />
              {/* Inner Radar Scope & Rotating Sweep Hand */}
              <div
                className={`relative flex h-[40px] w-[40px] items-center justify-center overflow-hidden rounded-full border bg-[#0E0E13] ${
                  inOvertime || room.escalationLevel >= 4
                    ? 'border-[#FF5A4E]/75'
                    : isMyTurn
                    ? 'border-[#E2A83B]/70'
                    : 'border-[#2E2E3A]'
                }`}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-[2px] w-1/2 origin-left"
                  style={{
                    background:
                      inOvertime || room.escalationLevel >= 4
                        ? 'linear-gradient(90deg, rgba(255,90,78,0.85), transparent)'
                        : 'linear-gradient(90deg, rgba(226,168,59,0.75), transparent)',
                    animation: `spin ${room.escalationLevel >= 4 ? '0.65s' : '2.2s'} linear infinite`,
                  }}
                />
                <span
                  data-testid="party-timer-digits"
                  className={`relative z-10 font-mono-tabular text-xs font-bold leading-none ${
                    inOvertime || room.escalationLevel >= 4
                      ? 'animate-pulse text-[#FF7B7B]'
                      : isMyTurn
                      ? 'text-[#FFD166]'
                      : 'text-[#C8C4BA]'
                  }`}
                >
                  {timerDigits}
                </span>
              </div>
            </div>

            {/* Input + 5-Stage Stepped Heat Fuse Bar */}
            <div className="relative flex min-w-0 flex-1 flex-col">
              <label htmlFor="party-movie-input" className="sr-only">
                Name a Telugu movie
              </label>
              <input
                ref={inputRef}
                id="party-movie-input"
                type="text"
                readOnly={Boolean(me && me.lives <= 0)}
                value={guessText}
                onFocus={() => {
                  setInputFocused(true);
                  if (typeof window !== 'undefined' && window.scrollY > 0) {
                    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
                  }
                }}
                onBlur={() => setInputFocused(false)}
                onChange={(e) => handleTypingChange(e.target.value)}
                placeholder={
                  me && me.lives <= 0
                    ? 'Eliminated — watching…'
                    : isMyTurn
                    ? isCompact
                      ? 'Type a Telugu movie…'
                      : 'Your spotlight — type a Telugu movie & press Enter…'
                    : activeHolder
                    ? isCompact
                      ? 'Type early for your turn…'
                      : `Type answer early while ${activeHolder.name} goes…`
                    : 'Type a Telugu movie…'
                }
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="words"
                spellCheck={false}
                enterKeyHint="send"
                className="h-10 w-full bg-transparent px-1.5 text-base font-medium text-[#F3EFE6] placeholder:text-[#7A766E] focus:outline-none sm:text-sm"
              />
              {/* 5-Stage Escalation Heat Fuse Bar */}
              <div
                data-testid="party-heat-fuse"
                aria-hidden="true"
                className="h-1 w-full overflow-hidden rounded-full bg-[#24242F]"
              >
                <div
                  className="h-full w-full origin-left transition-[transform,background-color] duration-300"
                  style={{
                    transform: `scaleX(${(room.escalationLevel / 5).toFixed(2)})`,
                    backgroundColor:
                      room.escalationLevel >= 5
                        ? '#FF4D4D'
                        : room.escalationLevel >= 4
                        ? '#F08A32'
                        : '#E2A83B',
                  }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!guessText.trim() || Boolean(me && me.lives <= 0)}
              aria-label={isMyTurn ? 'Pass hot potato' : 'Answer ready for your turn'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isMyTurn
                  ? 'bg-[#E2A83B] text-[#0E0E11] hover:bg-[#ebb54f] disabled:bg-[#2A2A34] disabled:text-[#8E8A80]'
                  : guessText.trim()
                  ? 'border border-[#E2A83B]/55 bg-[#231F16] text-[#E2A83B] hover:bg-[#2B261B]'
                  : 'bg-[#2A2A34] text-[#8E8A80]'
              }`}
            >
              <span>{isMyTurn ? 'Pass' : guessText.trim() ? 'Ready' : 'Wait'}</span>
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}

      {/* Single Focused Victory / Match Over Modal */}
      {room.phase === 'ended' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Match results"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2A83B]/45 bg-[#14141B] p-6 text-center shadow-2xl">
            <div className="text-xs font-mono-tabular tracking-wider text-[#E2A83B]">
              LAST SEAT STANDING
            </div>
            {winner ? (
              <>
                <div className="mt-3 flex justify-center">
                  <BoxOfficeAvatarBadge avatarId={winner.avatarId} size={88} gold active />
                </div>
                <h2 className="mt-3 font-display text-4xl text-[#F3EFE6]">{winner.name}</h2>
                <p className="mt-1 text-xs font-mono-tabular text-[#96938B]">
                  {winner.stats.passes} passes · {winner.stats.rarePasses} rare cuts ·{' '}
                  {winner.lives} tickets left
                </p>
              </>
            ) : (
              <h2 className="mt-3 font-display text-4xl text-[#F3EFE6]">Double Pack Up!</h2>
            )}

            <div className="mt-5 divide-y divide-[#252530] rounded-xl border border-[#252530] bg-[#101015] text-left">
              {[...room.players]
                .sort((a, b) => b.lives - a.lives || b.stats.passes - a.stats.passes)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-3.5 py-2 text-xs"
                  >
                    <span className={p.id === myPlayerId ? 'font-semibold text-[#E2A83B]' : 'text-[#F3EFE6]'}>
                      {p.name}
                    </span>
                    <span className="font-mono-tabular text-[#96938B]">
                      {p.stats.passes} pass · {p.stats.rarePasses} rare
                    </span>
                  </div>
                ))}
            </div>

            <div className="mt-6 flex items-center justify-center gap-3">
              {isHost && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => onSend({ type: 'game:play-again' })}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E2A83B] px-5 py-2.5 text-sm font-semibold text-[#0E0E11] hover:bg-[#ebb54f] whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Play Again</span>
                </button>
              )}
              <button
                type="button"
                onClick={onLeave}
                className="inline-flex min-h-[44px] items-center rounded-xl border border-[#32323D] bg-[#1C1C24] px-5 py-2.5 text-sm font-medium text-[#F3EFE6] hover:border-[#4A4A58] whitespace-nowrap shrink-0"
              >
                Back to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
