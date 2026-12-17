import { useEffect, useState } from 'react';
import { playLeaderBeep, playReelAdvance } from '../utils/sound';

interface FilmLeaderCountdownProps {
  editionCode: string;
  onComplete: () => void;
}

const BEAT_MS = 560;

/**
 * Authentic 35mm SMPTE Universal Film Leader (3 · 2 · 1) reel cue
 * with rotating radar sweep, crosshair calibration, and subtle celluloid gate scratches.
 */
export function FilmLeaderCountdown({ editionCode, onComplete }: FilmLeaderCountdownProps) {
  const [count, setCount] = useState<3 | 2 | 1>(3);

  useEffect(() => {
    playLeaderBeep(3);

    const t2 = window.setTimeout(() => {
      setCount(2);
      playLeaderBeep(2);
    }, BEAT_MS);

    const t1 = window.setTimeout(() => {
      setCount(1);
      playLeaderBeep(1);
    }, BEAT_MS * 2);

    const done = window.setTimeout(() => {
      playReelAdvance();
      onComplete();
    }, BEAT_MS * 3);

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t1);
      window.clearTimeout(done);
    };
  }, [onComplete]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        playReelAdvance();
        onComplete();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onComplete]);

  return (
    <main
      data-testid="film-leader-countdown"
      onClick={() => {
        playReelAdvance();
        onComplete();
      }}
      className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 cursor-pointer flex-col items-center justify-center px-4 py-8 select-none"
    >
      {/* Classic 35mm Academy Gate Target */}
      <div className="relative flex h-64 w-64 items-center justify-center overflow-hidden rounded-2xl border border-[#32323D] bg-[#111116]/90 shadow-[0_24px_64px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(243,239,230,0.06)] sm:h-72 sm:w-72">
        {/* Subtle vertical celluloid film-scratch lines */}
        <span
          aria-hidden="true"
          className="animate-film-scratch pointer-events-none absolute top-0 bottom-0 left-[26%] w-px bg-[#F3EFE6]/10"
        />
        <span
          aria-hidden="true"
          className="animate-film-scratch pointer-events-none absolute top-0 bottom-0 right-[31%] w-px bg-[#E2A83B]/10"
          style={{ animationDelay: '180ms' }}
        />

        {/* Sweeping radar wipe wedge (restarts per beat via key={count}) */}
        <div
          key={`wipe-${count}`}
          aria-hidden="true"
          className="animate-leader-sweep pointer-events-none absolute inset-4 rounded-full"
        />

        {/* Crisp SMPTE target rings & crosshairs */}
        <svg
          viewBox="0 0 240 240"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          {/* Corner camera crop ticks */}
          <path d="M18 30 V18 H30 M210 18 H222 V30 M18 210 V222 H30 M210 222 H222 V210" stroke="#E2A83B" strokeOpacity="0.45" strokeWidth="1.25" fill="none" />

          {/* Crosshairs */}
          <line x1="120" y1="12" x2="120" y2="228" stroke="#E2A83B" strokeOpacity="0.24" strokeWidth="1" />
          <line x1="12" y1="120" x2="228" y2="120" stroke="#E2A83B" strokeOpacity="0.24" strokeWidth="1" />

          {/* Outer & Inner concentric rings */}
          <circle cx="120" cy="120" r="88" fill="none" stroke="#E2A83B" strokeOpacity="0.5" strokeWidth="1.5" />
          <circle cx="120" cy="120" r="64" fill="none" stroke="#F3EFE6" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 5" />

          {/* 12 clock calibration ticks */}
          {Array.from({ length: 12 }).map((_, i) => {
            const angle = (i * 30 * Math.PI) / 180;
            const x1 = 120 + Math.cos(angle) * 81;
            const y1 = 120 + Math.sin(angle) * 81;
            const x2 = 120 + Math.cos(angle) * 88;
            const y2 = 120 + Math.sin(angle) * 88;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#E2A83B"
                strokeOpacity={i % 3 === 0 ? 0.85 : 0.35}
                strokeWidth={i % 3 === 0 ? 1.5 : 1}
              />
            );
          })}
        </svg>

        {/* Rotating radial sweep hand per beat */}
        <div
          key={`hand-${count}`}
          aria-hidden="true"
          className="animate-leader-hand pointer-events-none absolute inset-0 flex items-start justify-center"
        >
          <div className="mt-8 h-[88px] w-[1.5px] bg-[#E2A83B]/85" />
        </div>

        {/* Center Numeral Pop */}
        <div
          key={`num-${count}`}
          className="animate-leader-numeral relative z-10 flex h-28 w-28 items-center justify-center rounded-full bg-[#0E0E11]/90 ring-1 ring-[#E2A83B]/25"
        >
          <span className="font-mono-tabular text-7xl font-bold tracking-tighter text-[#F3EFE6] sm:text-8xl">
            {count}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center gap-2.5 font-mono-tabular text-xs tracking-widest text-[#96938B]">
        <span>EDITION {editionCode}</span>
        <span aria-hidden="true">·</span>
        <span>REEL 01</span>
      </div>
    </main>
  );
}
