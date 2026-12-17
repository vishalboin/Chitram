import { useEffect, useState } from 'react';
import {
  MobileLayoutState,
  ViewportSnapshot,
  computeMobileLayoutState,
} from '../utils/mobileViewport';

function readViewportSnapshot(): ViewportSnapshot {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      offsetTop: 0,
      layoutHeight: 900,
      isTouchDevice: false,
    };
  }
  const vv = window.visualViewport;
  const isTouchDevice =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const layoutHeight = window.innerHeight || document.documentElement.clientHeight || 900;
  const width = vv ? vv.width : window.innerWidth || 1440;
  const height = vv ? vv.height : layoutHeight;
  const offsetTop = vv ? vv.offsetTop : 0;

  return {
    width,
    height,
    offsetTop,
    layoutHeight,
    isTouchDevice,
  };
}

/**
 * Tracks window.visualViewport resize & scroll events so mobile games can pin
 * themselves to the exact visible region above the virtual keyboard.
 */
export function useVisualViewport(inputFocused: boolean = false): MobileLayoutState & {
  isTouchDevice: boolean;
} {
  const [snapshot, setSnapshot] = useState<ViewportSnapshot>(() => readViewportSnapshot());

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId = 0;

    const sync = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        setSnapshot(readViewportSnapshot());
      });
    };

    sync();
    window.addEventListener('resize', sync);
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', sync);
      vv.addEventListener('scroll', sync);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', sync);
      if (vv) {
        vv.removeEventListener('resize', sync);
        vv.removeEventListener('scroll', sync);
      }
    };
  }, []);

  const layout = computeMobileLayoutState(snapshot, inputFocused);
  return {
    ...layout,
    isTouchDevice: snapshot.isTouchDevice,
  };
}
