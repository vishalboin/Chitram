import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

export type BuddyMood =
  | 'idle'
  | 'typing'
  | 'wrong'
  | 'trap'
  | 'plunging'
  | 'locked'
  | 'rare'
  | 'assam';

interface ReelBuddyProps {
  mood: BuddyMood;
  whisper?: string | null;
  color?: string;
  className?: string;
}

const MOOD_DEFAULT_WHISPERS: Record<BuddyMood, string | null> = {
  idle: null,
  typing: null,
  wrong: 'cut!',
  trap: 'trap cut!',
  plunging: 'dropping…',
  locked: 'locked!',
  rare: 'banisa!',
  assam: 'assam…',
};

/**
 * Babu Reel — CHITRAM's charming animated 35mm film-projector companion.
 * Floats beside the active slate card, blinking, bobbing, and reacting emotionally
 * to typing, dubbed traps, misses, deep plunges, and Banisa breakthroughs.
 */
export function ReelBuddy({
  mood,
  whisper,
  color = '#E2A83B',
  className = '',
}: ReelBuddyProps) {
  const [blinking, setBlinking] = useState(false);
  const [boopCount, setBoopCount] = useState(0);

  // Natural idle blink rhythm
  useEffect(() => {
    let timeoutId = 0;
    const scheduleBlink = () => {
      const wait = 2600 + ((Math.random() * 2400) | 0);
      timeoutId = window.setTimeout(() => {
        setBlinking(true);
        window.setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 140);
      }, wait);
    };
    scheduleBlink();
    return () => window.clearTimeout(timeoutId);
  }, []);

  const activeWhisper =
    boopCount > 0 && mood === 'idle'
      ? boopCount % 2 === 1
        ? 'roll camera!'
        : 'action!'
      : whisper ?? MOOD_DEFAULT_WHISPERS[mood];

  const isHappy = mood === 'rare' || mood === 'locked';
  const isSad = mood === 'assam';
  const isRecoiling = mood === 'wrong' || mood === 'trap';
  const isDiving = mood === 'plunging';

  const bodyAnimate = isRecoiling
    ? { x: [0, -8, 7, -5, 3, 0], rotate: [0, -10, 8, -4, 0], y: 0 }
    : mood === 'rare'
    ? { y: [0, -12, 0, -7, 0], rotate: [0, -6, 6, -3, 0], scale: [1, 1.08, 1] }
    : isDiving
    ? { y: [0, 8, 5], rotate: [0, 12, 8] }
    : isSad
    ? { y: [0, 4, 2], rotate: -14, opacity: 0.78 }
    : mood === 'typing'
    ? { y: [-2, 2, -2], rotate: 4 }
    : { y: [0, -6, 0], rotate: [-1.5, 1.5, -1.5] };

  const bodyTransition =
    isRecoiling || mood === 'rare'
      ? { duration: 0.65, ease: 'easeOut' as const }
      : isDiving
      ? { duration: 0.55, ease: 'easeOut' as const }
      : isSad
      ? { duration: 0.6, ease: 'easeOut' as const }
      : {
          duration: mood === 'typing' ? 0.9 : 3.2,
          repeat: Infinity,
          ease: 'easeInOut' as const,
        };

  return (
    <div
      className={`pointer-events-auto relative flex flex-col items-center select-none ${className}`}
      title="Babu Reel"
    >
      {/* Floating micro speech bubble on state change or boop */}
      <AnimatePresence mode="wait">
        {activeWhisper && (
          <motion.div
            key={activeWhisper + boopCount}
            initial={{ opacity: 0, y: 6, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="mb-1.5 whitespace-nowrap rounded-lg border border-[#32323D] bg-[#14141A]/95 px-2 py-0.5 font-mono-tabular text-[10px] font-medium tracking-wide shadow-md"
            style={{ color: mood === 'wrong' || mood === 'assam' ? '#E06C6C' : color }}
          >
            {activeWhisper}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        aria-label="Film reel companion"
        onClick={() => setBoopCount((c) => c + 1)}
        animate={bodyAnimate}
        transition={bodyTransition}
        whileTap={{ scale: 0.9 }}
        className="group relative cursor-pointer rounded-full p-1 focus-visible:outline-none"
      >
        {/* Soft aura behind Babu Reel */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full blur-md transition-colors duration-300"
          style={{
            backgroundColor: mood === 'wrong' || isSad ? '#C84B4B33' : `${color}30`,
          }}
        />

        <svg
          width="54"
          height="54"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative overflow-visible drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
        >
          {/* Twin Top Film Reel Ears */}
          <g className="origin-[21px_16px] animate-[spin_9s_linear_infinite]">
            <circle cx="21" cy="16" r="9.5" fill="#18181D" stroke={color} strokeWidth="1.6" />
            <circle cx="21" cy="12" r="1.6" fill="#0E0E11" stroke="#96938B" strokeWidth="0.8" />
            <circle cx="21" cy="20" r="1.6" fill="#0E0E11" stroke="#96938B" strokeWidth="0.8" />
            <circle cx="21" cy="16" r="2.2" fill={color} />
          </g>
          <g className="origin-[43px_15px] animate-[spin_9s_linear_infinite]">
            <circle cx="43" cy="15" r="8.5" fill="#18181D" stroke={color} strokeWidth="1.6" />
            <circle cx="43" cy="11.5" r="1.5" fill="#0E0E11" stroke="#96938B" strokeWidth="0.8" />
            <circle cx="43" cy="18.5" r="1.5" fill="#0E0E11" stroke="#96938B" strokeWidth="0.8" />
            <circle cx="43" cy="15" r="2" fill={color} />
          </g>

          {/* Rounded Vintage Camera Chassis Body */}
          <rect
            x="13"
            y="21"
            width="38"
            height="30"
            rx="9"
            fill="#1A1A22"
            stroke={mood === 'wrong' || isSad ? '#C84B4B' : color}
            strokeWidth="1.75"
          />

          {/* Tiny Projection Lens Nose on right */}
          <path
            d="M51 31 L58 28 L58 42 L51 39 Z"
            fill="#23232E"
            stroke={color}
            strokeWidth="1.3"
          />

          {/* Expressive Eyes inside Aperture Visor */}
          <rect x="18" y="27" width="28" height="14" rx="6" fill="#0E0E12" stroke="#2D2D38" strokeWidth="1" />

          {isSad ? (
            <>
              <path d="M23 33 L28 36 M28 33 L23 36" stroke="#C84B4B" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M36 33 L41 36 M41 33 L36 36" stroke="#C84B4B" strokeWidth="1.8" strokeLinecap="round" />
            </>
          ) : blinking ? (
            <>
              <line x1="23" y1="34" x2="29" y2="34" stroke={color} strokeWidth="2" strokeLinecap="round" />
              <line x1="35" y1="34" x2="41" y2="34" stroke={color} strokeWidth="2" strokeLinecap="round" />
            </>
          ) : isHappy ? (
            <>
              <path d="M22.5 35.5 Q26 30.5 29.5 35.5" stroke={color} strokeWidth="2.1" strokeLinecap="round" fill="none" />
              <path d="M34.5 35.5 Q38 30.5 41.5 35.5" stroke={color} strokeWidth="2.1" strokeLinecap="round" fill="none" />
            </>
          ) : (
            <>
              <circle cx="26" cy="34" r="2.6" fill={isRecoiling ? '#E06C6C' : '#F3EFE6'} />
              <circle cx="38" cy="34" r="2.6" fill={isRecoiling ? '#E06C6C' : '#F3EFE6'} />
              <circle cx="27" cy="33" r="0.9" fill={color} />
              <circle cx="39" cy="33" r="0.9" fill={color} />
            </>
          )}

          {/* Little smile / o-mouth */}
          {isHappy ? (
            <path d="M27 44.5 Q32 48.5 37 44.5" stroke={color} strokeWidth="1.7" strokeLinecap="round" fill="none" />
          ) : isRecoiling || isSad ? (
            <circle cx="32" cy="45.5" r="2" fill="none" stroke="#E06C6C" strokeWidth="1.5" />
          ) : (
            <line x1="29" y1="45" x2="35" y2="45" stroke="#96938B" strokeWidth="1.6" strokeLinecap="round" />
          )}

          {/* Tiny Tripod Feet */}
          <path d="M25 51 L21 57 M39 51 L43 57" stroke="#454554" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </motion.button>
    </div>
  );
}
