import { AnimatePresence, motion } from 'motion/react';
import { GamePhase, TierId } from '../types/game';
import { CREW_RANK_MILESTONES, MAX_TOTAL_SCORE, TIERS } from '../engine/scoring';
import { useRollingNumber } from '../hooks/useRollingNumber';

interface ReelFootageGaugeProps {
  phase: GamePhase;
  score: number;
  latestDelta: number;
  latestTier: TierId | null;
  deltaKey: number;
}

function getFootageColor(score: number): string {
  if (score >= 5500) return TIERS.banisa.color;
  if (score >= 4000) return TIERS.cult.color;
  if (score >= 2500) return TIERS.cinephile.color;
  if (score >= 1000) return TIERS.routine.color;
  return '#E2A83B';
}

/**
 * Minimal desktop vertical brass crew-rank footage ruler.
 * Reads directly from CREW_RANK_MILESTONES so the climb from Spot Boy to Master Director
 * stays 1-to-1 with the final screening verdict.
 */
export function ReelFootageGauge({
  phase,
  score,
  latestDelta,
  latestTier,
  deltaKey,
}: ReelFootageGaugeProps) {
  const rolledFootage = useRollingNumber(score, phase === 'reveal' ? 90 : 420);

  if (phase === 'summary' || phase === 'countdown') {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, score / MAX_TOTAL_SCORE));
  const pct = ratio * 100;
  const activeColor =
    latestTier && latestTier !== 'assam' ? TIERS[latestTier].color : getFootageColor(score);

  return (
    <aside
      data-testid="reel-footage-gauge"
      aria-label={`Crew rank footage ${score} of ${MAX_TOTAL_SCORE} feet`}
      className={`pointer-events-none fixed top-1/2 right-7 z-20 hidden -translate-y-1/2 select-none transition-opacity duration-500 xl:right-10 lg:flex ${
        phase === 'title' ? 'opacity-55' : 'opacity-100'
      }`}
    >
      <div className="relative flex flex-col items-end">
        {/* Minimal header + landed delta */}
        <div className="mb-3 flex items-center gap-2 text-right">
          <AnimatePresence mode="popLayout">
            {deltaKey > 0 && latestDelta > 0 && phase === 'reveal' && (
              <motion.span
                key={deltaKey}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.2 }}
                className="font-mono-tabular text-[11px] font-bold"
                style={{ color: activeColor }}
              >
                +{latestDelta} ft
              </motion.span>
            )}
          </AnimatePresence>
          <span className="font-mono-tabular text-[10px] tracking-[0.22em] text-[#96938B]">
            CREW RANK
          </span>
        </div>

        {/* Hairline vertical brass ruler track */}
        <div className="relative h-[min(56vh,440px)] w-32 xl:w-44">
          {/* Base hairline */}
          <div className="absolute top-0 right-1.5 bottom-0 w-px bg-[#343442]" />

          {/* Illuminated progress hairline from 0 ft down to active footage */}
          <motion.div
            className="absolute top-0 right-1.5 w-[2px] -mr-[0.5px] origin-top rounded-full"
            animate={{ height: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 240, damping: 28, mass: 0.65 }}
            style={{
              backgroundColor: activeColor,
              boxShadow: score > 0 ? `0 0 10px ${activeColor}88` : 'none',
            }}
          />

          {/* Clean ruler milestone ticks */}
          {CREW_RANK_MILESTONES.map((m) => {
            const topPct = (m.score / MAX_TOTAL_SCORE) * 100;
            const passed = score >= m.score && phase !== 'title';
            const needleNear = Math.abs(score - m.score) < 480;
            return (
              <div
                key={m.score}
                className="absolute right-0 left-0 flex items-center justify-end"
                style={{ top: `${topPct}%`, transform: 'translateY(-50%)' }}
              >
                <span
                  className={`mr-5 whitespace-nowrap text-right font-mono-tabular text-[10px] tracking-wide transition-opacity duration-200 ${
                    needleNear
                      ? 'opacity-0'
                      : passed
                      ? 'font-semibold text-[#F3EFE6]/90'
                      : 'text-[#7A7770]'
                  }`}
                >
                  <span className="hidden xl:inline">{m.rulerLabel} · </span>
                  {m.short}
                </span>
                <span
                  className="mr-[6px] h-px transition-all duration-200"
                  style={{
                    width: passed ? '10px' : '6px',
                    backgroundColor: passed ? m.color : 'rgba(150, 147, 139, 0.35)',
                  }}
                />
              </div>
            );
          })}

          {/* Crisp moving brass altimeter needle + unboxed live readout */}
          <motion.div
            className="absolute right-0 flex items-center justify-end"
            animate={{ top: `${pct}%` }}
            transition={{ type: 'spring', stiffness: 240, damping: 28, mass: 0.65 }}
            style={{ y: '-50%' }}
          >
            <div className="mr-2.5 flex items-baseline gap-1 font-mono-tabular">
              <span
                className="text-xs font-bold tracking-tight"
                style={{ color: score > 0 ? '#F3EFE6' : '#96938B' }}
              >
                {rolledFootage.toLocaleString('en-IN')}
              </span>
              <span className="text-[9px] text-[#96938B]">ft</span>
            </div>

            {/* Sharp horizontal brass pointer tick */}
            <span
              className="h-[2px] w-3 rounded-full"
              style={{
                backgroundColor: activeColor,
                boxShadow: score > 0 ? `0 0 8px ${activeColor}` : 'none',
              }}
            />
          </motion.div>
        </div>
      </div>
    </aside>
  );
}
