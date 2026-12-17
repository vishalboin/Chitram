import { AnimatePresence, motion } from 'motion/react';
import { GamePhase, TierId } from '../types/game';
import { MAX_TOTAL_SCORE, TIERS } from '../engine/scoring';
import { useRollingNumber } from '../hooks/useRollingNumber';

interface ReelDepthGaugeProps {
  phase: GamePhase;
  score: number;
  latestDelta: number;
  latestTier: TierId | null;
  deltaKey: number;
}

interface DepthMilestone {
  score: number;
  label: string;
  short: string;
  color: string;
}

const DEPTH_MILESTONES: DepthMilestone[] = [
  { score: 0, label: 'Matinee Foyer', short: 'FOYER', color: '#96938B' },
  { score: 1000, label: 'Matinee Regular', short: '1,000', color: '#7E848E' },
  { score: 2500, label: 'FDFS Cinephile', short: '2,500', color: '#3C91A6' },
  { score: 4000, label: 'Cult Archivist', short: '4,000', color: '#DE7A22' },
  { score: 5500, label: 'Banisa Sanctum', short: '5,500', color: '#E2A83B' },
  { score: 7000, label: 'Nitrate Core', short: '7,000', color: '#F3EFE6' },
];

function getStratumColor(score: number): string {
  if (score >= 5500) return TIERS.banisa.color;
  if (score >= 4000) return TIERS.cult.color;
  if (score >= 2500) return TIERS.cinephile.color;
  if (score >= 1000) return TIERS.routine.color;
  return '#E2A83B';
}

export function ReelDepthGauge({
  phase,
  score,
  latestDelta,
  latestTier,
  deltaKey,
}: ReelDepthGaugeProps) {
  const rolledDepth = useRollingNumber(score, 780);

  // Hide on final summary & countdown overlay so stages stay uncluttered
  if (phase === 'summary' || phase === 'countdown') {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, score / MAX_TOTAL_SCORE));
  const pct = ratio * 100;
  const activeColor = latestTier && latestTier !== 'assam' ? TIERS[latestTier].color : getStratumColor(score);

  const currentRankName =
    score >= 5500
      ? 'Banisa Sanctum'
      : score >= 4000
      ? 'Cult Archivist'
      : score >= 2500
      ? 'FDFS Cinephile'
      : score >= 1000
      ? 'Matinee Regular'
      : 'Matinee Foyer';

  return (
    <>
      {/* Desktop Right-Side Vertical 35mm Depth Spine */}
      <aside
        data-testid="reel-depth-gauge"
        aria-label={`Archive depth ${score} of ${MAX_TOTAL_SCORE} feet`}
        className={`pointer-events-none fixed top-1/2 right-10 z-20 hidden -translate-y-1/2 select-none transition-opacity duration-500 lg:flex xl:right-12 ${
          phase === 'title' ? 'opacity-65' : 'opacity-100'
        }`}
      >
        <div className="relative flex flex-col items-end">
          {/* Header Label + Clean Animated Delta Readout */}
          <div className="mb-4 flex flex-col items-end text-right">
            <div className="flex items-center gap-2">
              <AnimatePresence mode="popLayout">
                {deltaKey > 0 && latestDelta > 0 && phase === 'reveal' && (
                  <motion.span
                    key={deltaKey}
                    initial={{ opacity: 0, y: -8, scale: 0.85 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                    className="rounded-md border px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold shadow-md"
                    style={{
                      borderColor: `${activeColor}88`,
                      backgroundColor: '#141419',
                      color: activeColor,
                    }}
                  >
                    +{latestDelta} ft ▼
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="font-mono-tabular text-[10px] tracking-[0.22em] text-[#96938B]">
                REEL DEPTH
              </span>
            </div>
            <span
              className="mt-0.5 text-[11px] font-medium transition-colors duration-300"
              style={{ color: score > 0 ? activeColor : '#96938B' }}
            >
              {currentRankName}
            </span>
          </div>

          {/* Vertical Track Container */}
          <div className="relative h-[min(60vh,480px)] w-32 xl:w-48">
            {/* Multi-strata base rail */}
            <div className="absolute top-0 right-2 bottom-0 w-[3px] overflow-hidden rounded-full bg-[#24242D]">
              <div
                className="h-full w-full opacity-25"
                style={{
                  background:
                    'linear-gradient(180deg, #96938B 0%, #7E848E 14%, #3C91A6 36%, #DE7A22 57%, #E2A83B 79%, #F3EFE6 100%)',
                }}
              />
            </div>

            {/* Illuminated descending light line from 0 ft down to active score */}
            <motion.div
              className="absolute top-0 right-2 w-[3px] origin-top rounded-full"
              animate={{ height: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 110, damping: 20, mass: 0.9 }}
              style={{
                background: `linear-gradient(180deg, rgba(226,168,59,0.28) 0%, ${activeColor} 100%)`,
                boxShadow: score > 0 ? `0 0 12px ${activeColor}80` : 'none',
              }}
            />

            {/* Milestone Ticks & Readable Labels */}
            {DEPTH_MILESTONES.map((m) => {
              const topPct = (m.score / MAX_TOTAL_SCORE) * 100;
              const passed = score >= m.score && phase !== 'title';
              const isBoundary = m.score === 0 || m.score === 7000;
              const needleNear = Math.abs(score - m.score) < 420;
              return (
                <div
                  key={m.score}
                  className="absolute right-0 left-0 flex items-center justify-end"
                  style={{ top: `${topPct}%`, transform: 'translateY(-50%)' }}
                >
                  <span
                    className={`mr-3.5 text-right font-mono-tabular text-[10px] tracking-wide transition-all duration-300 ${
                      needleNear
                        ? 'opacity-0'
                        : passed
                        ? 'font-semibold text-[#F3EFE6]'
                        : isBoundary
                        ? 'text-[#96938B]/80'
                        : 'text-[#96938B]/55'
                    }`}
                  >
                    <span className="hidden xl:inline">{m.label} · </span>
                    {m.short}
                  </span>
                  <span
                    className={`mr-[7px] h-px transition-all duration-300 ${
                      passed ? 'w-3' : 'w-2'
                    }`}
                    style={{
                      backgroundColor: passed ? m.color : 'rgba(150, 147, 139, 0.35)',
                    }}
                  />
                </div>
              );
            })}

            {/* Moving Projector Depth Marker */}
            <motion.div
              className="absolute right-0 flex items-center justify-end"
              animate={{ top: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 110, damping: 20, mass: 0.9 }}
              style={{ y: '-50%' }}
            >

              {/* Active Depth Pill attached to the needle */}
              <div
                className="mr-3 flex items-baseline gap-1 rounded-lg border bg-[#141419] px-2.5 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
                style={{ borderColor: score > 0 ? `${activeColor}99` : '#32323D' }}
              >
                <span
                  className="font-mono-tabular text-xs font-bold"
                  style={{ color: score > 0 ? '#F3EFE6' : '#96938B' }}
                >
                  {rolledDepth.toLocaleString('en-IN')}
                </span>
                <span className="font-mono-tabular text-[9px] text-[#96938B]">ft</span>
              </div>

              {/* Glowing Needle Dot on Rail */}
              <div className="relative flex h-4 w-4 items-center justify-center">
                {score > 0 && (
                  <span
                    className="absolute h-4 w-4 rounded-full opacity-30"
                    style={{ backgroundColor: activeColor }}
                  />
                )}
                <span
                  className="relative h-2.5 w-2.5 rounded-full border-2 border-[#0E0E11]"
                  style={{
                    backgroundColor: activeColor,
                    boxShadow: `0 0 10px ${activeColor}`,
                  }}
                />
              </div>
            </motion.div>
          </div>
        </div>
      </aside>

      {/* Mobile Compact Depth Strip (visible only during play/reveal below 1024px) */}
      {(phase === 'playing' || phase === 'reveal') && (
        <div
          aria-label={`Archive depth ${score} of ${MAX_TOTAL_SCORE} feet`}
          className="relative z-20 mx-auto w-full max-w-2xl px-4 pt-1 lg:hidden"
        >
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#96938B]">
            <span className="uppercase tracking-wider">{currentRankName}</span>
            <div className="flex items-center gap-2">
              {deltaKey > 0 && latestDelta > 0 && phase === 'reveal' && (
                <motion.span
                  key={`m-delta-${deltaKey}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-bold"
                  style={{ color: activeColor }}
                >
                  +{latestDelta}
                </motion.span>
              )}
              <span className="text-[#F3EFE6] font-semibold">
                {rolledDepth.toLocaleString('en-IN')} / 7,000 ft
              </span>
            </div>
          </div>
          <div className="relative mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#24242D]">
            <motion.div
              className="h-full origin-left rounded-full"
              animate={{ width: `${Math.max(2, pct)}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              style={{
                backgroundColor: activeColor,
                boxShadow: `0 0 8px ${activeColor}88`,
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
