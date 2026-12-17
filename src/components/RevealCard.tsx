import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
        <path d="M13 30 L15 18 L21 23 L24 14 L27 23 L33 18 L35 30 Z" fill={`${color}40`} stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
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
        <path d="M24 14 L29 21 M34 24 L27 29 M24 34 L19 27 M14 24 L21 19" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (tier === 'routine') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.5" />
        <rect x="13" y="17" width="22" height="14" rx="2.5" stroke={color} strokeWidth="1.5" fill={`${color}26`} />
        <line x1="20" y1="17" x2="20" y2="31" stroke={color} strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
    );
  }
  // Assam train badge
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="20" fill={`${color}18`} stroke={color} strokeWidth="1.5" />
      <rect x="14" y="16" width="20" height="13" rx="3" stroke={color} strokeWidth="1.5" fill={`${color}25`} />
      <line x1="17" y1="33" x2="31" y2="33" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="19" cy="29" r="2" fill={color} />
      <circle cx="29" cy="29" r="2" fill={color} />
    </svg>
  );
}

const GATE_Y_OFFSETS = [28, 86, 144, 202];

export function RevealCard({
  result,
  totalRounds,
  completedResults,
  runningScore,
  onPlungeLanded,
  onAdvance,
}: RevealCardProps) {
  const tier = TIERS[result.tier];
  const targetStepIndex =
    result.tier === 'assam' ? -1 : RARITY_TRACK_TIERS.indexOf(result.tier);

  const shouldSkipPlunge = () => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return params.get('autostart') === '1' || reduced;
  };

  const [plungePhase, setPlungePhase] = useState<'plunging' | 'landed'>(() =>
    shouldSkipPlunge() || targetStepIndex < 0 ? 'landed' : 'plunging'
  );
  const [revealedStep, setRevealedStep] = useState<number>(() =>
    shouldSkipPlunge() ? targetStepIndex : targetStepIndex >= 0 ? 0 : -1
  );

  const rolledRoundScore = useRollingNumber(
    plungePhase === 'landed' ? result.score : 0,
    560,
    0
  );
  const displayTotal =
    plungePhase === 'landed'
      ? runningScore
      : Math.max(0, runningScore - result.score);
  const rolledTotalScore = useRollingNumber(displayTotal, 580);

  // Trigger landing celebration callback once when transition to landed completes
  const [landedTriggered, setLandedTriggered] = useState(false);

  const triggerLanded = useCallback(() => {
    setRevealedStep(targetStepIndex);
    setPlungePhase('landed');
  }, [targetStepIndex]);

  useEffect(() => {
    if (plungePhase === 'landed' && !landedTriggered) {
      setLandedTriggered(true);
      onPlungeLanded?.(result);
    }
  }, [plungePhase, landedTriggered, onPlungeLanded, result]);

  // Choreographed multi-gate plunge timeline
  useEffect(() => {
    setLandedTriggered(false);

    if (shouldSkipPlunge() || targetStepIndex < 0) {
      setRevealedStep(targetStepIndex);
      setPlungePhase('landed');
      return;
    }

    setPlungePhase('plunging');
    setRevealedStep(0);
    playTierTick(0);

    const STEP_MS = 270;
    const timers: number[] = [];

    for (let step = 1; step <= targetStepIndex; step++) {
      timers.push(
        window.setTimeout(() => {
          setRevealedStep(step);
          playTierTick(step);
        }, step * STEP_MS)
      );
    }

    const landDelay = (targetStepIndex + 1) * STEP_MS + 200;
    timers.push(
      window.setTimeout(() => {
        setPlungePhase('landed');
      }, landDelay)
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [result.roundNumber, targetStepIndex]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (plungePhase === 'plunging') {
          triggerLanded();
        } else {
          onAdvance();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onAdvance, plungePhase, triggerLanded]);

  const currentGateTierId =
    revealedStep >= 0 ? RARITY_TRACK_TIERS[Math.min(revealedStep, 3)] : 'assam';
  const currentGlowColor = TIERS[currentGateTierId].color;

  const buddyMood: BuddyMood =
    plungePhase === 'plunging'
      ? 'plunging'
      : result.tier === 'banisa' || result.tier === 'cult'
      ? 'rare'
      : result.tier === 'assam'
      ? 'assam'
      : 'locked';

  const buddyWhisper =
    plungePhase === 'plunging'
      ? revealedStep >= 2
        ? 'sinking deep…'
        : 'dropping…'
      : result.tier === 'banisa'
      ? 'banisa!'
      : result.tier === 'cult'
      ? 'cult classic!'
      : result.tier === 'assam'
      ? 'assam…'
      : 'locked!';

  const capsuleY =
    revealedStep >= 0
      ? GATE_Y_OFFSETS[Math.min(revealedStep, GATE_Y_OFFSETS.length - 1)] - 14
      : 10;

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
              ? isJustCompleted && plungePhase === 'plunging'
                ? currentGlowColor
                : TIERS[completed.tier].color
              : '#282830';
            return (
              <motion.div
                key={idx}
                animate={
                  isJustCompleted && plungePhase === 'landed'
                    ? { scale: [1, 1.18, 1] }
                    : { scale: 1 }
                }
                transition={{ duration: 0.32 }}
                className="h-2.5 rounded-[3px] transition-colors duration-200"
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

      {/* Main Reveal Frame + Left Companion */}
      <div className="relative">
        <div className="absolute top-1/2 -left-[74px] hidden -translate-y-1/2 md:block">
          <ReelBuddy
            mood={buddyMood}
            whisper={buddyWhisper}
            color={plungePhase === 'plunging' ? currentGlowColor : tier.color}
          />
        </div>

        <motion.section
          data-testid="reveal-card"
          aria-label={`Round ${result.roundNumber} result: ${tier.label}, ${result.score} points.`}
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -28, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 210, damping: 22 }}
          onClick={plungePhase === 'plunging' ? triggerLanded : undefined}
          className={`relative w-full overflow-hidden rounded-xl border border-[#32323D] bg-[#18181D]/95 shadow-[0_26px_72px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(243,239,230,0.06)] ${
            plungePhase === 'plunging' ? 'cursor-pointer' : ''
          }`}
        >
          {/* Top accent line transitions smoothly with falling tier */}
          <div
            className="h-1.5 w-full transition-colors duration-200"
            style={{
              backgroundColor: plungePhase === 'plunging' ? currentGlowColor : tier.color,
            }}
          />

          {/* Ambient corner bloom matching current/landed tier */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full transition-all duration-300"
            style={{
              background: `radial-gradient(circle, ${
                plungePhase === 'plunging' ? currentGlowColor : tier.color
              }38 0%, transparent 70%)`,
            }}
          />

          {/* Viewfinder corner crop ticks */}
          <span aria-hidden="true" className="pointer-events-none absolute top-4 left-3.5 h-3 w-3 border-t border-l border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute top-4 right-3.5 h-3 w-3 border-t border-r border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 h-3 w-3 border-b border-l border-[#E2A83B]/45" />
          <span aria-hidden="true" className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-[#E2A83B]/45" />

          <AnimatePresence mode="wait">
            {plungePhase === 'plunging' ? (
              /* STAGE 1: THE KRILLION-INSPIRED TIER GATE PLUNGE */
              <motion.div
                key="plunge-stage"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.18 }}
                className="relative p-6 sm:p-9"
              >
                <div className="flex items-center justify-between text-xs font-mono-tabular text-[#96938B]">
                  <span>{result.shortLabel.toUpperCase()}</span>
                  <span style={{ color: currentGlowColor }}>MEASURING DEPTH…</span>
                </div>

                {/* Vertical Plunge Shaft with 4 Horizontal Rarity Gates */}
                <div className="relative mt-5 h-[256px] overflow-hidden rounded-lg border border-[#282830]/80 bg-[#101015]/90 px-4">
                  {/* Horizontal Tier Threshold Gate Lines */}
                  {RARITY_TRACK_TIERS.map((stepId, idx) => {
                    const stepMeta = TIERS[stepId];
                    const passed = revealedStep >= idx;
                    const isActive = revealedStep === idx;
                    return (
                      <div
                        key={stepId}
                        className={`absolute right-4 left-4 flex items-center justify-between border-t border-dashed pt-1 transition-all duration-200 ${
                          isActive ? 'animate-gate-flash' : ''
                        }`}
                        style={{
                          top: `${GATE_Y_OFFSETS[idx]}px`,
                          borderColor: passed ? stepMeta.color : 'rgba(150,147,139,0.22)',
                        }}
                      >
                        <span
                          className="font-mono-tabular text-[11px] font-semibold tracking-wider uppercase transition-colors"
                          style={{
                            color: passed ? stepMeta.color : 'rgba(150,147,139,0.45)',
                          }}
                        >
                          {stepMeta.label}
                        </span>
                        <span
                          className="font-mono-tabular text-[10px]"
                          style={{
                            color: passed ? '#F3EFE6' : 'rgba(150,147,139,0.35)',
                          }}
                        >
                          {stepMeta.minScore}–{stepMeta.maxScore.toLocaleString('en-IN')} ft
                        </span>
                      </div>
                    );
                  })}

                  {/* Falling Illuminated Answer Capsule */}
                  <motion.div
                    initial={{ y: -24, rotate: -2 }}
                    animate={{
                      y: capsuleY,
                      rotate: revealedStep % 2 === 0 ? 1.4 : -1.4,
                      scale: revealedStep >= 2 ? 1.05 : 1,
                    }}
                    transition={{ type: 'spring', stiffness: 170, damping: 16 }}
                    className="relative z-10 mx-auto w-fit"
                  >
                    <div
                      className={`inline-flex items-center gap-2 rounded-lg border bg-[#18181D] px-4 py-2 font-display text-xl tracking-wide text-[#F3EFE6] shadow-2xl sm:text-2xl ${
                        revealedStep >= 2 ? 'animate-gold-pulse' : ''
                      }`}
                      style={{
                        borderColor: currentGlowColor,
                        boxShadow: `0 0 24px ${currentGlowColor}44`,
                      }}
                    >
                      <span>“{result.matchedAnswer?.canonical ?? result.userInput}”</span>
                      <span
                        aria-hidden="true"
                        className="text-xs font-mono-tabular"
                        style={{ color: currentGlowColor }}
                      >
                        ▼
                      </span>
                    </div>
                  </motion.div>
                </div>

                <div className="mt-4 text-center font-mono-tabular text-[11px] text-[#96938B]">
                  Click or press Enter to skip drop
                </div>
              </motion.div>
            ) : (
              /* STAGE 2: LANDED TIER BLOOM & FULL RESULT */
              <motion.div
                key="landed-stage"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 240, damping: 20 }}
                className="relative p-6 sm:p-9"
              >
                {/* Top row: Category + Tier Name */}
                <div className="flex items-center justify-between gap-4">
                  <span className="font-mono-tabular text-xs tracking-wider text-[#96938B]">
                    {result.shortLabel.toUpperCase()}
                  </span>
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 16 }}
                    className="font-mono-tabular text-xs font-bold tracking-widest uppercase"
                    style={{ color: tier.color }}
                  >
                    {tier.label}
                  </motion.span>
                </div>

                {/* Tier Emblem + Matched Answer + Rolling Points */}
                <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <motion.div
                      initial={{ scale: 0.4, rotate: -14 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                      className="mt-0.5 shrink-0"
                    >
                      <TierEmblemSvg tier={result.tier} color={tier.color} />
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
                              tier.tagline,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </>
                      ) : (
                        <>
                          <motion.h1
                            initial={{ x: -14, opacity: 0 }}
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
                      initial={{ scale: 0.8 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                      className="font-mono-tabular text-4xl font-bold tracking-tight sm:text-5xl"
                      style={{ color: tier.color }}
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

                {/* 4-Step Rarity Track */}
                <div className="mt-7" aria-label="Rarity tier track">
                  <div className="grid grid-cols-4 gap-2">
                    {RARITY_TRACK_TIERS.map((stepId, index) => {
                      const stepMeta = TIERS[stepId];
                      const isLit = targetStepIndex >= index;
                      const isExact = targetStepIndex === index;
                      return (
                        <div key={stepId} className="flex flex-col gap-2">
                          <motion.div
                            initial={{ scaleX: 0.6 }}
                            animate={{ scaleX: 1 }}
                            transition={{ delay: index * 0.05, duration: 0.24 }}
                            className="h-2 origin-left rounded-full"
                            style={{
                              backgroundColor: isLit ? stepMeta.color : '#282830',
                              boxShadow: isExact ? `0 0 14px ${stepMeta.color}88` : 'none',
                            }}
                          />
                          <div
                            className={`truncate text-[11px] font-medium ${
                              isExact
                                ? 'font-semibold text-[#F3EFE6]'
                                : isLit
                                ? 'text-[#96938B]'
                                : 'text-[#96938B]/45'
                            }`}
                          >
                            {stepMeta.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Explicit Next Reel / See Results button */}
                <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#282830] pt-5">
                  <span className="hidden text-xs font-mono-tabular text-[#96938B] sm:inline">
                    Press Enter to continue
                  </span>
                  <motion.button
                    type="button"
                    onClick={onAdvance}
                    data-testid="reveal-next-btn"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-6 py-2.5 text-sm font-semibold text-[#0E0E11] shadow-[0_6px_22px_rgba(226,168,59,0.22)] transition-colors duration-150 hover:bg-[#ebb54f] sm:ml-auto sm:w-auto whitespace-nowrap"
                  >
                    <span>{result.roundNumber === totalRounds ? 'See Results' : 'Next Reel'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>
      </div>
    </main>
  );
}
