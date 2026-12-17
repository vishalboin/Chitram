import { Flame, Ticket } from 'lucide-react';
import { PartyPlayer, PartyRoomState } from '../../types/party';
import { TIERS } from '../../engine/scoring';
import { BoxOfficeAvatarBadge } from './BoxOfficeAvatarBadge';

interface CompactMobileStageProps {
  room: PartyRoomState;
  orderedPlayers: PartyPlayer[];
  myPlayerId: string | null;
  activeHolder: PartyPlayer | null;
  isMyTurn: boolean;
}

/**
 * Keyboard-safe horizontal spotlight roster rendered in PartyArena when a
 * mobile virtual keyboard compresses vertical viewport space. Keeps the
 * question, active spotlight, live typing, and every player's tickets 100%
 * visible without overlapping seats.
 */
export function CompactMobileStage({
  room,
  orderedPlayers,
  myPlayerId,
  activeHolder,
  isMyTurn,
}: CompactMobileStageProps) {
  const isHot = room.escalationLevel >= 4;

  // Live single-line stage ticker showing active typing, pass, or pop event
  let statusText = '';
  let statusColor = '#C8C4BA';
  if (room.phase === 'pop_freeze' && room.lastPop) {
    const victim = orderedPlayers.find((p) => p.id === room.lastPop?.victimId);
    statusText = `${victim?.name ?? 'Seat'} melted! ${
      room.lastPop.eliminated ? 'PACK UP!' : `${room.lastPop.remainingLives} ticket left`
    }`;
    statusColor = '#FF7B7B';
  } else if (activeHolder?.liveTyping) {
    statusText = `${activeHolder.name}: "${activeHolder.liveTyping}"`;
    statusColor = '#F3EFE6';
  } else if (room.lastPass) {
    const passer = orderedPlayers.find((p) => p.id === room.lastPass?.fromPlayerId);
    const tierMeta = TIERS[room.lastPass.tier];
    statusText = `${passer?.name ?? 'Player'} passed "${room.lastPass.movieTitle}" · ${tierMeta.label}`;
    statusColor = tierMeta.color;
  } else if (activeHolder) {
    statusText = isMyTurn
      ? 'Spotlight is on YOUR seat — name a film!'
      : `Spotlight on ${activeHolder.name}…`;
    statusColor = isMyTurn ? '#FFD166' : '#96938B';
  }

  return (
    <div
      data-testid="compact-mobile-stage"
      className="flex flex-1 flex-col items-center justify-center gap-2 px-3 py-1"
    >
      {/* Horizontal Theater Roster */}
      <div className="flex w-full max-w-md items-stretch justify-center gap-2 overflow-x-auto py-1">
        {orderedPlayers.map((player) => {
          const isMe = player.id === myPlayerId;
          const isActive = room.phase === 'playing' && room.holderId === player.id;
          const isEliminated = player.lives <= 0;
          const maxSlots = Math.max(room.settings.startingLives, player.lives, 2);

          return (
            <div
              key={player.id}
              data-testid={`compact-seat-${player.seatIndex}`}
              data-active-holder={isActive ? 'true' : 'false'}
              className={`relative flex min-w-[74px] flex-1 max-w-[96px] flex-col items-center rounded-xl border px-1.5 py-1.5 transition-colors ${
                isEliminated
                  ? 'border-[#1F1F28] bg-[#111116]/70 opacity-45'
                  : isActive && isHot
                  ? 'border-[#FF5A4E] bg-[#241316] shadow-[0_0_16px_rgba(255,90,78,0.28)]'
                  : isActive
                  ? 'border-[#E2A83B] bg-[#201B12] shadow-[0_0_14px_rgba(226,168,59,0.22)]'
                  : 'border-[#262632] bg-[#14141B]/90'
              }`}
            >
              {isActive && !isEliminated && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full ${
                    isHot ? 'bg-[#FF5A4E] text-[#0E0E11]' : 'bg-[#E2A83B] text-[#0E0E11]'
                  }`}
                >
                  <Flame className="h-2.5 w-2.5" />
                </span>
              )}

              <BoxOfficeAvatarBadge
                avatarId={player.avatarId}
                size={36}
                locked={isEliminated}
                active={isActive}
                panic={isActive && isHot}
              />

              <span
                className={`mt-0.5 w-full truncate text-center text-[11px] font-semibold leading-tight ${
                  isEliminated
                    ? 'line-through text-[#7A766E]'
                    : isActive && isHot
                    ? 'text-[#FF8787]'
                    : isMe
                    ? 'text-[#FFD166]'
                    : 'text-[#F3EFE6]'
                }`}
              >
                {player.name}
              </span>

              <div
                className="mt-0.5 flex items-center justify-center gap-0.5"
                aria-label={`${player.lives} tickets remaining`}
              >
                {Array.from({ length: maxSlots }).map((_, idx) => (
                  <Ticket
                    key={idx}
                    className={`h-3 w-3 ${
                      idx < player.lives ? 'text-[#E2A83B]' : 'text-[#343442]'
                    }`}
                    strokeWidth={2.2}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Single-Line Callout / Typing Strip */}
      {statusText && (
        <div
          className="max-w-full truncate px-2 text-center text-xs font-medium"
          style={{ color: statusColor }}
        >
          {statusText}
        </div>
      )}
    </div>
  );
}
