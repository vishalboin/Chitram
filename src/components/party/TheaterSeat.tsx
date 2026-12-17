import { useEffect, useRef, useState } from 'react';
import { Crown, Ticket } from 'lucide-react';
import { PartyPlayer, PartyPassEvent, PartyPopEvent, PartySettings } from '../../types/party';
import { TIERS } from '../../engine/scoring';
import { BoxOfficeAvatarBadge } from './BoxOfficeAvatarBadge';

interface TheaterSeatProps {
  player: PartyPlayer;
  isMe: boolean;
  isActiveHolder: boolean;
  escalationLevel?: 0 | 1 | 2 | 3 | 4 | 5;
  faceRight?: boolean;
  bubbleAlign?: 'left' | 'center' | 'right';
  isWinner: boolean;
  x: number;
  y: number;
  settings: PartySettings;
  lastPass: PartyPassEvent | null;
  lastPop: PartyPopEvent | null;
  rejectionKey: number;
  compact?: boolean;
}

interface FloatingBadge {
  id: number;
  text: string;
  color: string;
}

export function TheaterSeat({
  player,
  isMe,
  isActiveHolder,
  escalationLevel = 0,
  faceRight = true,
  bubbleAlign = 'center',
  isWinner,
  x,
  y,
  settings,
  lastPass,
  lastPop,
  rejectionKey,
  compact = false,
}: TheaterSeatProps) {
  const [hitState, setHitState] = useState<'idle' | 'hit' | 'dizzy' | 'shakeoff'>('idle');
  const [poppedTicketIdx, setPoppedTicketIdx] = useState<number | null>(null);
  const [gainedTicketIdx, setGainedTicketIdx] = useState<number | null>(null);
  const [joltKey, setJoltKey] = useState(0);
  const [floatingBadges, setFloatingBadges] = useState<FloatingBadge[]>([]);

  const lastPassSeqRef = useRef(0);
  const lastPopSeqRef = useRef(0);
  const badgeSeqRef = useRef(1);

  const isEliminated = player.lives <= 0;

  // Trigger rising tier/ticket badge when this player passes
  useEffect(() => {
    if (!lastPass || lastPass.seq === lastPassSeqRef.current) return;
    if (lastPass.fromPlayerId !== player.id) return;
    lastPassSeqRef.current = lastPass.seq;

    const id = badgeSeqRef.current++;
    const tierMeta = TIERS[lastPass.tier];
    const label = lastPass.gainedLife
      ? `${tierMeta.label} · +1 Ticket!`
      : `${tierMeta.label} · +${lastPass.meterGain}`;

    setFloatingBadges((prev) => [...prev.slice(-2), { id, text: label, color: tierMeta.color }]);
    if (lastPass.gainedLife) {
      setGainedTicketIdx(player.lives - 1);
      const t = window.setTimeout(() => setGainedTicketIdx(null), 900);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setFloatingBadges((prev) => prev.filter((b) => b.id !== id));
    }, 1700);
    return () => window.clearTimeout(t);
  }, [lastPass, player.id, player.lives]);

  // Trigger hit -> dizzy -> shake-off sequence when this player gets popped
  useEffect(() => {
    if (!lastPop || lastPop.seq === lastPopSeqRef.current) return;
    if (lastPop.victimId !== player.id) return;
    lastPopSeqRef.current = lastPop.seq;

    setPoppedTicketIdx(lastPop.remainingLives);
    setHitState('hit');

    const t1 = window.setTimeout(() => setHitState('dizzy'), 480);
    const t2 = window.setTimeout(() => setHitState('shakeoff'), 1250);
    const t3 = window.setTimeout(() => {
      setHitState('idle');
      setPoppedTicketIdx(null);
    }, 1750);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [lastPop, player.id]);

  // Trigger horizontal jolt on wrong/duplicate guess
  useEffect(() => {
    if (rejectionKey > 0 && isActiveHolder) {
      setJoltKey((k) => k + 1);
    }
  }, [rejectionKey, isActiveHolder]);

  useEffect(() => {
    if (player.lastCallout?.kind === 'error') {
      setJoltKey((k) => k + 1);
    }
  }, [player.lastCallout?.id, player.lastCallout?.kind]);

  const maxSlots = Math.max(settings.startingLives, player.lives, 2);
  const avatarSize = compact ? 56 : 86;
  const perchWidth = compact ? 76 : 108;
  const perchHeight = compact ? 22 : 30;

  // Determine speech bubble text & visual style
  let bubbleText = '';
  let bubbleVariant: 'typing' | 'pass' | 'error' | 'pop' = 'typing';
  if (isActiveHolder && player.liveTyping) {
    bubbleText = player.liveTyping;
    bubbleVariant = 'typing';
  } else if (player.lastCallout) {
    bubbleText = player.lastCallout.text;
    bubbleVariant =
      player.lastCallout.kind === 'error'
        ? 'error'
        : player.lastCallout.kind === 'pop'
        ? 'pop'
        : 'pass';
  }

  const perchTrim = isActiveHolder
    ? escalationLevel >= 4
      ? '#FF5A4E'
      : '#E2A83B'
    : isWinner
    ? '#FFD166'
    : '#7D4F28';

  return (
    <div
      data-testid={`theater-seat-${player.seatIndex}`}
      data-active-holder={isActiveHolder ? 'true' : 'false'}
      data-eliminated={isEliminated ? 'true' : 'false'}
      className={`absolute left-0 top-0 select-none transition-opacity duration-300 ${
        isEliminated ? 'opacity-45' : 'opacity-100'
      }`}
      style={{
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`,
        zIndex: isActiveHolder ? 24 : 15 + Math.round(y * 0.01),
      }}
    >
      {/* Floating Rarity Score / Ticket Gain Tag */}
      {floatingBadges.map((badge) => (
        <div
          key={badge.id}
          className={`pf-rise-tag pointer-events-none absolute ${
            compact ? '-top-14' : '-top-16'
          } z-30 whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold shadow-lg ${
            bubbleAlign === 'left'
              ? 'left-0'
              : bubbleAlign === 'right'
              ? 'right-0'
              : 'left-1/2 -translate-x-1/2'
          }`}
          style={{
            backgroundColor: '#14141A',
            borderColor: badge.color,
            color: badge.color,
          }}
        >
          {badge.text}
        </div>
      ))}

      {/* Live Typing / Callout Marquee Bubble */}
      {bubbleText && (
        <div
          key={`${bubbleVariant}-${joltKey}`}
          className={`pf-speech-bubble pointer-events-none absolute ${
            compact ? '-top-8' : '-top-10'
          } z-30 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium shadow-[0_6px_18px_rgba(0,0,0,0.68)] ${
            bubbleAlign === 'left'
              ? 'left-0'
              : bubbleAlign === 'right'
              ? 'right-0'
              : 'left-1/2 -translate-x-1/2'
          } ${
            bubbleVariant === 'error'
              ? 'animate-shake border-[#C84B4B] bg-[#241316] text-[#F5B0B0]'
              : bubbleVariant === 'pop'
              ? 'border-[#C84B4B] bg-[#2A1114] font-bold tracking-wider text-[#FF7B7B]'
              : bubbleVariant === 'pass'
              ? 'border-[#E2A83B]/70 bg-[#1B1813] text-[#F3EFE6]'
              : 'border-[#3C3C48] bg-[#16161D] text-[#F3EFE6]'
          }`}
        >
          <span className={`${compact ? 'max-w-[126px]' : 'max-w-[160px]'} truncate inline-block align-bottom`}>
            {bubbleText}
          </span>
          {bubbleVariant === 'typing' && (
            <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-pulse bg-[#E2A83B] align-middle" />
          )}
        </div>
      )}

      {/* Unboxed Side-Profile Mascot Perched Directly on Crimson Velvet & Brass Seat */}
      <div className="relative flex flex-col items-center">
        {isWinner && (
          <div className="mb-0.5 flex items-center gap-1 text-[11px] font-bold tracking-wider text-[#FFD166] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] pf-char-win">
            <Crown className="h-3.5 w-3.5" />
            <span>HIT</span>
          </div>
        )}

        <div className="relative flex flex-col items-center">
          {/* Theatrical Spotlight Glow Pool under Active Character */}
          {isActiveHolder && !isEliminated && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute -inset-4 -z-20 rounded-full transition-colors duration-300 ${
                escalationLevel >= 4 ? 'pf-spotlight-halo-hot' : 'pf-spotlight-halo'
              }`}
            />
          )}

          {/* Orbiting Dizzy Stars after getting popped */}
          {hitState === 'dizzy' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 z-20 -translate-x-1/2 flex gap-3 text-xs font-bold text-[#FFD166] pf-dizzy-stars"
            >
              <span>✦</span>
              <span>✦</span>
            </div>
          )}

          {/* Nervous Sweat Drop at Stage >= 4 */}
          {isActiveHolder && escalationLevel >= 4 && hitState === 'idle' && !isEliminated && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-0 top-1 z-20 text-xs font-bold text-[#7AD7F0] animate-bounce drop-shadow"
            >
              💦
            </span>
          )}

          {/* Animated Character Layer (separate from perch so feet bounce off the seat) */}
          <div
            style={{
              animationDelay: hitState === 'idle' && !isActiveHolder && !isEliminated
                ? `${-(player.seatIndex * 0.65)}s`
                : undefined,
            }}
            className={`relative z-10 -mb-2.5 flex items-center justify-center ${
              isEliminated
                ? 'pf-seat-out'
                : hitState === 'hit'
                ? 'pf-hit-anim'
                : hitState === 'dizzy'
                ? 'pf-dizzy-anim'
                : hitState === 'shakeoff'
                ? 'pf-shakeoff-anim'
                : isActiveHolder && escalationLevel >= 4
                ? 'pf-char-panic'
                : isActiveHolder
                ? 'pf-char-hold'
                : isWinner
                ? 'pf-char-win'
                : 'pf-char-idle'
            }`}
          >
            <BoxOfficeAvatarBadge
              avatarId={player.avatarId}
              size={avatarSize}
              gold={isWinner}
              locked={isEliminated}
              active={isActiveHolder}
              panic={isActiveHolder && escalationLevel >= 4}
              lookDir={faceRight ? 1 : -1}
            />
          </div>

          {/* Illustrated Crimson Velvet & Brass Theater Cushion Perch */}
          <svg
            width={perchWidth}
            height={perchHeight}
            viewBox="0 0 92 26"
            fill="none"
            aria-hidden="true"
            className="relative z-0 overflow-visible"
          >
            {/* Auditorium ground shadow */}
            <ellipse cx="46" cy="23.5" rx="41" ry="3.2" fill="#050508" opacity="0.72" />
            {/* Mahogany/Brass Theater Armrests */}
            <rect x="4" y="6" width="11" height="14" rx="4" fill="#2A1418" stroke={perchTrim} strokeWidth="1.5" />
            <rect x="77" y="6" width="11" height="14" rx="4" fill="#2A1418" stroke={perchTrim} strokeWidth="1.5" />
            {/* Tufted Crimson Velvet Cushion Body */}
            <path
              d="M12 8 C12 4.5 22 3 46 3 C70 3 80 4.5 80 8 L81 18 C81 21 71 22.5 46 22.5 C21 22.5 11 21 11 18 Z"
              fill={isActiveHolder && escalationLevel >= 4 ? '#7A1B24' : '#581520'}
              stroke={perchTrim}
              strokeWidth="1.7"
            />
            {/* Top velvet highlight rim */}
            <path
              d="M18 6.5 Q46 4.2 74 6.5"
              stroke={isActiveHolder ? '#FFD166' : '#A93A48'}
              strokeWidth="1.5"
              strokeLinecap="round"
              opacity="0.75"
            />
            {/* Brass piping & tufted stitch dimples */}
            <circle cx="32" cy="13" r="1.4" fill="#290A10" />
            <circle cx="46" cy="13.5" r="1.4" fill="#290A10" />
            <circle cx="60" cy="13" r="1.4" fill="#290A10" />
          </svg>
        </div>

        {/* Floating Unboxed Nameplate, FDFS Tickets & Slim Segmented Meter */}
        <div className={`mt-1 flex flex-col items-center text-center ${compact ? 'max-w-[104px]' : 'max-w-[132px]'}`}>
          <span
            className={`w-full truncate text-xs font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.98)] ${
              isEliminated
                ? 'line-through text-[#7A766E]'
                : isActiveHolder && escalationLevel >= 4
                ? 'text-[#FF8787]'
                : isMe
                ? 'text-[#FFD166]'
                : 'text-[#F3EFE6]'
            }`}
          >
            {player.name}
          </span>

          {/* FDFS Ticket Lives */}
          <div
            className="mt-0.5 flex items-center justify-center gap-1 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            aria-label={`${player.lives} tickets remaining`}
          >
            {Array.from({ length: maxSlots }).map((_, idx) => {
              const filled = idx < player.lives;
              const popping = poppedTicketIdx === idx;
              const gaining = gainedTicketIdx === idx;
              return (
                <span
                  key={idx}
                  className={`inline-flex transition-all duration-200 ${
                    popping ? 'pf-ticket-pop text-[#FF6B6B]' : gaining ? 'pf-ticket-gain text-[#FFD166]' : ''
                  } ${filled ? 'text-[#E2A83B]' : 'text-[#393946]'}`}
                >
                  <Ticket className="h-3.5 w-3.5" strokeWidth={2.2} />
                </span>
              );
            })}
          </div>

          {/* Slim Floating Segmented Rarity Meter */}
          {!isEliminated && (
            <div
              className="mt-1 flex h-1.5 w-20 overflow-hidden rounded-full bg-[#1C1C26]/95 ring-1 ring-white/10 sm:w-24"
              title={`Rarity Bonus: ${player.meterTotal} / ${settings.meterTarget}`}
            >
              {player.meterSegs.map((seg, i) => {
                const pct = Math.min(100, (seg.amount / settings.meterTarget) * 100);
                return (
                  <div
                    key={i}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: TIERS[seg.tier].color,
                    }}
                    className="h-full transition-all duration-300"
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
