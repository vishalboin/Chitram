import { AnimatePresence, motion } from 'motion/react';
import { GamePhase, TierId } from '../types/game';
import { MAX_TOTAL_SCORE, TIERS } from '../engine/scoring';
import { useRollingNumber } from '../hooks/useRollingNumber';

interface ReelFootageGaugeProps {
  phase: GamePhase;
  score: number;
  latestDelta: number;
  latestTier: TierId | null;
  deltaKey: number;
}

interface FootageMilestone {
  score: number;
  label: string;
  short: string;
  color: string;
}

const FOOTAGE_MILESTONES: FootageMilestone[] = [
  { score: 0, label: 'Film Leader', short: '0 ft', color: '#96938B' },
  { score: 1000, label: 'Matinee Regular', short: '1,000', color: '#7E848E' },
  { score: 2500, label: 'FDFS Cinephile', short: '2,500', color: '#3C91A6' },
  { score: 4000, label: 'Cult Archivist', short: '4,000', color: '#DE7A22' },
  { score: 5500, label: 'Banisa Cut', short: '5,500', color: '#E2A83B' },
  { score: 7000, label: 'Full Feature Print', short: '7,000', color: '#F3EFE6' },
];

const SPROCKET_COUNT = 22;

function getFootageColor(score: number): string {
  if (score >= 5500) return TIERS.banisa.color;
  if (score >= 4000) return TIERS.cult.color;
  if (score >= 2500) return TIERS.cinephile.color;
  if (score >= 1000) return TIERS.routine.color;
  return '#E2A83B';
}

export function ReelFootageGauge({
  phase,
  score,
  latestDelta,
  latestTier,
  deltaKey,
}: ReelFootageGaugeProps) {
  const rolledFootage = useRollingNumber(score, phase === 'reveal' ? 90 : 420);

  // Hide on final summary & countdown overlay so stages stay uncluttered
  if (phase === 'summary' || phase === 'countdown') {
    return null;
  }

  const ratio = Math.min(1, Math.max(0, score / MAX_TOTAL_SCORE));
  const pct = ratio * 100;
  const spoolRotation = ratio * 720; // Spins 2 full revolutions across 7,000 ft
  const activeColor =
    latestTier && latestTier !== 'assam' ? TIERS[latestTier].color : getFootageColor(score);

  const currentPrintGrade =
    score >= 5500
      ? 'Banisa Cut'
      : score >= 4000
      ? 'Cult Archivist'
      : score >= 2500
      ? 'FDFS Cinephile'
      : score >= 1000
      ? 'Matinee Regular'
      : 'Film Leader';

  return (
    <>
      {/* Desktop Right-Side Vertical 35mm Unspooling Film-Strip Gauge */}
      <aside
        data-testid="reel-footage-gauge"
        aria-label={`Reel footage ${score} of ${MAX_TOTAL_SCORE} feet`}
        className={`pointer-events-none fixed top-1/2 right-9 z-20 hidden -translate-y-1/2 select-none transition-opacity duration-500 lg:flex xl:right-12 ${
          phase === 'title' ? 'opacity-70' : 'opacity-100'
        }`}
      >
        <div className="relative flex flex-col items-end">
          {/* Header Label + Spinning Mini Feed Spool + Delta Readout */}
          <div className="mb-3 flex items-center gap-2.5 text-right">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-2">
                <AnimatePresence mode="popLayout">
                  {deltaKey > 0 && latestDelta > 0 && phase === 'reveal' && (
                    <motion.span
                      key={deltaKey}
                      initial={{ opacity: 0, y: -8, scale: 0.85 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                      className="rounded border px-1.5 py-0.5 font-mono-tabular text-[10px] font-bold shadow-md"
                      style={{
                        borderColor: `${activeColor}88`,
                        backgroundColor: '#141419',
                        color: activeColor,
                      }}
                    >
                      +{latestDelta} ft
                    </motion.span>
                  )}
                </AnimatePresence>
                <span className="font-mono-tabular text-[10px] tracking-[0.2em] text-[#96938B]">
                  35MM FOOTAGE
                </span>
              </div>
              <span
                className="mt-0.5 text-[11px] font-medium transition-colors duration-300"
                style={{ color: score > 0 ? activeColor : '#96938B' }}
              >
                {currentPrintGrade}
              </span>
            </div>

            {/* Rotating Brass 35mm Feed Reel Hub */}
            <motion.div
              animate={{ rotate: spoolRotation }}
              transition={{ type: 'spring', stiffness: 90, damping: 18 }}
              className="flex h-7 w-7 shrink-0 items-center justify-center"
            >
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <circle
                  cx="14"
                  cy="14"
                  r="12"
                  fill="#141419"
                  stroke={score > 0 ? activeColor : '#4B4B58'}
                  strokeWidth="1.5"
                />
                <circle
                  cx="14"
                  cy="14"
                  r="8.8"
                  stroke={score > 0 ? `${activeColor}55` : '#2D2D38'}
                  strokeWidth="1"
                />
                {[0, 72, 144, 216, 288].map((deg) => {
                  const rad = (deg * Math.PI) / 180;
                  return (
                    <circle
                      key={deg}
                      cx={14 + Math.cos(rad) * 5.6}
                      cy={14 + Math.sin(rad) * 5.6}
                      r="1.9"
                      fill="#0A0A0D"
                      stroke={score > 0 ? `${activeColor}99` : '#454552'}
                      strokeWidth="0.9"
                    />
                  );
                })}
                <circle cx="14" cy="14" r="2.2" fill={score > 0 ? activeColor : '#96938B'} />
              </svg>
            </motion.div>
          </div>

          {/* Vertical 35mm Celluloid Film Strip Track */}
          <div className="relative h-[min(58vh,460px)] w-36 xl:w-52">
            {/* Unexposed dark celluloid film-strip rail (right-aligned under feed hub) */}
            <div className="absolute top-0 right-[3px] bottom-0 w-[20px] overflow-hidden rounded-[3px] border border-[#2C2C36] bg-[#121217]">
              {/* Illuminated unspooled footage rising/descending from feed spool at top */}
              <motion.div
                className="absolute top-0 right-0 left-0 origin-top"
                animate={{ height: `${pct}%` }}
                transition={{ type: 'spring', stiffness: 220, damping: 26, mass: 0.7 }}
                style={{
                  background: `linear-gradient(180deg, rgba(226,168,59,0.28) 0%, ${activeColor}CC 100%)`,
                  boxShadow: score > 0 ? `0 0 14px ${activeColor}66` : 'none',
                }}
              />

              {/* Subtle inner frame dividers */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-[4.5px] right-[4.5px] opacity-35"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(180deg, transparent 0px, transparent 19px, rgba(14,14,17,0.9) 19px, rgba(14,14,17,0.9) 21px)',
                }}
              />

              {/* Authentic dual-edge 35mm sprocket perforations */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-between py-1.5"
              >
                {Array.from({ length: SPROCKET_COUNT }).map((_, i) => (
                  <div key={i} className="flex items-center justify-between px-[2px]">
                    <span className="h-[5px] w-[2.5px] rounded-[0.5px] bg-[#09090C]/95" />
                    <span className="h-[5px] w-[2.5px] rounded-[0.5px] bg-[#09090C]/95" />
                  </div>
                ))}
              </div>
            </div>

            {/* Footage Milestone Ticks & Labels */}
            {FOOTAGE_MILESTONES.map((m) => {
              const topPct = (m.score / MAX_TOTAL_SCORE) * 100;
              const passed = score >= m.score && phase !== 'title';
              const isBoundary = m.score === 0 || m.score === 7000;
              const gateNear = Math.abs(score - m.score) < 440;
              return (
                <div
                  key={m.score}
                  className="absolute right-0 left-0 flex items-center justify-end"
                  style={{ top: `${topPct}%`, transform: 'translateY(-50%)' }}
                >
                  <span
                    className={`mr-8 text-right font-mono-tabular text-[10px] tracking-wide transition-all duration-300 ${
                      gateNear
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
                    className={`absolute right-[24px] h-px transition-all duration-300 ${
                      passed ? 'w-2.5' : 'w-1.5'
                    }`}
                    style={{
                      backgroundColor: passed ? m.color : 'rgba(150, 147, 139, 0.35)',
                    }}
                  />
                </div>
              );
            })}

            {/* Moving Brass 35mm Projector Gate Playhead */}
            <motion.div
              className="absolute right-0 flex items-center justify-end"
              animate={{ top: `${pct}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 26, mass: 0.7 }}
              style={{ y: '-50%' }}
            >
              {/* Mechanical Footage Counter Readout */}
              <div
                className="mr-2 flex items-baseline gap-1 rounded-md border bg-[#141419]/96 px-2.5 py-1 shadow-[0_6px_20px_rgba(0,0,0,0.75)]"
                style={{ borderColor: score > 0 ? `${activeColor}99` : '#32323D' }}
              >
                <span
                  className="font-mono-tabular text-xs font-bold"
                  style={{ color: score > 0 ? '#F3EFE6' : '#96938B' }}
                >
                  {rolledFootage.toLocaleString('en-IN')}
                </span>
                <span className="font-mono-tabular text-[9px] text-[#96938B]">ft</span>
              </div>

              {/* Brass Aperture Gate Frame embracing the 35mm strip */}
              <div
                className="relative flex h-4 w-[26px] items-center justify-center rounded-[3px] border-2 bg-[#0E0E11]/40"
                style={{
                  borderColor: score > 0 ? activeColor : '#6B6861',
                  boxShadow: score > 0 ? `0 0 12px ${activeColor}80` : 'none',
                }}
              >
                <span
                  className="h-[2px] w-3 rounded-full"
                  style={{ backgroundColor: score > 0 ? activeColor : '#96938B' }}
                />
              </div>
            </motion.div>
          </div>
        </div>
      </aside>

      {/* Mobile Compact 35mm Footage Strip (visible only during play/reveal below 1024px) */}
      {(phase === 'playing' || phase === 'reveal') && (
        <div
          aria-label={`Reel footage ${score} of ${MAX_TOTAL_SCORE} feet`}
          className="relative z-20 mx-auto w-full max-w-2xl px-4 pt-1 lg:hidden"
        >
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#96938B]">
            <span className="uppercase tracking-wider">
              35MM · {currentPrintGrade}
            </span>
            <div className="flex items-center gap-2">
              {deltaKey > 0 && latestDelta > 0 && phase === 'reveal' && (
                <motion.span
                  key={`m-delta-${deltaKey}`}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="font-bold"
                  style={{ color: activeColor }}
                >
                  +{latestDelta} ft
                </motion.span>
              )}
              <span className="font-semibold text-[#F3EFE6]">
                {rolledFootage.toLocaleString('en-IN')} / 7,000 ft
              </span>
            </div>
          </div>
          {/* Horizontal mini 35mm perforated strip */}
          <div className="relative mt-1 h-2.5 w-full overflow-hidden rounded-[3px] border border-[#2C2C36] bg-[#141419]">
            <motion.div
              className="h-full origin-left"
              animate={{ width: `${Math.max(2, pct)}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
              style={{
                backgroundColor: activeColor,
                boxShadow: `0 0 8px ${activeColor}88`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-[1px] h-[2px] opacity-65"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #0A0A0D 0px, #0A0A0D 3px, transparent 3px, transparent 9px)',
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-[1px] h-[2px] opacity-65"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, #0A0A0D 0px, #0A0A0D 3px, transparent 3px, transparent 9px)',
              }}
            />
          </div>
        </div>
      )}
    </>
  );
}
