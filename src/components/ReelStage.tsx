import React, { MutableRefObject, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, ArrowRight, Clapperboard, CornerDownLeft, FastForward } from 'lucide-react';
import { GamePhase, RoundPrompt, RoundResult, TierId } from '../types/game';
import { ROUND_DURATION_MS, TIERS } from '../engine/scoring';
import { evaluateGuess } from '../engine/evaluator';
import { GLOBAL_DUBBED_TRAPS } from '../data/day1';
import {
  playAcceptClick,
  playFilmJamSnap,
  playInvalidThud,
  playReelLockStamp,
  playSprocketPulse,
  playUrgentTick,
} from '../utils/sound';
import { useVisualViewport } from '../hooks/useVisualViewport';
import { LiveReelMotion } from './CinemaBackdrop';

interface ReelStageProps {
  phase: Extract<GamePhase, 'playing' | 'reveal'>;
  round: RoundPrompt;
  totalRounds: number;
  completedResults: RoundResult[];
  latestResult: RoundResult | null;
  runningScore: number;
  extraPickCounts: Record<string, number>;
  liveReelRef: MutableRefObject<LiveReelMotion>;
  onLiveFootageChange: (footage: number, activeTier: TierId | null) => void;
  onUrgencyChange?: (urgent: boolean) => void;
  onRoundComplete: (result: RoundResult) => void;
  onPlungeLanded?: (result: RoundResult) => void;
  onAdvance: () => void;
}

const SLATE_READ_MS = 600;
const NEUTRAL_DROP_COLOR = '#E2A83B';

interface DistanceMarker {
  id: number;
  feet: number;
}

const DISTANCE_MARKS = [250, 500, 750];

const SPARK_PARTICLES = [
  { x: -94, y: -42, size: 5.5, delay: 0 },
  { x: -124, y: 12, size: 4, delay: 0.03 },
  { x: -72, y: 56, size: 4, delay: 0.05 },
  { x: 96, y: -46, size: 5.5, delay: 0.01 },
  { x: 128, y: 8, size: 4.5, delay: 0.04 },
  { x: 78, y: 58, size: 4, delay: 0.02 },
  { x: -32, y: -62, size: 3.5, delay: 0.06 },
  { x: 38, y: -60, size: 4, delay: 0.04 },
  { x: -42, y: 64, size: 4, delay: 0.05 },
  { x: 46, y: 60, size: 3.5, delay: 0.03 },
];

/**
 * Duration scales significantly by tier/footage (Krillion-style suspense):
 * - Routine (50–250 ft):   ~1.1s – 1.4s (short gentle roll, coasts to early stop)
 * - Cinephile (251–550 ft): ~1.85s – 2.4s (brisk, keeps going past 250 ft!)
 * - Cult Fan (551–850 ft):  ~2.85s – 3.45s (fast, thrilling plunge past 500 ft!)
 * - Banisa (851–1,000 ft):  ~4.0s – 4.4s (longest & fastest, with a heart-stopping hesitation near 830 ft!)
 */
function getDropDurationMs(score: number): number {
  if (score <= 0) return 540;
  if (score <= 250) return 1050 + ((score - 50) / 200) * 320;
  if (score <= 550) return 1820 + ((score - 251) / 299) * 560;
  if (score <= 850) return 2800 + ((score - 551) / 299) * 650;
  return 3980 + ((score - 851) / 149) * 420;
}

/**
 * Non-linear Krillion-style descent physics:
 * - First 8% of time: brief anticipatory upward "hop" before diving into the reel (footage stays 0).
 * - Routine..Cult: smooth acceleration to a score-scaled peak velocity, then suspenseful coasting brake.
 * - Banisa (>= 851 ft): rockets down to ~830 ft, visibly slows & wobbles (teasing a Cult Fan stop!),
 *   then fires a dramatic second-wind turbo burst past 850 ft!
 */
function sampleReelDrop(
  t: number,
  targetScore: number
): { footage: number; phase: 'hop' | 'drop' | 'tease' | 'surge' } {
  const ct = Math.min(1, Math.max(0, t));
  if (targetScore <= 0) return { footage: 0, phase: 'hop' };

  const HOP_END = 0.08;
  if (ct < HOP_END) {
    return { footage: 0, phase: 'hop' };
  }

  const u = (ct - HOP_END) / (1 - HOP_END); // 0..1 active drop window

  if (targetScore >= 851) {
    // Banisa signature suspense curve!
    const teaseFoot = 828;
    if (u < 0.62) {
      const k = u / 0.62;
      // Accelerates hard then begins decelerating as if stopping around 828 ft
      const ease = k < 0.3 ? 1.8 * k * k : 1 - Math.pow(1 - k, 2.5);
      return { footage: ease * teaseFoot, phase: 'drop' };
    }
    if (u < 0.77) {
      // Dramatic suspense hang! Barely creeps 828 -> 843 ft
      const k = (u - 0.62) / 0.15;
      return { footage: teaseFoot + k * 15, phase: 'tease' };
    }
    // Second-wind turbo burst past 850 ft into Banisa!
    const k = (u - 0.77) / 0.23;
    const surge = 1 - Math.pow(1 - k, 2.8);
    return {
      footage: teaseFoot + 15 + surge * (targetScore - (teaseFoot + 15)),
      phase: 'surge',
    };
  }

  // Smooth acceleration -> cruise -> long suspenseful coasting brake
  const ease = u < 0.22 ? 2.4 * u * u * 0.55 : 1 - Math.pow(1 - u, 2.75);
  return { footage: Math.min(targetScore, ease * targetScore), phase: 'drop' };
}

/** Hero animated 35mm Film Reel Puck (CHITRAM's diving character on the film strip!) */
function DivingReelPuck({
  angle,
  color,
  velocity,
  landed,
  isAssam,
  tier,
}: {
  angle: number;
  color: string;
  velocity: number;
  landed: boolean;
  isAssam: boolean;
  tier: TierId;
}) {
  return (
    <div className="relative flex h-[92px] w-[92px] items-center justify-center sm:h-[108px] sm:w-[108px]">
      {/* Soft projector halo behind the diving reel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-colors duration-300"
        style={{
          backgroundColor: `${color}${landed ? '44' : Math.round((0.18 + velocity * 0.32) * 255).toString(16).padStart(2, '0')}`,
        }}
      />

      {/* Upward aerodynamic speed trails behind the diving reel puck */}
      {!landed && !isAssam && velocity > 0.14 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 inset-x-3 flex justify-between"
          style={{ opacity: Math.min(0.85, velocity * 0.95) }}
        >
          <span
            className="w-[2px] rounded-full"
            style={{
              height: `${24 + velocity * 42}px`,
              background: `linear-gradient(0deg, ${color}, transparent)`,
            }}
          />
          <span
            className="w-[2px] -mt-3 rounded-full"
            style={{
              height: `${34 + velocity * 52}px`,
              background: `linear-gradient(0deg, #F3EFE6, transparent)`,
            }}
          />
          <span
            className="w-[2px] rounded-full"
            style={{
              height: `${24 + velocity * 42}px`,
              background: `linear-gradient(0deg, ${color}, transparent)`,
            }}
          />
        </div>
      )}

      {/* Detailed Rotating 35mm Cinema Reel Puck */}
      <svg
        viewBox="0 0 120 120"
        className="relative h-full w-full drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]"
        style={{ transform: `rotate(${angle}deg)` }}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="divingReelFace" cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#353542" />
            <stop offset="60%" stopColor="#191922" />
            <stop offset="100%" stopColor="#0D0D12" />
          </radialGradient>
        </defs>

        {/* Outer metallic flange */}
        <circle
          cx="60"
          cy="60"
          r="54"
          fill="url(#divingReelFace)"
          stroke={color}
          strokeWidth={landed ? '3' : '2.2'}
        />
        {/* Inner celluloid film pack */}
        <circle
          cx="60"
          cy="60"
          r="43"
          fill="#0A0A0E"
          stroke={color}
          strokeOpacity="0.35"
          strokeWidth="1.2"
        />

        {/* 5 classic 35mm reel cutouts */}
        {[0, 72, 144, 216, 288].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={60 + Math.cos(rad) * 30}
              cy={60 + Math.sin(rad) * 30}
              r="10.5"
              fill="#07070A"
              stroke={color}
              strokeOpacity={landed ? '0.45' : '0.24'}
              strokeWidth="1.4"
            />
          );
        })}

        {/* Machined center hub */}
        <circle cx="60" cy="60" r="15" fill="#17171F" stroke={color} strokeWidth="2" />
        <circle cx="60" cy="60" r="6" fill={color} />
        <circle cx="60" cy="60" r="2.2" fill="#0E0E11" />
      </svg>

      {/* Subtle tier crown / flame / icon overlay pops cleanly on hub ONLY when landed */}
      <AnimatePresence>
        {landed && (
          <motion.span
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 18 }}
            aria-hidden="true"
            className="pointer-events-none absolute -right-1 -bottom-1 flex h-8 w-8 items-center justify-center rounded-full border-2 bg-[#111116] text-sm shadow-lg"
            style={{ borderColor: color }}
          >
            {TIERS[tier].emoji}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ReelStage({
  phase,
  round,
  totalRounds,
  completedResults,
  latestResult,
  runningScore,
  extraPickCounts,
  liveReelRef,
  onLiveFootageChange,
  onUrgencyChange,
  onRoundComplete,
  onPlungeLanded,
  onAdvance,
}: ReelStageProps) {
  // --- PLAY PHASE STATE ---
  const [guess, setGuess] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; isTrap: boolean } | null>(null);
  const [rejectedGuesses, setRejectedGuesses] = useState<string[]>([]);
  const [shakeCount, setShakeCount] = useState(0);
  const [displaySeconds, setDisplaySeconds] = useState<string>('25');
  const [isUrgent, setIsUrgent] = useState(false);
  const [slateReady, setSlateReady] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return params.get('autostart') === '1' || reduced;
  });

  const vp = useVisualViewport(inputFocused);
  const isKeyboardCompact = vp.isKeyboardCompact && phase === 'playing';

  const inputRef = useRef<HTMLInputElement | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const timeRemainingRef = useRef<number>(ROUND_DURATION_MS);
  const finishedRef = useRef<boolean>(false);
  const attemptsRef = useRef<number>(0);

  // --- CONTINUOUS REEL DROP PHYSICS STATE ---
  const [liveRoundFootage, setLiveRoundFootage] = useState(0);
  const [liveTotalFootage, setLiveTotalFootage] = useState(runningScore);
  const [liveVelocity, setLiveVelocity] = useState(0);
  const [dropMotionPhase, setDropMotionPhase] = useState<'hop' | 'drop' | 'tease' | 'surge'>('hop');
  const [dropLanded, setDropLanded] = useState(false);
  const [puckAngle, setPuckAngle] = useState(0);
  const [distanceMarkers, setDistanceMarkers] = useState<DistanceMarker[]>([]);

  const landedFiredRef = useRef(false);
  const skipDropRef = useRef(false);

  const shouldSkipAnimation = () => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    return params.get('autostart') === '1' || reduced;
  };

  // Sync resting reel footage when in 'playing' phase
  useEffect(() => {
    if (phase !== 'playing') return;
    setLiveRoundFootage(0);
    setLiveTotalFootage(runningScore);
    setLiveVelocity(0);
    setDropMotionPhase('hop');
    setDropLanded(false);
    setDistanceMarkers([]);
    liveReelRef.current = {
      footage: runningScore,
      velocity: 0,
      accentColor: isUrgent ? '#C84B4B' : NEUTRAL_DROP_COLOR,
      jammed: false,
    };
    onLiveFootageChange(runningScore, null);
  }, [phase, runningScore, isUrgent, liveReelRef, onLiveFootageChange]);

  // Keep the prompt visible at the top of the screen when iOS/Android opens the virtual keyboard
  useEffect(() => {
    if (phase !== 'playing' || !isKeyboardCompact || typeof window === 'undefined') return;
    const snapToTop = () => {
      if (window.scrollY > 0) {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      }
    };
    snapToTop();
    const rafId = window.requestAnimationFrame(snapToTop);
    return () => window.cancelAnimationFrame(rafId);
  }, [phase, isKeyboardCompact, vp.visibleTop, vp.visibleHeight]);

  // Reset per-round play state when entering a new round
  useEffect(() => {
    if (phase !== 'playing') return;
    finishedRef.current = false;
    attemptsRef.current = 0;
    timeRemainingRef.current = ROUND_DURATION_MS;
    setGuess('');
    setFeedback(null);
    setRejectedGuesses([]);
    setDisplaySeconds('25');
    setIsUrgent(false);
    onUrgencyChange?.(false);

    if (timerBarRef.current) {
      timerBarRef.current.style.transform = 'scaleX(1)';
    }

    const instantStart = shouldSkipAnimation();
    setSlateReady(instantStart);

    const focusTimer =
      !vp.isTouchDevice && !vp.isMobileWidth
        ? window.setTimeout(() => {
            inputRef.current?.focus({ preventScroll: true });
          }, 50)
        : null;

    if (instantStart) {
      return () => {
        if (focusTimer !== null) window.clearTimeout(focusTimer);
        onUrgencyChange?.(false);
      };
    }

    const tReady = window.setTimeout(() => setSlateReady(true), SLATE_READ_MS);

    return () => {
      if (focusTimer !== null) window.clearTimeout(focusTimer);
      window.clearTimeout(tReady);
      onUrgencyChange?.(false);
    };
  }, [phase, round.id, round.roundNumber, onUrgencyChange, vp.isTouchDevice, vp.isMobileWidth]);

  // 60fps Timer bar during 'playing' + 1-second mechanical tick in final 5 seconds
  useEffect(() => {
    if (phase !== 'playing' || !slateReady) return;

    const startTime = performance.now();
    let rafId = 0;
    let lastDisplayed = '25';
    let lastUrgent = false;
    let lastUrgentSecond = 6;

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

      if (urgent && remaining > 0) {
        const secInt = Math.ceil(remaining / 1000);
        if (secInt < lastUrgentSecond && secInt >= 1) {
          lastUrgentSecond = secInt;
          playUrgentTick(secInt);
        }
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
  }, [phase, round, slateReady, onUrgencyChange, onRoundComplete]);

  const notifyLandedOnce = useCallback(
    (res: RoundResult) => {
      if (!landedFiredRef.current) {
        landedFiredRef.current = true;
        onPlungeLanded?.(res);
      }
    },
    [onPlungeLanded]
  );

  // --- SUSPENSEFUL KRILLION-STYLE 60FPS DROP PHYSICS (NO TIER SPOILER UNTIL STOP!) ---
  useEffect(() => {
    if (phase !== 'reveal' || !latestResult) return;

    landedFiredRef.current = false;
    skipDropRef.current = false;

    const targetGain = latestResult.score;
    const startTotal = Math.max(0, runningScore - targetGain);
    const finalTotal = startTotal + targetGain;
    const finalTierId = latestResult.tier;

    // Instant settle for reduced-motion or autostart
    if (shouldSkipAnimation()) {
      setLiveRoundFootage(targetGain);
      setLiveTotalFootage(finalTotal);
      setLiveVelocity(0);
      setDropLanded(true);
      setDistanceMarkers([]);
      liveReelRef.current = {
        footage: finalTotal,
        velocity: 0,
        accentColor: TIERS[finalTierId].color,
        jammed: false,
      };
      onLiveFootageChange(finalTotal, finalTierId);
      notifyLandedOnce(latestResult);
      return;
    }

    // ASSAM (0 ft): Hop -> CLUNK film jam right at current footage!
    if (targetGain <= 0) {
      setLiveRoundFootage(0);
      setLiveTotalFootage(startTotal);
      setLiveVelocity(0);
      setDropMotionPhase('hop');
      setDropLanded(false);
      setDistanceMarkers([]);

      const tJam = window.setTimeout(() => {
        playFilmJamSnap();
        liveReelRef.current = {
          footage: startTotal,
          velocity: 0,
          accentColor: TIERS.assam.color,
          jammed: true,
        };
        setPuckAngle((prev) => prev - 36);
      }, 130);

      const tSettle = window.setTimeout(() => {
        liveReelRef.current.jammed = false;
        setDropLanded(true);
        onLiveFootageChange(startTotal, 'assam');
        notifyLandedOnce(latestResult);
      }, 540);

      return () => {
        window.clearTimeout(tJam);
        window.clearTimeout(tSettle);
        liveReelRef.current.jammed = false;
      };
    }

    // POSITIVE DROP: Both duration AND peak velocity scale cleanly with footage!
    const durationMs = getDropDurationMs(targetGain);
    const startTime = performance.now();
    let prevTime = startTime;
    let prevFeet = 0;
    let lastPulseFeet = 0;
    let nextDistIdx = 0;
    let markerSeq = 0;
    let rafId = 0;
    let lastUiSync = 0;

    setLiveRoundFootage(0);
    setLiveTotalFootage(startTotal);
    setLiveVelocity(0);
    setDropMotionPhase('hop');
    setDropLanded(false);
    setDistanceMarkers([]);

    const stepFrame = (now: number) => {
      if (skipDropRef.current) return;

      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const dtSec = Math.max(0.004, (now - prevTime) / 1000);
      prevTime = now;

      const { footage: curFeet, phase: mPhase } = sampleReelDrop(t, targetGain);
      const deltaFeet = Math.max(0, curFeet - prevFeet);
      prevFeet = curFeet;

      // Instantaneous velocity (ft/s) normalized 0..1 — naturally faster on deeper tiers!
      const feetPerSec = deltaFeet / dtSec;
      const normVelocity = Math.min(1, feetPerSec / 760);
      const curTotal = startTotal + curFeet;

      // Drive 60fps canvas directly (neutral color during drop — NO tier spoiler!)
      liveReelRef.current = {
        footage: curTotal,
        velocity: t < 1 ? normVelocity : 0,
        accentColor: t >= 1 ? TIERS[finalTierId].color : NEUTRAL_DROP_COLOR,
        jammed: false,
      };

      // Subtle rising mechanical sprocket clicks every ~75 ft
      if (curFeet - lastPulseFeet >= 75) {
        lastPulseFeet = curFeet;
        playSprocketPulse(curFeet / 1000);
      }

      // Neutral distance splice lines rushing upward past the reel (250 FT, 500 FT, 750 FT)
      while (nextDistIdx < DISTANCE_MARKS.length && curFeet >= DISTANCE_MARKS[nextDistIdx]) {
        const feet = DISTANCE_MARKS[nextDistIdx];
        nextDistIdx += 1;
        markerSeq += 1;
        const id = markerSeq;
        setDistanceMarkers((prev) => [...prev.slice(-2), { id, feet }]);
      }

      // Sync React HUD / puck / side gauge smoothly (~35fps during motion, exact on stop)
      if (t >= 1 || now - lastUiSync >= 28) {
        lastUiSync = now;
        const roundedFeet = t >= 1 ? targetGain : Math.round(curFeet);
        const roundedTotal = t >= 1 ? finalTotal : Math.round(curTotal);
        setLiveRoundFootage(roundedFeet);
        setLiveTotalFootage(roundedTotal);
        setLiveVelocity(t >= 1 ? 0 : normVelocity);
        setDropMotionPhase(mPhase);
        setPuckAngle((prev) => prev + deltaFeet * 1.45);
        // Pass null tier while dropping so the right-side gauge doesn't spoil the tier either!
        onLiveFootageChange(roundedTotal, t >= 1 ? finalTierId : null);
      }

      if (t >= 1) {
        setDropLanded(true);
        playReelLockStamp(targetGain >= 551);
        notifyLandedOnce(latestResult);
        return;
      }

      rafId = window.requestAnimationFrame(stepFrame);
    };

    rafId = window.requestAnimationFrame(stepFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      liveReelRef.current.velocity = 0;
    };
  }, [phase, latestResult, runningScore, liveReelRef, onLiveFootageChange, notifyLandedOnce]);

  // --- PLAY INPUT HANDLERS ---
  const handleInputChange = (value: string) => {
    if (!slateReady && value.length > 0) {
      setSlateReady(true);
    }
    setGuess(value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'playing' || finishedRef.current) return;
    if (!slateReady) setSlateReady(true);

    const outcome = evaluateGuess(guess, round, GLOBAL_DUBBED_TRAPS, extraPickCounts);
    attemptsRef.current += 1;

    if (outcome.valid) {
      finishedRef.current = true;
      // Neutral mechanical click — NEVER spoil the tier on submit!
      playAcceptClick();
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
    const trimmed = guess.trim();
    if (trimmed.length > 0) {
      setRejectedGuesses((prev) => {
        if (prev.some((g) => g.toLowerCase() === trimmed.toLowerCase())) return prev;
        return [...prev.slice(-3), trimmed];
      });
    }
    setFeedback({ message: outcome.reason, isTrap: outcome.isTrap });
    setShakeCount((c) => c + 1);

    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.focus({ preventScroll: true });
        inputRef.current.select();
      }
    });
  };

  const handleSkip = () => {
    if (phase !== 'playing' || finishedRef.current) return;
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

  // --- SKIP DROP OR ADVANCE TO NEXT REEL ---
  const handleSkipOrNext = useCallback(() => {
    if (!latestResult) return;
    // First tap/Enter while still mid-drop skips straight to the landed reveal;
    // Second tap/Enter (or tap once landed) advances to the next reel!
    if (!dropLanded) {
      skipDropRef.current = true;
      const finalTotal = runningScore;
      setLiveRoundFootage(latestResult.score);
      setLiveTotalFootage(finalTotal);
      setLiveVelocity(0);
      setDropLanded(true);
      liveReelRef.current = {
        footage: finalTotal,
        velocity: 0,
        accentColor: TIERS[latestResult.tier].color,
        jammed: false,
      };
      onLiveFootageChange(finalTotal, latestResult.tier);
      playReelLockStamp(latestResult.score >= 551);
      notifyLandedOnce(latestResult);
      return;
    }
    onAdvance();
  }, [dropLanded, latestResult, runningScore, liveReelRef, onLiveFootageChange, notifyLandedOnce, onAdvance]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleSkipOrNext();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [phase, handleSkipOrNext]);

  // Active visuals: strictly neutral warm ivory/brass during the drop; tier color ONLY after landing!
  const activeRoundNumber =
    phase === 'reveal' && latestResult ? latestResult.roundNumber : round.roundNumber;
  const finalTierMeta = latestResult ? TIERS[latestResult.tier] : null;
  const isAssamReveal = phase === 'reveal' && latestResult?.tier === 'assam';
  const isRareWin =
    phase === 'reveal' &&
    dropLanded &&
    (latestResult?.tier === 'cult' || latestResult?.tier === 'banisa');

  const revealedColor =
    phase === 'reveal' && dropLanded && finalTierMeta
      ? finalTierMeta.color
      : NEUTRAL_DROP_COLOR;

  // Compute consecutive Cult Fan / Banisa streak (never leaks current round before landing!)
  const streakPool =
    phase === 'reveal' && !dropLanded
      ? completedResults.slice(0, -1)
      : completedResults;
  let rareStreak = 0;
  for (let i = streakPool.length - 1; i >= 0; i--) {
    if (streakPool[i].tier === 'cult' || streakPool[i].tier === 'banisa') {
      rareStreak += 1;
    } else {
      break;
    }
  }

  // Fact-only post-drop crowd anchor (zero lecturing)
  const crowdContextLine = (() => {
    if (!latestResult || !dropLanded) return null;
    const obvious = latestResult.mostObviousPick;
    if (!latestResult.matchedAnswer) {
      return `Common pick: ${obvious}`;
    }
    const pickedObvious =
      latestResult.matchedAnswer.canonical.toLowerCase() === obvious.toLowerCase();
    return pickedObvious ? 'Most common pick' : `Common pick: ${obvious}`;
  })();

  // Dynamic diving posture for the Reel Puck + Title (hop -> dive -> tease wobble -> brake!)
  const diverY =
    phase !== 'reveal'
      ? 0
      : dropLanded
      ? 0
      : isAssamReveal
      ? dropMotionPhase === 'hop'
        ? -18
        : 12
      : dropMotionPhase === 'hop'
      ? -24
      : dropMotionPhase === 'tease'
      ? 18
      : Math.round(liveVelocity * 34);

  const diverTilt =
    phase !== 'reveal'
      ? 0
      : isAssamReveal
      ? dropLanded
        ? -2.2
        : 3.5
      : dropLanded
      ? 0
      : dropMotionPhase === 'hop'
      ? -3
      : dropMotionPhase === 'tease'
      ? -2.2
      : Math.sin(liveRoundFootage * 0.05) * (1.2 + liveVelocity * 2.4);

  return (
    <main
      data-keyboard-compact={isKeyboardCompact ? 'true' : 'false'}
      className={`relative z-10 mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-start sm:justify-center sm:px-16 sm:py-6 ${
        isKeyboardCompact ? 'px-4 pb-2 pt-1' : 'px-5 pb-4 pt-2 sm:px-7'
      }`}
    >
      {/* Subtle urgent crimson edge throb in final 5 seconds */}
      {phase === 'playing' && isUrgent && (
        <div
          aria-hidden="true"
          className="animate-edge-throb pointer-events-none fixed inset-0 z-0 shadow-[inset_0_0_90px_rgba(200,75,75,0.45)]"
        />
      )}

      <div className={`relative flex w-full flex-col ${isKeyboardCompact ? 'gap-2.5' : 'gap-4 sm:gap-6'}`}>
        {/* 1. CLEAN MINIMAL CINEMA HUD (Persistent across Question & Drop!) */}
        <div
          className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 border-b border-[#F3EFE6]/12 sm:gap-4 ${
            isKeyboardCompact ? 'pb-1.5' : 'pb-3'
          }`}
        >
          <div>
            <div className="font-mono-tabular text-[10px] tracking-[0.18em] text-[#A8A399]">
              REEL
            </div>
            <div className="font-mono-tabular text-sm font-semibold text-[#F3EFE6]">
              0{activeRoundNumber} <span className="text-[#96938B]">/ 0{totalRounds}</span>
            </div>
          </div>

          <div
            className="grid grid-cols-7 gap-1.5"
            aria-label={`Reel ${activeRoundNumber} of ${totalRounds}`}
          >
            {Array.from({ length: totalRounds }).map((_, idx) => {
              const completed = completedResults[idx];
              const isCurrent = idx === activeRoundNumber - 1;
              // Do NOT color the current pip with the tier color until the drop actually lands!
              const bgColor =
                phase === 'reveal' && isCurrent
                  ? dropLanded && finalTierMeta
                    ? finalTierMeta.color
                    : '#F3EFE6'
                  : completed
                  ? TIERS[completed.tier].color
                  : isCurrent
                  ? '#F3EFE6'
                  : 'rgba(243, 239, 230, 0.16)';
              return (
                <motion.div
                  key={idx}
                  animate={
                    (phase === 'playing' && isCurrent) ||
                    (phase === 'reveal' && isCurrent && dropLanded)
                      ? { scale: [1, 1.12, 1] }
                      : { scale: 1 }
                  }
                  transition={
                    phase === 'playing' && isCurrent
                      ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
                      : { duration: 0.25 }
                  }
                  className="h-2 rounded-[2px] transition-colors duration-200"
                  style={{
                    backgroundColor: bgColor,
                    boxShadow: isCurrent ? `0 0 12px ${bgColor}88` : 'none',
                  }}
                />
              );
            })}
          </div>

          <div className="text-right">
            <div className="font-mono-tabular text-[10px] tracking-[0.18em] text-[#A8A399]">
              FOOTAGE
            </div>
            <div
              className="font-mono-tabular text-sm font-semibold transition-colors duration-200"
              style={{ color: revealedColor }}
            >
              {liveTotalFootage.toLocaleString('en-IN')}{' '}
              <span className="text-[10px] text-[#A8A399]">ft</span>
            </div>
          </div>
        </div>

        {/* 2. OPEN 35MM PROJECTOR APERTURE (Zero heavy box cards — clean Krillion focus!) */}
        <div
          className={`relative flex flex-col ${
            isKeyboardCompact
              ? 'min-h-0 justify-start'
              : 'min-h-[300px] justify-center sm:min-h-[380px]'
          }`}
        >
          <AnimatePresence mode="wait">
            {phase === 'playing' ? (
              /* --- STATE A: CLEAN QUESTION FLOATING INSIDE THE BACKLIT 35MM FILM FRAME --- */
              <motion.section
                key={`question-${round.id}`}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -44 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex flex-col rounded-2xl bg-[#0D0D12]/68 backdrop-blur-[2px] sm:px-8 sm:py-8 ${
                  isKeyboardCompact ? 'px-3.5 py-3' : 'px-4 py-5'
                }`}
              >
                {/* Crisp subtle projector gate corner marks */}
                <span aria-hidden="true" className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t border-l border-[#E2A83B]/55" />
                <span aria-hidden="true" className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t border-r border-[#E2A83B]/55" />
                <span aria-hidden="true" className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b border-l border-[#E2A83B]/55" />
                <span aria-hidden="true" className="pointer-events-none absolute right-2 bottom-2 h-3 w-3 border-r border-b border-[#E2A83B]/55" />

                {/* Category + Optional Rare Streak + Tabular Countdown */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2 font-mono-tabular text-xs tracking-wider text-[#B6B0A4]">
                    <Clapperboard className="h-3.5 w-3.5 shrink-0 text-[#E2A83B]" />
                    <span className="truncate">{round.category.toUpperCase()}</span>
                    {rareStreak >= 2 && (
                      <>
                        <span aria-hidden="true" className="text-[#96938B]">·</span>
                        <span className="shrink-0 font-semibold text-[#E2A83B]">
                          {rareStreak}× STREAK
                        </span>
                      </>
                    )}
                  </div>
                  <motion.span
                    data-testid="round-timer-seconds"
                    animate={isUrgent ? { scale: [1, 1.1, 1] } : { scale: 1 }}
                    transition={isUrgent ? { duration: 0.7, repeat: Infinity } : { duration: 0.2 }}
                    className={`shrink-0 font-mono-tabular font-semibold tracking-tight transition-colors ${
                      isKeyboardCompact ? 'text-lg' : 'text-xl'
                    } ${
                      isUrgent
                        ? 'text-[#E06C6C]'
                        : slateReady
                        ? 'text-[#E2A83B]'
                        : 'text-[#F3EFE6]/70'
                    }`}
                  >
                    0:{displaySeconds.includes('.') ? displaySeconds : displaySeconds.padStart(2, '0')}
                  </motion.span>
                </div>

                {/* 60fps Timer Filament */}
                <div className={`h-[3px] w-full overflow-hidden rounded-full bg-[#F3EFE6]/12 sm:mt-3 ${isKeyboardCompact ? 'mt-1.5' : 'mt-2.5'}`}>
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

                {/* Hero Prompt Question */}
                <h1
                  data-testid="daily-prompt-heading"
                  className={`font-display leading-[1.13] text-[#F3EFE6] text-balance sm:mt-6 sm:text-[42px] ${
                    isKeyboardCompact ? 'mt-2.5 text-[23px]' : 'mt-4 text-[28px]'
                  }`}
                >
                  {round.prompt}
                </h1>

                {/* Input Form */}
                <form onSubmit={handleSubmit} className={isKeyboardCompact ? 'mt-3' : 'mt-5 sm:mt-6'} noValidate>
                  <div
                    key={shakeCount}
                    className={`flex items-stretch gap-2.5 ${shakeCount > 0 ? 'animate-shake' : ''}`}
                  >
                    <label htmlFor="chitram-guess-input" className="sr-only">
                      Your Telugu cinema answer
                    </label>
                    <input
                      id="chitram-guess-input"
                      ref={inputRef}
                      type="text"
                      value={guess}
                      onFocus={() => setInputFocused(true)}
                      onBlur={() => setInputFocused(false)}
                      onChange={(e) => handleInputChange(e.target.value)}
                      placeholder={round.placeholder}
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize="words"
                      spellCheck={false}
                      enterKeyHint="send"
                      className={`min-w-0 flex-1 rounded-xl border bg-[#0A0A0E]/92 px-3.5 text-base text-[#F3EFE6] placeholder:text-[#96938B]/60 transition-all focus-visible:outline-none sm:px-4 ${
                        isKeyboardCompact ? 'min-h-[46px]' : 'min-h-[54px]'
                      } ${
                        feedback
                          ? feedback.isTrap
                            ? 'border-[#E2A83B]/80 focus:shadow-[0_0_0_3px_rgba(226,168,59,0.2)]'
                            : 'border-[#C84B4B]/80 focus:shadow-[0_0_0_3px_rgba(200,75,75,0.2)]'
                          : isUrgent
                          ? 'border-[#C84B4B]/70 focus:border-[#C84B4B] focus:shadow-[0_0_0_3px_rgba(200,75,75,0.2)]'
                          : 'border-[#383846] focus:border-[#E2A83B] focus:shadow-[0_0_0_3px_rgba(226,168,59,0.18)]'
                      }`}
                    />
                    <motion.button
                      type="submit"
                      aria-label="Submit guess"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#E2A83B] px-4 text-sm font-semibold text-[#0E0E11] shadow-[0_6px_22px_rgba(226,168,59,0.26)] transition-colors duration-150 hover:bg-[#ebb54f] whitespace-nowrap sm:px-5 ${
                        isKeyboardCompact ? 'min-h-[46px]' : 'min-h-[54px]'
                      }`}
                    >
                      <span>Roll</span>
                      <CornerDownLeft className="h-4 w-4" />
                    </motion.button>
                  </div>

                  {/* Reserved Feedback + Missed History */}
                  <div className="mt-2.5 min-h-[26px] space-y-1" role="status" aria-live="polite">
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
                      ) : null}
                    </AnimatePresence>

                    {rejectedGuesses.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-tabular text-[11px] text-[#7E7B74]">
                        <span>Missed:</span>
                        {rejectedGuesses.map((item, idx) => (
                          <span key={`${item}-${idx}`} className="line-through">
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </form>

                {/* Quiet Give Up Control */}
                <div className={`${isKeyboardCompact ? 'mt-0.5' : 'mt-2'} flex justify-center`}>
                  <button
                    type="button"
                    onClick={handleSkip}
                    className={`inline-flex items-center gap-2 rounded-lg px-4 text-xs font-medium text-[#A8A399] transition-colors hover:bg-[#18181D]/80 hover:text-[#E06C6C] ${
                      isKeyboardCompact ? 'min-h-[34px] py-1' : 'min-h-[42px] py-2'
                    }`}
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    <span>Give up</span>
                  </button>
                </div>
              </motion.section>
            ) : (
              /* --- STATE B: OPEN KRILLION-STYLE DROP DOWN THE BACKLIT 35MM REEL --- */
              latestResult &&
              finalTierMeta && (
                <motion.section
                  key={`drop-${latestResult.roundNumber}`}
                  data-testid="reveal-card"
                  aria-label={`Reel ${latestResult.roundNumber} result: ${finalTierMeta.label}, ${latestResult.score} feet dropped.`}
                  initial={{ opacity: 0, y: -28 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -32 }}
                  transition={{ duration: 0.2 }}
                  className="relative flex flex-col items-center justify-center py-4 text-center"
                >
                  {/* Neutral Distance Splice Lines Flying Upward (250 FT, 500 FT, 750 FT — NO Tier Spoiler!) */}
                  <div
                    aria-hidden="true"
                    data-testid="tier-selection-track"
                    className="pointer-events-none absolute inset-x-0 -top-12 -bottom-12 overflow-hidden"
                  >
                    <AnimatePresence>
                      {distanceMarkers.map((dm) => (
                        <motion.div
                          key={dm.id}
                          initial={{ y: 260, opacity: 0 }}
                          animate={{ y: -180, opacity: [0, 0.9, 0.85, 0] }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.82, ease: 'easeOut' }}
                          className="absolute inset-x-0 flex items-center justify-center gap-3"
                        >
                          <span className="h-px flex-1 bg-[#E2A83B]/45" />
                          <span className="font-mono-tabular text-[11px] font-bold tracking-[0.22em] text-[#F3EFE6]/90">
                            +{dm.feet} FT
                          </span>
                          <span className="h-px flex-1 bg-[#E2A83B]/45" />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  {/* Quiet Prompt Kicker */}
                  <div className="mb-4 font-mono-tabular text-[11px] tracking-[0.18em] text-[#A8A399] uppercase">
                    {latestResult.shortLabel}
                  </div>

                  {/* THE HERO DIVING 35MM REEL + ANSWER TITLE (Open Over the Moving Backlit Strip — ZERO Card Box!) */}
                  <motion.div
                    animate={
                      isAssamReveal
                        ? {
                            y: diverY,
                            rotate: dropLanded ? -2 : [0, -4, 5, -3.5, 2, -2],
                            x: dropLanded ? 0 : [0, -9, 9, -6, 4, 0],
                            scale: 1,
                          }
                        : {
                            y: diverY,
                            rotate: diverTilt,
                            x:
                              dropMotionPhase === 'tease' && !dropLanded
                                ? [0, -3, 3, -2, 2, 0]
                                : !dropLanded && liveVelocity > 0.65
                                ? [0, -1.2, 1.2, 0]
                                : 0,
                            scale: dropLanded ? [1.07, 0.98, 1] : 1 + liveVelocity * 0.03,
                          }
                    }
                    transition={
                      isAssamReveal
                        ? { duration: 0.44, ease: 'easeOut' }
                        : {
                            y: { type: 'spring', stiffness: 200, damping: 18 },
                            rotate: { type: 'spring', stiffness: 220, damping: 16 },
                            x:
                              (dropMotionPhase === 'tease' || liveVelocity > 0.65) && !dropLanded
                                ? { duration: 0.16, repeat: Infinity }
                                : { duration: 0.15 },
                            scale: { duration: 0.3 },
                          }
                    }
                    className="relative flex flex-col items-center"
                  >
                    {/* Radial Spark Burst on Rare Cult / Banisa Stop */}
                    {isRareWin && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-12 flex items-center justify-center overflow-visible"
                      >
                        {SPARK_PARTICLES.map((sp, i) => (
                          <motion.span
                            key={i}
                            initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                            animate={{
                              x: sp.x,
                              y: sp.y,
                              scale: [0, 1.35, 0],
                              opacity: [1, 0.92, 0],
                            }}
                            transition={{ duration: 0.72, delay: sp.delay, ease: 'easeOut' }}
                            className="absolute rounded-[1px]"
                            style={{
                              width: sp.size,
                              height: sp.size,
                              backgroundColor: i % 2 === 0 ? finalTierMeta.color : '#F3EFE6',
                              boxShadow: `0 0 12px ${finalTierMeta.color}`,
                            }}
                          />
                        ))}
                      </div>
                    )}

                    {/* Spinning 35mm Diving Reel Puck */}
                    <DivingReelPuck
                      angle={puckAngle}
                      color={revealedColor}
                      velocity={liveVelocity}
                      landed={dropLanded}
                      isAssam={isAssamReveal}
                      tier={latestResult.tier}
                    />

                    {/* Single Answer Title (Appears ONCE — crisp drop-shadow directly over the backlit film strip!) */}
                    <h1
                      className="mt-5 font-display text-4xl leading-[1.05] text-balance drop-shadow-[0_4px_24px_rgba(0,0,0,0.95)] sm:text-5xl"
                      style={{
                        color: isAssamReveal && dropLanded ? '#E06C6C' : '#F3EFE6',
                      }}
                    >
                      {latestResult.matchedAnswer ? latestResult.matchedAnswer.canonical : 'Assam'}
                    </h1>

                    {/* Single Live Footage Odometer (+ft climbs in real time; color shifts ONLY on stop!) */}
                    <motion.div
                      animate={dropLanded ? { scale: [0.92, 1.14, 1] } : { scale: 1 }}
                      transition={{ duration: 0.3 }}
                      className="mt-2 flex items-baseline justify-center gap-1.5 font-mono-tabular drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]"
                    >
                      <span
                        className="text-5xl font-bold tracking-tight transition-colors duration-200 sm:text-6xl"
                        style={{ color: revealedColor }}
                      >
                        {isAssamReveal ? '0' : `+${liveRoundFootage}`}
                      </span>
                      <span className="text-base font-semibold text-[#B6B0A4]">ft</span>
                    </motion.div>
                  </motion.div>

                  {/* TIER VERDICT SLOT — Strictly Hidden Until The Reel Stops! (Zero Layout Jump!) */}
                  <div className="mt-5 flex min-h-[92px] flex-col items-center justify-center">
                    <AnimatePresence mode="wait">
                      {dropLanded ? (
                        <motion.div
                          key="tier-verdict-revealed"
                          initial={{ opacity: 0, y: 12, scale: 0.9 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ type: 'spring', stiffness: 320, damping: 20 }}
                          className="flex flex-col items-center gap-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            <span
                              data-testid="reveal-tier-label"
                              className="font-mono-tabular text-sm font-bold tracking-[0.22em] uppercase"
                              style={{ color: finalTierMeta.color }}
                            >
                              {finalTierMeta.label}
                            </span>
                            {rareStreak >= 2 && isRareWin && (
                              <>
                                <span aria-hidden="true" className="text-[#96938B]">·</span>
                                <span className="font-mono-tabular text-xs font-bold tracking-wider text-[#E2A83B]">
                                  {rareStreak}× STREAK
                                </span>
                              </>
                            )}
                          </div>

                          <p className="text-xs text-[#C6C0B4] sm:text-[13px]">
                            {latestResult.matchedAnswer
                              ? [
                                  latestResult.matchedAnswer.year
                                    ? String(latestResult.matchedAnswer.year)
                                    : null,
                                  latestResult.matchedAnswer.subtitle ?? null,
                                  finalTierMeta.tagline,
                                ]
                                  .filter(Boolean)
                                  .join(' · ')
                              : latestResult.status === 'skipped'
                              ? 'Gave up'
                              : 'Time up'}
                          </p>

                          {crowdContextLine && (
                            <p className="font-mono-tabular text-[11px] tracking-wide text-[#96938B]">
                              {crowdContextLine}
                            </p>
                          )}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="reel-rolling-status"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="font-mono-tabular text-xs tracking-[0.2em] text-[#B6B0A4] uppercase"
                        >
                          {isAssamReveal
                            ? 'Jammed'
                            : dropMotionPhase === 'tease'
                            ? 'Braking…'
                            : dropMotionPhase === 'surge'
                            ? 'Breakaway!'
                            : 'Rolling…'}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Action Row (Quiet Skip while rolling -> Primary Brass Next Reel once stopped!) */}
                  <div className="mt-4 flex min-h-[52px] w-full items-center justify-center">
                    {dropLanded ? (
                      <motion.button
                        type="button"
                        onClick={handleSkipOrNext}
                        data-testid="reveal-next-btn"
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-xl bg-[#E2A83B] px-8 py-3 text-sm font-semibold text-[#0E0E11] shadow-[0_10px_28px_rgba(226,168,59,0.3)] transition-colors duration-150 hover:bg-[#ebb54f] whitespace-nowrap"
                      >
                        <span>
                          {latestResult.roundNumber === totalRounds ? 'Final Cut' : 'Next Reel'}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </motion.button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSkipOrNext}
                        data-testid="reveal-next-btn"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 font-mono-tabular text-[11px] tracking-wider text-[#96938B] transition-colors hover:text-[#F3EFE6]"
                      >
                        <span>Skip</span>
                      </button>
                    )}
                  </div>
                </motion.section>
              )
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  );
}
