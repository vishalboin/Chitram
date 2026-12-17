import { useEffect } from 'react';
import { X } from 'lucide-react';
import { CREW_RANK_MILESTONES, TIERS } from '../engine/scoring';
import { TierId } from '../types/game';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const ORDERED_TIERS: TierId[] = ['banisa', 'cult', 'cinephile', 'routine', 'assam'];

export function RulesModal({ open, onClose }: RulesModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl border border-[#32323D] bg-[#18181D] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#282830] px-6 py-4">
          <h2 id="rules-modal-title" className="font-display text-2xl text-[#F3EFE6]">
            How to Play
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#96938B] hover:bg-[#202027] hover:text-[#F3EFE6]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[75dvh] space-y-5 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-[#96938B]">
          <ol className="space-y-3 text-[#96938B]">
            <li className="flex items-start gap-3">
              <span className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#E2A83B]">
                01
              </span>
              <div>
                <div className="font-medium text-[#F3EFE6]">7 reels · 25 seconds each</div>
                <div className="text-xs text-[#96938B]">
                  Unlimited tries until a valid answer locks in.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#E2A83B]">
                02
              </span>
              <div>
                <div className="font-medium text-[#F3EFE6]">Rarer pick, longer footage</div>
                <div className="text-xs text-[#96938B]">
                  Up to 1,000 ft per reel. Climb from Spot Boy to Director.
                </div>
              </div>
            </li>
            <li className="flex items-start gap-3">
              <span className="font-mono-tabular mt-0.5 text-xs font-semibold text-[#E2A83B]">
                03
              </span>
              <div>
                <div className="font-medium text-[#F3EFE6]">Loose spelling works</div>
                <div className="text-xs text-[#96938B]">
                  Phonetic Telugu titles and acronyms like AVPL or SVSC count.
                </div>
              </div>
            </li>
          </ol>

          <div className="border-t border-[#282830] pt-4">
            <h3 className="text-[11px] font-mono-tabular tracking-widest text-[#96938B]">
              PER-REEL TIERS
            </h3>
            <ul className="mt-3 space-y-2">
              {ORDERED_TIERS.map((id) => {
                const t = TIERS[id];
                return (
                  <li key={id} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <span className="font-medium text-[#F3EFE6] shrink-0">{t.label}</span>
                      <span className="truncate text-xs text-[#96938B]/80">· {t.tagline}</span>
                    </div>
                    <span className="font-mono-tabular text-xs text-[#96938B] shrink-0">
                      {t.minScore === 0
                        ? '0 ft'
                        : `${t.minScore}–${t.maxScore.toLocaleString('en-IN')} ft`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="border-t border-[#282830] pt-4">
            <h3 className="text-[11px] font-mono-tabular tracking-widest text-[#96938B]">
              CREW RANKS · 7,000 FT CLIMB
            </h3>
            <ul className="mt-3 space-y-1.5">
              {[...CREW_RANK_MILESTONES].reverse().map((rank) => (
                <li key={rank.score} className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: rank.color }}
                    />
                    <span className="font-medium text-[#F3EFE6]">{rank.title}</span>
                  </div>
                  <span className="font-mono-tabular text-[#96938B]">
                    {rank.score === 0
                      ? '1+ ft'
                      : rank.score === 7000
                      ? '7,000 ft'
                      : `${rank.score.toLocaleString('en-IN')}+ ft`}
                  </span>
                </li>
              ))}
              <li className="flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5">
                  <span className="h-2 w-2 rounded-full shrink-0 bg-[#C84B4B]" />
                  <span className="font-medium text-[#F3EFE6]">Pack Up</span>
                </div>
                <span className="font-mono-tabular text-[#96938B]">0 ft</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
