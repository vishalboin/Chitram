import { useEffect } from 'react';
import { X } from 'lucide-react';
import { PlayerStats, TierId } from '../types/game';
import { TIERS } from '../engine/scoring';

interface StatsModalProps {
  open: boolean;
  stats: PlayerStats;
  onClose: () => void;
}

const ORDERED_TIERS: TierId[] = ['banisa', 'cult', 'cinephile', 'routine', 'assam'];

export function StatsModal({ open, stats, onClose }: StatsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const avgScore =
    stats.gamesPlayed > 0
      ? Math.round(stats.totalPointsAccumulated / stats.gamesPlayed)
      : 0;
  const maxTierCount = Math.max(
    1,
    ...ORDERED_TIERS.map((id) => stats.tierCounts[id] ?? 0)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#282830] bg-[#18181D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#282830] px-6 py-4">
          <h2 id="stats-modal-title" className="font-display text-2xl text-[#F3EFE6]">
            Your Ledger
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close statistics"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#96938B] hover:bg-[#202027] hover:text-[#F3EFE6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-5">
          {/* 4-metric headline strip */}
          <div className="grid grid-cols-4 gap-3 text-center">
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-[#F3EFE6]">
                {stats.gamesPlayed}
              </div>
              <div className="mt-1 text-[11px] text-[#96938B]">Played</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-[#E2A83B]">
                {stats.currentStreak}
              </div>
              <div className="mt-1 text-[11px] text-[#96938B]">Streak</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-[#F3EFE6]">
                {stats.bestScore.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-[#96938B]">Best (ft)</div>
            </div>
            <div>
              <div className="font-mono-tabular text-2xl font-bold text-[#F3EFE6]">
                {avgScore.toLocaleString('en-IN')}
              </div>
              <div className="mt-1 text-[11px] text-[#96938B]">Avg (ft)</div>
            </div>
          </div>

          {/* Tier distribution bars */}
          <div className="border-t border-[#282830] pt-4">
            <h3 className="text-xs font-mono-tabular tracking-wider text-[#96938B]">
              REEL TIER DISTRIBUTION
            </h3>
            <div className="mt-3.5 space-y-2.5">
              {ORDERED_TIERS.map((id) => {
                const t = TIERS[id];
                const count = stats.tierCounts[id] ?? 0;
                const widthPct = stats.gamesPlayed === 0 ? 0 : Math.max(count > 0 ? 8 : 0, (count / maxTierCount) * 100);
                return (
                  <div key={id} className="grid grid-cols-[106px_1fr_32px] items-center gap-3">
                    <span className="flex items-center gap-2 text-xs text-[#F3EFE6] whitespace-nowrap">
                      <span
                        className="h-2 w-2 rounded-xs shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <span>{t.label}</span>
                    </span>
                    <div className="h-2 overflow-hidden rounded-full bg-[#0E0E11]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${widthPct}%`, backgroundColor: t.color }}
                      />
                    </div>
                    <span className="text-right font-mono-tabular text-xs text-[#96938B]">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
