import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, Clapperboard, CornerDownLeft, FastForward } from 'lucide-react';
import { RoundPrompt, RoundResult } from '../types/game';
import { ROUND_DURATION_MS, TIERS } from '../engine/scoring';
import { evaluateGuess } from '../engine/evaluator';
import { GLOBAL_DUBBED_TRAPS } from '../data/day1';
import { playInvalidThud, playValidChime } from '../utils/sound';
import { useRollingNumber } from '../hooks/useRollingNumber';
import { BuddyMood, ReelBuddy } from './ReelBuddy';

interface PlayScreenProps {
  round: RoundPrompt;
  totalRounds: number;
  completedResults: RoundResult[];
  runningScore: number;
  extraPickCounts: Record<string, number>;
  onUrgencyChange?: (urgent: boolean) => void;
  onRoundComplete: (result: RoundResult) => void;
}

const SLATE_READ_MS = 1300;

export function PlayScreen({
  round,
  totalRounds,
  completedResults,
  runningScore,
  extraPickCounts,
  onUrgencyChange,
  onRoundComplete,
}: PlayScreenProps) {
  const rolledScore = useRollingNumber(runningScore, 420);
  const [guess, setGuess] = useState('');
  const [feedback, setFeedback] = useState<{ message: string; isTrap: boolean } | null>(null);
  const [shakeCount, setShakeCount] = useState(0);
  const [displaySeconds, setDisplaySeconds] = useState<string>('25');
  const [isUrgent, setIsUrgent] = useState(false);
  const [slateReady, setSlateReady] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return params.get('autostart') === '1' || reduced;
  });
  const [leadCount, setLeadCount] = useState<number>(2);
  const [buddyMood, setBuddyMood] = useState<BuddyMood>('idle');
  const [buddyWhisper, setBuddyWhisper] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const timeRemainingRef = useRef<number>(ROUND_DURATION_MS);
  const finishedRef = useRef<boolean>(false);
  const attemptsRef = useRef<number>(0);
  const moodTimeoutRef = useRef<number>(0);

  // Reset per-round state & run brief Slate Reading Lead-In before starting clock
  useEffect(() => {
    finishedRef.current = false;
    attemptsRef.current = 0;
    timeRemainingRef.current = ROUND_DURATION_MS;
    setGuess('');
    setFeedback(null);
    setDisplaySeconds('25');
    setIsUrgent(false);
    setBuddyMood('idle');
    setBuddyWhisper(round.roundNumber === 1 ? 'roll camera!' : 'next reel!');
    onUrgencyChange?.(false);

    if (timerBarRef.current) {
      timerBarRef.current.style.transform = 'scaleX(1)';
    }

    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const instantStart = params?.get('autostart') === '1' || reduced;

    setSlateReady(instantStart);
    setLeadCount(2);

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);

    const clearIntroWhisper = window.setTimeout(() => {
      setBuddyWhisper(null);
    }, 1100);

    if (instantStart) {
      return () => {
        window.clearTimeout(focusTimer);
        window.clearTimeout(clearIntroWhisper);
        window.clearTimeout(moodTimeoutRef.current);
        onUrgencyChange?.(false);
      };
    }

    const t1 = window.setTimeout(() => setLeadCount(1), Math.round(SLATE_READ_MS * 0.5));
    const tReady = window.setTimeout(() => setSlateReady(true), SLATE_READ_MS);

    return () => {
      window.clearTimeout(focusTimer);
      window.clearTimeout(clearIntroWhisper);
      window.clearTimeout(t1);
      window.clearTimeout(tReady);
      window.clearTimeout(moodTimeoutRef.current);
      onUrgencyChange?.(false);
    };
  }, [round.id, round.roundNumber, onUrgencyChange]);

  // 60fps requestAnimationFrame timer bar (starts once slateReady = true)
  useEffect(() => {
    if (!slateReady) return;

    const startTime = performance.now();
    let rafId = 0;
    let lastDisplayed = '25';
    let lastUrgent = false;

    const tick = (now: number) => {
      if (finishedRef.current) return;

      const elapsed = now - startTime;
      const remaining = Math.max(0, ROUND_DURATION_MS - elapsed);
      timeRemainingRef.current = remaining;

      const ratio = remaining / ROUND_DURATION_MS;
      if (timerBarRef.current) {
        timerBarRef.current.style.transform = `scaleX(${ratio})`;
      }

      const urgent = remaining <= 5000;
      if (urgent !== lastUrgent) {
        lastUrgent = urgent;
        setIsUrgent(urgent);
        onUrgencyChange?.(urgent);
      }

      const formatted =
        remaining <= 5000
          ? (remaining / 1000).toFixed(1)
          : String(Math.ceil(remaining / 1000));

      if (formatted !== lastDisplayed) {
        lastDisplayed = formatted;
        setDisplaySeconds(formatted);
      }

      if (remaining <= 0) {
        finishedRef.current = true;
        playInvalidThud();
        onRoundComplete({
          roundNumber: round.roundNumber,
          promptId: round.id,
          shortLabel: round.shortLabel,
          prompt: round.prompt,
          status: 'timeout',
          userInput: '',
          score: 0,
          tier: 'assam',
          timeRemainingMs: 0,
          mostObviousPick: round.mostObviousPick,
          attempts: attemptsRef.current,
        });
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [round, slateReady, onUrgencyChange, onRoundComplete]);

  const handleInputChange = (value: string) => {
    if (!slateReady && value.length > 0) {
      // Typing immediately starts the camera clock (zero friction!)
      setSlateReady(true);
    }
    setGuess(value);
    if (value.trim().length > 0) {
      setBuddyMood('typing');
      setBuddyWhisper(null);
    } else if (buddyMood === 'typing') {
      setBuddyMood('idle');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (finishedRef.current) return;
    if (!slateReady) setSlateReady(true);

    const outcome = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS, extraPickCounts);
    attemptsRef.current += 1;

    if (outcome.valid) {
      finishedRef.current = true;
      playValidChime(outcome.tier === 'banisa' || outcome.tier === 'cult');
      onRoundComplete({
        roundNumber: round.roundNumber,
        promptId: round.id,
        shortLabel: round.shortLabel,
        prompt: round.prompt,
        status: 'answered',
        userInput: guess.trim(),
        matchedAnswer: outcome.entry,
        score: outcome.score,
        tier: outcome.tier,
        timeRemainingMs: timeRemainingRef.current,
        mostObviousPick: round.mostObviousPick,
        attempts: attemptsRef.current,
      });
      return;
    }

    playInvalidThud();
    setFeedback({ message: outcome.reason, isTrap: outcome.isTrap });
    setShakeCount((c) => c + 1);
    setBuddyMood(outcome.isTrap ? 'trap' : 'wrong');
    setBuddyWhisper(outcome.isTrap ? 'dubbed trap!' : 'cut!');
    window.clearTimeout(moodTimeoutRef.current);
    moodTimeoutRef.current = window.setTimeout(() => {
      setBuddyMood('idle');
      setBuddyWhisper(null);
    }, 1150);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    });
  };

  const handleSkip = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    playInvalidThud();
    onRoundComplete({
      roundNumber: round.roundNumber,
      promptId: round.id,
      shortLabel: round.shortLabel,
      prompt: round.prompt,
      status: 'skipped',
      userInput: guess.trim(),
      score: 0,
      tier: 'assam',
      timeRemainingMs: timeRemainingRef.current,
      mostObviousPick: round.mostObviousPick,
      attempts: attemptsRef.current,
    });
  };

  return (
    <main className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col justify-between px-4 pb-6 pt-3 sm:justify-center sm:px-6 sm:py-8">
      {/* Subtle urgent crimson edge throb in final 5 seconds */}
      {isUrgent && (
        <div
          aria-hidden="true"
          className="animate-edge-throb pointer-events-none fixed inset-0 z-0 shadow-[inset_0_0_90px_rgba(200,75,75,0.45)]"
        />
      )}

      <div className="relative flex w-full flex-col gap-5 sm:gap-6">
        {/* Top 3-Cluster Cinema HUD */}
        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-4">
          <div className="rounded-xl border border-[#282830] bg-[#18181D]/92 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(243,239,230,0.05)]">
            <div className="font-mono-tabular text-[10px] tracking-wider text-[#96938B]">
              REEL
            </div>
            <div className="font-mono-tabular text-sm font-semibold text-[#F3EFE6]">
              0{round.roundNumber} <span className="text-[#96938B]">/ 0{totalRounds}</span>
            </div>
          </div>

          <div
            className="grid grid-cols-7 gap-1.5"
            aria-label={`Round ${round.roundNumber} of ${totalRounds}`}
          >
            {Array.from({ length: totalRounds }).map((_, idx) => {
              const completed = completedResults[idx];
              const isCurrent = idx === round.roundNumber - 1;
              const bgColor = completed
                ? TIERS[completed.tier].color
                : isCurrent
                ? '#F3EFE6'
                : '#282830';
              return (
                <motion.div
                  key={idx}
                  animate={isCurrent ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                  transition={
                    isCurrent
                      ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.2 }
                  }
                  className="h-2.5 rounded-[3px] transition-colors duration-200"
                  style={{
                    backgroundColor: bgColor,
                    opacity: completed || isCurrent ? 1 : 0.55,
                    boxShadow: isCurrent ? '0 0 12px rgba(243,239,230,0.45)' : 'none',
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
              {rolledScore.toLocaleString('en-IN')} <span className="text-[10px] text-[#96938B]">ft</span>
            </div>
          </div>
        </div>

        {/* Interactive Prompt Slate Frame + Companion */}
        <div className="relative">
          {/* Animated Babu Reel Companion perched on left flank (desktop/tablet) */}
          <div className="absolute top-1/2 -left-[74px] hidden -translate-y-1/2 md:block">
            <ReelBuddy
              mood={buddyMood}
              whisper={buddyWhisper}
              color={isUrgent ? '#C84B4B' : '#E2A83B'}
            />
          </div>

          <motion.section
            key={round.id}
            initial={{ opacity: 0, y: 36, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 220, damping: 22 }}
            className="relative overflow-hidden rounded-xl border border-[#32323D] bg-[#18181D]/95 shadow-[0_26px_70px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(243,239,230,0.07)]"
          >
            {/* Clapperboard Striped Top Bar that SNAPS shut when the slate enters */}
            <div className="animate-clapper-snap flex h-3 w-full items-center justify-between overflow-hidden border-b border-[#2D2D38] bg-[#121217]">
              <div
                aria-hidden="true"
                className="h-full w-full opacity-55"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(125deg, #E2A83B 0px, #E2A83B 8px, transparent 8px, transparent 18px)',
                }}
              />
            </div>

            {/* 60fps Timer Bar flush below clapper strip */}
            <div className="h-1.5 w-full bg-[#24242C]">
              <div
                ref={timerBarRef}
                data-testid="round-timer-bar"
                className="h-full w-full origin-left will-change-transform transition-colors duration-200"
                style={{
                  backgroundColor: isUrgent ? '#C84B4B' : '#E2A83B',
                  transform: 'scaleX(1)',
                }}
              />
            </div>

            {/* Brass 35mm camera gate crop ticks */}
            <span aria-hidden="true" className="pointer-events-none absolute top-6 left-3.5 h-3 w-3 border-t border-l border-[#E2A83B]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute top-6 right-3.5 h-3 w-3 border-t border-r border-[#E2A83B]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute bottom-3.5 left-3.5 h-3 w-3 border-b border-l border-[#E2A83B]/45" />
            <span aria-hidden="true" className="pointer-events-none absolute right-3.5 bottom-3.5 h-3 w-3 border-r border-b border-[#E2A83B]/45" />

            <div className="p-6 sm:p-9">
              {/* Prompt Kicker + Normal Tabular Countdown */}
              <div className="flex items-center justify-between gap-4">
                <span className="inline-flex items-center gap-2 text-xs font-mono-tabular tracking-wider text-[#96938B]">
                  <Clapperboard className="h-3.5 w-3.5 text-[#E2A83B]" />
                  <span>{round.category.toUpperCase()}</span>
                </span>
                <motion.span
                  data-testid="round-timer-seconds"
                  animate={isUrgent ? { scale: [1, 1.09, 1] } : { scale: 1 }}
                  transition={isUrgent ? { duration: 0.7, repeat: Infinity } : { duration: 0.2 }}
                  className={`font-mono-tabular text-xl font-semibold tracking-tight transition-colors ${
                    isUrgent ? 'text-[#C84B4B]' : slateReady ? 'text-[#E2A83B]' : 'text-[#F3EFE6]/70'
                  }`}
                >
                  0:{displaySeconds.includes('.') ? displaySeconds : displaySeconds.padStart(2, '0')}
                </motion.span>
              </div>

              {/* Prompt Question with subtle staged entry */}
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.28 }}
                className="mt-4 font-display text-[30px] leading-[1.15] tracking-normal text-[#F3EFE6] text-balance sm:text-[38px]"
              >
                {round.prompt}
              </motion.h1>

              <p className="mt-2 font-mono-tabular text-[11px] tracking-wider text-[#96938B]/80">
                ▼ rarer picks sink deeper into the archive ▼
              </p>

              {/* Input Form with Cinema Gate Shake Wrapper */}
              <form onSubmit={handleSubmit} className="mt-5" noValidate>
                <div
                  key={shakeCount}
                  className={`flex items-stretch gap-2 ${shakeCount > 0 ? 'animate-shake' : ''}`}
                >
                  <label htmlFor="chitram-guess-input" className="sr-only">
                    Your Telugu cinema answer
                  </label>
                  <input
                    id="chitram-guess-input"
                    ref={inputRef}
                    type="text"
                    value={guess}
                    onChange={(e) => handleInputChange(e.target.value)}
                    placeholder={round.placeholder}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="words"
                    spellCheck={false}
                    enterKeyHint="send"
                    className={`min-h-[52px] min-w-0 flex-1 rounded-xl border bg-[#0E0E11]/95 px-4 text-base text-[#F3EFE6] placeholder:text-[#96938B]/55 transition-all focus-visible:outline-none ${
                      feedback
                        ? feedback.isTrap
                          ? 'border-[#E2A83B]/80 focus:shadow-[0_0_0_3px_rgba(226,168,59,0.18)]'
                          : 'border-[#C84B4B]/80 focus:shadow-[0_0_0_3px_rgba(200,75,75,0.18)]'
                        : isUrgent
                        ? 'border-[#C84B4B]/65 focus:border-[#C84B4B] focus:shadow-[0_0_0_3px_rgba(200,75,75,0.2)]'
                        : 'border-[#2E2E38] focus:border-[#E2A83B] focus:shadow-[0_0_0_3px_rgba(226,168,59,0.16)]'
                    }`}
                  />
                  <motion.button
                    type="submit"
                    aria-label="Submit guess"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.96 }}
                    className="inline-flex min-h-[52px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#E2A83B] px-5 text-sm font-semibold text-[#0E0E11] shadow-[0_4px_16px_rgba(226,168,59,0.22)] transition-colors duration-150 hover:bg-[#ebb54f] whitespace-nowrap"
                  >
                    <span>Guess</span>
                    <CornerDownLeft className="h-4 w-4" />
                  </motion.button>
                </div>

                {/* Reserved feedback slot (Slate Lead-In whisper OR Wrong/Trap alert) */}
                <div className="mt-3 min-h-[28px]" role="status" aria-live="polite">
                  <AnimatePresence mode="wait">
                    {feedback ? (
                      <motion.div
                        key={`fb-${shakeCount}-${feedback.message}`}
                        data-testid="inline-feedback"
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16 }}
                        className={`flex items-start gap-2 text-[13px] leading-snug ${
                          feedback.isTrap ? 'text-[#E2A83B]' : 'text-[#E06C6C]'
                        }`}
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{feedback.message}</span>
                      </motion.div>
                    ) : !slateReady ? (
                      <motion.div
                        key="slate-read"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center gap-2 font-mono-tabular text-[11px] tracking-wider text-[#E2A83B]"
                      >
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#E2A83B]" />
                        <span>SLATE LOCKED · CAMERA ROLLS IN {leadCount}… (TYPE TO START)</span>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </form>
            </div>
          </motion.section>
        </div>

        {/* Subtle Skip to Assam button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-[#96938B] transition-colors hover:bg-[#18181D]/90 hover:text-[#C84B4B]"
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>Blanking out? Skip to Assam</span>
          </button>
        </div>
      </div>
    </main>
  );
}
