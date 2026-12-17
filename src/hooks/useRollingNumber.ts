import { useEffect, useRef, useState } from 'react';

/**
 * Smoothly interpolates a numeric readout for crisp tabular score odometer rolls.
 */
export function useRollingNumber(target: number, durationMs = 460, startFrom?: number): number {
  const [value, setValue] = useState<number>(startFrom ?? target);
  const currentRef = useRef<number>(startFrom ?? target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      currentRef.current = target;
      setValue(target);
      return;
    }

    const from = startFrom !== undefined ? startFrom : currentRef.current;
    if (from === target) {
      setValue(target);
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (target - from) * eased);
      currentRef.current = next;
      setValue(next);
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs, startFrom]);

  return value;
}
