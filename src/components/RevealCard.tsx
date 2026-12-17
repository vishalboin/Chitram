import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { RoundResult, TierId } from '../types/game';
import { RARITY_TRACK_TIERS, TIERS } from '../engine/scoring';
import { playTierTick } from '../utils/sound';
import { useRollingNumber } from '../hooks/useRollingNumber';
import { BuddyMood, ReelBuddy } from './ReelBuddy';

interface RevealCardProps {
  result: RoundResult;
  totalRounds: number;
  completedResults: RoundResult[];
  runningScore: number;
  onPlungeLanded?: (result: RoundResult) => void;
  onAdvance: () => void;
}

function TierEmblemSvg({ tier, color }: { tier: TierId; color: string }) {
  if (tier === 'banisa') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.6" />
        <path
          d="M13 30 L15 18 L21 23 L24 14 L27 23 L33 18 L35 30 Z"
          fill={`${color}40`}
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <line x1="14" y1="34" x2="34" y2="34" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="12" r="2" fill="#F3EFE6" />
      </svg>
    );
  }
  if (tier === 'cult') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.6" />
        <path
          d="M25 11 C25 11 33 18 33 26 C33 31.5 29 36 24 36 C19 36 15 31.5 15 26 C15 22 17.5 18.5 19.5 16.5 C19.5 19.5 21 21 22.5 21 C21.5 17 23 13 25 11 Z"
          fill={`${color}42`}
          stroke={color}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (tier === 'cinephile') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.6" />
        <circle cx="24" cy="24" r="10" stroke={color} strokeWidth="1.6" />
        <circle cx="24" cy="24" r="4" fill={color} />
        <path
          d="M24 14 L29 21 M34 24 L27 29 M24 34 L19 27 M14 24 L21 19"
          stroke={color}
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (tier === 'routine') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.5" />
        <rect
          x="13"
          y="17"
          width="22"
          height="14"
          rx="2.5"
          stroke={color}
          strokeWidth="1.5"
          fill={`${color}26`}
        />
        <line x1="20" y1="17" x2="20" y2="31" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
    );
  }
  // Assam train badge
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.5" />
      <rect
        x="14"
        y="16"
        width="20"
        height="13"
        rx="3"
        stroke={color}
        strokeWidth="1.5"
        fill={`${color}25`}
      />
      <line x1="17" y1="33" x2="31" y2="33" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="19" cy="29" r="2" fill={color} />
      <circle cx="29" cy="29" r="2" fill={color} />
    </svg>
  );
}

export function RevealCard({
  result,
  totalRounds,
  completedResults,
  runningScore,
  onPlungeLanded,
  onAdvance,
}: RevealCardProps) {
  const finalTier = TIERS[result.tier];
  const targetStepIndex =
    result.tier === 'assam' ? -1 : RARITY_TRACK_TIERS.indexOf(result.tier);

  const shouldSkipSweep = () => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return params.get('autostart') === '1' || reduced;
  };

  // Single-card tier selection animation state (sweeps Routine -> Cinephile -> Cult Fan -> Banisa)
  const [activeStep, setActiveStep] = useState<number>(() =>
    shouldSkipSweep() || targetStepIndex <= 0 ? targetStepIndex : 0
  );
  const [tierLocked, setTierLocked] = useState<boolean>(() =>
    shouldSkipSweep() || targetStepIndex <= 0
  );

  const landedFiredRef = useRef(false);

  const activeTierId: TierId =
    activeStep >= 0 ? RARITY_TRACK_TIERS[Math.min(activeStep, 3)] : 'assam';
  const activeTierMeta = tierLocked ? finalTier : TIERS[activeTierId];

  const rolledRoundScore = useRollingNumber(result.score, 620, 0);
  const displayTotal = tierLocked
    ? runningScore
    : Math.max(0, runningScore - result.score);
  const rolledTotalScore = useRollingNumber(displayTotal, 560);

  const notifyLandedOnce = useCallback(() => {
    if (!landedFiredRef.current) {
      landedFiredRef.current = true;
      onPlungeLanded?.(result);
    }
  }, [onPlungeLanded, result]);

  useEffect(() => {
    if (tierLocked) {
      notifyLandedOnce();
    }
  }, [tierLocked, notifyLandedOnce]);

  // Synchronized tier-selector sweep across the 4-tier track inside the single card
  useEffect(() => {
    landedFiredRef.current = false;

    if (shouldSkipSweep() || targetStepIndex <= 0) {
      setActiveStep(targetStepIndex);
      setTierLocked(true);
      if (targetStepIndex === 0) playTierTick(0);
      return;
    }

    setTierLocked(false);
    setActiveStep(0);
    playTierTick(0);

    const STEP_MS = 190;
    const timers: number[] = [];

    for (let step = 1; step <= targetStepIndex; step++) {
      timers.push(
        window.setTimeout(() => {
          setActiveStep(step);
          playTierTick(step);
        }, step * STEP_MS)
      );
    }

    timers.push(
      window.setTimeout(() => {
        setTierLocked(true);
      }, targetStepIndex * STEP_MS + 140)
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [result.roundNumber, targetStepIndex]);

  const handleNextClick = useCallback(() => {
    setActiveStep(targetStepIndex);
    setTierLocked(true);
    notifyLandedOnce();
    onAdvance();
  }, [targetStepIndex, notifyLandedOnce, onAdvance]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNextClick();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [handleNextClick]);

  const buddyMood: BuddyMood = !tierLocked
    ? 'plunging'
    : result.tier === 'banisa' || result.tier === 'cult'
    ? 'rare'
    : result.tier === 'assam'
    ? 'assam'
    : 'locked';

  const buddyWhisper = !tierLocked
    ? activeStep >= 2
      ? 'sinking deep…'
      : 'checking tier…'
    : result.tier === 'banisa'
    ? 'banisa!'
    : result.tier === 'cult'
    ? 'cult classic!'
    : result.tier === 'assam'
    ? 'assam…'
    : 'locked!';

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-8">
      {/* Continuous HUD strip synced with PlayScreen */}
      <div className="mb-5 grid grid-cols-[auto_1fr_auto] items-center gap-4">
        <div className="rounded-xl border border-[#282830] bg-[#18181D]/92 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(243,239,230,0.05)]">
          <div className="font-mono-tabular text-[10px] tracking-wider text-[#96938B]">
            REEL
          </div>
          <div className="font-mono-tabular text-sm font-semibold text-[#F3EFE6]">
            0{result.roundNumber} <span className="text-[#96938B]">/ 0{totalRounds}</span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5" aria-hidden="true">
          {Array.from({ length: totalRounds }).map((_, idx) => {
            const completed = completedResults[idx];
            const isJustCompleted = idx === result.roundNumber - 1;
            const bgColor = completed
              ? isJustCompleted
                ? activeTierMeta.color
                : TIERS[completed.tier].color
              : '#282830';
            return (
              <motion.div
                key={idx}
                animate={
                  isJustCompleted && tierLocked
                    ? { scale: [1, 1.18, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.28 }}
                className="h-2.5 rounded-[3px] transition-colors duration-150"
                style={{
                  backgroundColor: bgColor,
                  opacity: completed ? 1 : 0.55,
                  boxShadow: isJustCompleted ? `0 0 12px ${bgColor}88` : 'none',
                }}
              />
            );
          })}
        </div>

        <div className="rounded-xl border border-[#282830] bg-[#18181D]/92 px-3.5 py-2 text-right shadow-[inset_0_1px_0_rgba(243,239,230,0.05)]">
          <div className="font-mono-tabular text-[10px] tracking-wider text-[#96938B]">
            DEPTH
          </div>
          <div className="font-mono-tabular text-sm font-semibold text-[#E2A83B]">
            {rolledTotalScore.toLocaleString('en-IN')}{' '}
            <span className="text-[10px] text-[#96938B]">ft</span>
          </div>
        </div>
      </div>

      {/* Single Unified Reveal Card + Left Companion */}
      <div className="relative">
        <div className="absolute top-1/2 -left-[74px] hidden -translate-y-1/2 md:block">
          <ReelBuddy
            mood={buddyMood}
            whisper={buddyWhisper}
            color={activeTierMeta.color}
          />
        </div>

        <motion.section
          data-testid="reveal-card"
          aria-label={`Round ${result.roundNumber} result: ${finalTier.label}, ${result.score} points.`}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 230, damping: 22 }}
          className="relative w-full overflow-hidden rounded-xl border border-[#32323D] bg-[#18181D]/95 shadow-[0_26px_72px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(243,239,230,0.06)]"
        >
          {/* Top accent strip updates smoothly with tier selection sweep */}
          <div
            className="h-1.5 w-full transition-colors duration-150"
            style={{ backgroundColor: activeTierMeta.color }}
          />

          {/* Ambient corner bloom matching active selection tier */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full transition-all duration-200"
            style={{
              background: `radial-gradient(circle, ${activeTierMeta.color}36 0%, transparent 70%)`,
            }}
          />

          {/* Viewfinder corner crop ticks */}
          <span aria-hidden="true" className="pointer-events-none absolute top-4 left-3.5 h-3 w-3 border-t border-l border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute top-4 right-3.5 h-3 w-3 border-t border-r border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 h-3 w-3 border-b border-l border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-[#E2A83B]/45" />

          <div className="relative p-6 sm:p-9">
            {/* Top row: Prompt Short Label + Live Sweeping Tier Verdict */}
            <div className="flex items-center justify-between gap-4">
              <span className="font-mono-tabular text-xs tracking-wider text-[#96938B]">
                {result.shortLabel.toUpperCase()}
              </span>
              <motion.span
                key={activeTierMeta.id + (tierLocked ? '-locked' : '-sweep')}
                initial={{ scale: tierLocked ? 1.16 : 0.94, opacity: 0.85 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 340, damping: 18 }}
                data-testid="reveal-tier-label"
                className="font-mono-tabular text-xs font-bold tracking-widest uppercase"
                style={{ color: activeTierMeta.color }}
              >
                {activeTierMeta.label}
              </motion.span>
            </div>

            {/* Tier Emblem + Matched Answer Title + Rolling Points */}
            <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-start gap-3.5">
                <motion.div
                  animate={
                    tierLocked
                      ? { scale: [0.92, 1.08, 1], rotate: [0, -4, 0] }
                      : { scale: 0.96 }
                  }
                  transition={{ duration: 0.3 }}
                  className="mt-0.5 shrink-0"
                >
                  <TierEmblemSvg tier={activeTierMeta.id} color={activeTierMeta.color} />
                </motion.div>

                <div>
                  {result.matchedAnswer ? (
                    <>
                      <h1 className="font-display text-3xl leading-tight text-[#F3EFE6] sm:text-4xl">
                        {result.matchedAnswer.canonical}
                      </h1>
                      <p className="mt-1.5 text-xs text-[#96938B]">
                        {[
                          result.matchedAnswer.year ? String(result.matchedAnswer.year) : null,
                          result.matchedAnswer.subtitle ?? null,
                          tierLocked ? finalTier.tagline : 'Measuring rarity…',
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </>
                  ) : (
                    <>
                      <motion.h1
                        initial={{ x: -12, opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        className="font-display text-3xl leading-tight text-[#C84B4B] sm:text-4xl"
                      >
                        Assam
                      </motion.h1>
                      <p className="mt-1.5 text-xs text-[#96938B]">
                        {result.status === 'skipped' ? 'Skipped reel' : 'Time expired'} · 0 ft deeper
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div className="text-left sm:text-right">
                <motion.div
                  animate={tierLocked ? { scale: [0.94, 1.06, 1] } : { scale: 1 }}
                  transition={{ duration: 0.28 }}
                  className="font-mono-tabular text-4xl font-bold tracking-tight sm:text-5xl"
                  style={{ color: activeTierMeta.color }}
                >
                  {result.score > 0 ? `+${rolledRoundScore}` : '0'}
                </motion.div>
                {result.score > 0 && (
                  <div className="mt-0.5 font-mono-tabular text-[11px] text-[#96938B]">
                    ▼ {result.score} ft deeper
                  </div>
                )}
              </div>
            </div>

            {/* Unified Interactive 4-Tier Selection Track */}
            <div className="mt-7" aria-label="Rarity tier track" data-testid="tier-selection-track">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {RARITY_TRACK_TIERS.map((stepId, index) => {
                  const stepMeta = TIERS[stepId];
                  const isPassed = activeStep >= index;
                  const isSelectedNow = activeStep === index;
                  const isFinalLocked = tierLocked && targetStepIndex === index;

                  return (
                    <motion.div
                      key={stepId}
                      animate={
                        isFinalLocked
                          ? { scale: [1, 1.045, 1] }
                          : isSelectedNow
                          ? { scale: 1.02 }
                          : { scale: 1 }
                      }
                      transition={{ duration: 0.22 }}
                      className="relative overflow-hidden rounded-lg border px-3 py-2.5 transition-colors duration-150"
                      style={{
                        borderColor: isSelectedNow
                          ? stepMeta.color
                          : isPassed
                          ? `${stepMeta.color}66`
                          : '#262630',
                        backgroundColor: isSelectedNow
                          ? `${stepMeta.color}18`
                          : isPassed
                          ? '#14141A'
                          : '#111116',
                        boxShadow: isSelectedNow ? `0 0 18px ${stepMeta.color}38` : 'none',
                      }}
                    >
                      {/* Top tier progress bar */}
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24242E]">
                        <motion.div
                          initial={false}
                          animate={{ scaleX: isPassed ? 1 : 0 }}
                          transition={{ duration: 0.16, ease: 'easeOut' }}
                          className="h-full w-full origin-left rounded-full"
                          style={{
                            backgroundColor: stepMeta.color,
                            boxShadow: isSelectedNow ? `0 0 10px ${stepMeta.color}` : 'none',
                          }}
                        />
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span
                          className="truncate text-[11px] font-semibold transition-colors"
                          style={{
                            color: isSelectedNow
                              ? '#F3EFE6'
                              : isPassed
                              ? stepMeta.color
                              : '#7E7B74',
                          }}
                        >
                          {stepMeta.label}
                        </span>
                      </div>
                      <div
                        className="mt-0.5 font-mono-tabular text-[10px] transition-colors"
                        style={{
                          color: isSelectedNow
                            ? stepMeta.color
                            : isPassed
                            ? '#96938B'
                            : '#5D5B56',
                        }}
                      >
                        {stepMeta.minScore}–{stepMeta.maxScore}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Single-Card Next Reel / See Results CTA */}
            <div className="mt-7 flex items-center justify-between gap-4 border-t border-[#282830] pt-5">
              <span className="hidden text-xs font-mono-tabular text-[#96938B] sm:inline">
                Press Enter to continue
              </span>
              <motion.button
                type="button"
                onClick={handleNextClick}
                data-testid="reveal-next-btn"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-6 py-2.5 text-sm font-semibold text-[#0E0E11] shadow-[0_6px_22px_rgba(226,168,59,0.22)] transition-colors duration-150 hover:bg-[#ebb54f] sm:ml-auto sm:w-auto whitespace-nowrap"
              >
                <span>{result.roundNumber === totalRounds ? 'See Results' : 'Next Reel'}</span>
                <ArrowRight className="h-4 w-4" />
              </motion.button>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
