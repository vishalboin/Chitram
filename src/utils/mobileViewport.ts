export interface ViewportSnapshot {
  width: number;
  height: number;
  offsetTop: number;
  layoutHeight: number;
  isTouchDevice: boolean;
}

export interface MobileLayoutState {
  isMobileWidth: boolean;
  keyboardOpen: boolean;
  /** True when vertical space on mobile is compressed (keyboard open or short viewport <= 560px) */
  isKeyboardCompact: boolean;
  /** Pixel height of the visible viewport area to lock full-screen game layouts into */
  visibleHeight: number;
  /** Pixel vertical offset from the top of the layout viewport (iOS Safari keyboard scroll compensation) */
  visibleTop: number;
}

/**
 * Pure computation of mobile keyboard-aware layout state.
 * Works identically across iOS Safari (where visualViewport shrinks & shifts offsetTop),
 * Android Chrome (where layoutHeight or visualViewport shrinks), and simulated short viewports.
 */
export function computeMobileLayoutState(
  vp: ViewportSnapshot,
  inputFocused: boolean = false
): MobileLayoutState {
  const isMobileWidth = vp.width < 768;
  const heightShrink = Math.max(0, vp.layoutHeight - vp.height);
  const shrunkForKeyboard = isMobileWidth && heightShrink >= 110;
  const shortViewport = isMobileWidth && vp.height <= 560;
  const keyboardOpen = shrunkForKeyboard || (isMobileWidth && inputFocused && (shortViewport || vp.isTouchDevice));
  const isKeyboardCompact = isMobileWidth && (shrunkForKeyboard || shortViewport || (inputFocused && vp.isTouchDevice));

  return {
    isMobileWidth,
    keyboardOpen,
    isKeyboardCompact,
    visibleHeight: Math.max(260, Math.round(vp.height)),
    visibleTop: Math.max(0, Math.round(vp.offsetTop)),
  };
}

export interface ArenaSeatGeometry {
  centerX: number;
  centerY: number;
  radiusX: number;
  radiusY: number;
  safePadX: number;
  safePadYTop: number;
  safePadYBottom: number;
  propScale: number;
}

/**
 * Pure seat-ring geometry calculator for PartyArena.
 * Adapts padding and ellipse radii proportionally to stage bounds so seats,
 * velvet perches, and speech bubbles never clip into the prompt marquee or input dock.
 */
export function computeArenaSeatGeometry(width: number, height: number): ArenaSeatGeometry {
  const isCompact = width < 680;
  const isTightHeight = height < 420;

  const safePadX = isCompact ? Math.min(62, Math.max(46, width * 0.14)) : 120;
  const safePadYTop = isCompact ? (isTightHeight ? 58 : 74) : 98;
  const safePadYBottom = isCompact ? (isTightHeight ? 54 : 68) : 82;

  const usableH = Math.max(80, height - safePadYTop - safePadYBottom);
  const centerX = width / 2;
  const centerY = safePadYTop + usableH * 0.5;

  const maxRx = Math.max(40, width / 2 - safePadX);
  const maxRy = Math.max(36, usableH * 0.48);

  const radiusX = Math.min(maxRx, isCompact ? width * 0.36 : 420);
  const radiusY = Math.min(maxRy, isCompact ? Math.min(185, usableH * 0.47) : 210);
  const propScale = isCompact ? (isTightHeight ? 0.44 : 0.54) : 1.04;

  return {
    centerX,
    centerY,
    radiusX,
    radiusY,
    safePadX,
    safePadYTop,
    safePadYBottom,
    propScale,
  };
}
