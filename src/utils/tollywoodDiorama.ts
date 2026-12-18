export type DioramaSceneId = 'mayabazar' | 'eega' | 'baahubali';

export const DIORAMA_SCENES: DioramaSceneId[] = ['mayabazar', 'eega', 'baahubali'];

/** First 3 questions stay pure 35mm reel; depth dioramas open up starting at Reel 4. */
export const EXPEDITION_DIORAMA_START_ROUND = 4;

export const MAYABAZAR_LOOP_SEC = 7.2;
export const EEGA_LOOP_SEC = 7.2;
export const BAAHUBALI_LOOP_SEC = 7.2;
export const SCENE_CYCLE_DURATION_SEC = 14.4;

export type MayabazarBeat = 'awakening' | 'orbit' | 'gulp' | 'settle';

export type FeastTreatKind = 'laddu' | 'jalebi' | 'sweetplate';

export interface FeastTreatState {
  kind: FeastTreatKind;
  /** 3D isometric voxel coordinates relative to diorama center */
  vx: number;
  vy: number;
  vz: number;
  /** Scale & opacity (fades out cleanly as it enters mouth, fades in back on platter) */
  scale: number;
  alpha: number;
  /** Grounded drop shadow intensity attenuated by elevation */
  shadowAlpha: number;
  spinRad: number;
}

export interface MayabazarSceneState {
  loopT: number;
  beat: MayabazarBeat;
  mouthOpen: number;
  happyEyes: boolean;
  leanForward: number;
  bellyPat: number;
  platterGlow: number;
  treats: FeastTreatState[];
}

export type EegaBeat = 'patrol' | 'nudge' | 'triumph' | 'settle';

export interface EegaSceneState {
  loopT: number;
  beat: EegaBeat;
  flyX: number;
  flyY: number;
  flyZ: number;
  flyYawRad: number;
  wingFlap: number;
  shadowAlpha: number;
  needleLiftZ: number;
  needleTiltRad: number;
  needleGlint: number;
  lampGlow: number;
  triumphSparkle: boolean;
}

export type BaahubaliBeat = 'approach' | 'hoist' | 'consecrate' | 'settle';

export interface BaahubaliSceneState {
  loopT: number;
  beat: BaahubaliBeat;
  squatFactor: number;
  armRaise: number;
  lingamX: number;
  lingamY: number;
  lingamZ: number;
  lingamTiltRad: number;
  waterfallFlow: number;
  mistAlpha: number;
  sacredGlow: number;
}

export interface ActiveDioramaSchedule {
  sceneId: DioramaSceneId;
  sceneLocalSec: number;
  transitionAlpha: number;
}

export interface DioramaPlacement {
  visible: boolean;
  originX: number;
  originY: number;
  scale: number;
  wingWidth: number;
  mode: 'wing' | 'bottom' | 'none';
}

export function isoToScreen(
  ix: number,
  iy: number,
  iz: number,
  unitPx: number
): { x: number; y: number } {
  return {
    x: (ix - iy) * unitPx,
    y: ((ix + iy) * 0.5 - iz) * unitPx,
  };
}

function hashSeedString(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Generates a shuffled order of the available diorama scenes for an expedition run
 * so each run reveals Mayabazar, Eega, and Baahubali in a fresh sequence after Q3.
 */
export function buildExpeditionDioramaOrder(seed: string | number): DioramaSceneId[] {
  const pool = [...DIORAMA_SCENES];
  let state = typeof seed === 'number' ? (seed >>> 0) || 1 : hashSeedString(seed) || 1;
  for (let i = pool.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool;
}

/**
 * Resolves which diorama scene (if any) should be shown for a given expedition round.
 * - Rounds 1..3: returns null (clean opening 35mm reel).
 * - Rounds 4..6: opens each of the 3 randomly ordered animations one per depth tier.
 * - Round 7+: continues smoothly into the deepest reel slot (or cycles in future).
 */
export function resolveExpeditionDioramaScene(
  roundNumber: number,
  order: readonly DioramaSceneId[],
  forcedScene?: DioramaSceneId | null
): DioramaSceneId | null {
  if (forcedScene && DIORAMA_SCENES.includes(forcedScene)) {
    return forcedScene;
  }
  if (!Number.isFinite(roundNumber) || roundNumber < EXPEDITION_DIORAMA_START_ROUND) {
    return null;
  }
  if (order.length === 0) return null;
  const depthIdx = Math.floor(roundNumber) - EXPEDITION_DIORAMA_START_ROUND;
  return order[depthIdx % order.length];
}

/**
 * Mirrors CinemaBackdrop.tsx strip width math so the miniature diorama
 * nests cleanly inside the open left theater wing on desktop, or gently in
 * the lower film backdrop on smaller viewports during expedition play.
 */
export function computeDioramaPlacement(
  viewportWidth: number,
  viewportHeight: number,
  options?: { allowBottomStage?: boolean; depthSlot?: number }
): DioramaPlacement {
  if (viewportHeight < 520) {
    return {
      visible: false,
      originX: 0,
      originY: 0,
      scale: 0,
      wingWidth: 0,
      mode: 'none',
    };
  }

  const stripW = Math.min(820, Math.max(660, viewportWidth * 0.56));
  const stripLeft = (viewportWidth - stripW) / 2;
  const wingWidth = stripLeft;

  if (viewportWidth >= 960 && wingWidth >= 168) {
    const scale = Math.min(1.12, Math.max(0.68, wingWidth / 280));
    const slot = options?.depthSlot ?? 0;
    // Gentle vertical variation per unlocked depth so each new reel feels spatially distinct
    const slotYOffsets = [0, -28, 18, -14];
    const yOffset = slotYOffsets[Math.abs(slot) % slotYOffsets.length];
    return {
      visible: true,
      originX: wingWidth * 0.5,
      originY: Math.min(viewportHeight - 135, Math.max(260, viewportHeight * 0.67 + yOffset)),
      scale,
      wingWidth,
      mode: 'wing',
    };
  }

  if (options?.allowBottomStage && viewportWidth >= 340 && viewportHeight >= 640) {
    const scale = Math.min(0.76, Math.max(0.54, viewportWidth / 540));
    return {
      visible: true,
      originX: viewportWidth * 0.5,
      originY: Math.min(viewportHeight - 108, Math.max(540, viewportHeight * 0.78)),
      scale,
      wingWidth,
      mode: 'bottom',
    };
  }

  return {
    visible: false,
    originX: 0,
    originY: 0,
    scale: 0,
    wingWidth,
    mode: 'none',
  };
}

export function resolveActiveDioramaScene(
  elapsedSec: number,
  forcedScene?: DioramaSceneId | null
): ActiveDioramaSchedule {
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  if (forcedScene && DIORAMA_SCENES.includes(forcedScene)) {
    return {
      sceneId: forcedScene,
      sceneLocalSec: safeSec,
      transitionAlpha: 1,
    };
  }

  const totalSpan = SCENE_CYCLE_DURATION_SEC * DIORAMA_SCENES.length;
  const cyclePos = safeSec % totalSpan;
  const sceneIdx = Math.floor(cyclePos / SCENE_CYCLE_DURATION_SEC) % DIORAMA_SCENES.length;
  const sceneLocalSec = cyclePos - sceneIdx * SCENE_CYCLE_DURATION_SEC;

  const fadeWindow = 0.65;
  let transitionAlpha = 1;
  if (sceneLocalSec < fadeWindow) {
    transitionAlpha = clamp01(sceneLocalSec / fadeWindow);
  } else if (sceneLocalSec > SCENE_CYCLE_DURATION_SEC - fadeWindow) {
    transitionAlpha = clamp01((SCENE_CYCLE_DURATION_SEC - sceneLocalSec) / fadeWindow);
  }

  return {
    sceneId: DIORAMA_SCENES[sceneIdx],
    sceneLocalSec,
    transitionAlpha: easeInOutSine(transitionAlpha),
  };
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutSine(t: number): number {
  const c = clamp01(t);
  return -(Math.cos(Math.PI * c) - 1) / 2;
}

function easeInCubic(t: number): number {
  const c = clamp01(t);
  return c * c * c;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const u = 1 - t;
  return u * u * p0 + 2 * u * t * p1 + t * t * p2;
}

const TREAT_ORDER: FeastTreatKind[] = ['laddu', 'jalebi', 'sweetplate'];

// Brass thali pedestal anchor (left foreground of isometric courtyard)
const PLATTER_POS = { x: -1.35, y: 1.05, z: 0.42 };
// Ghatotkacha's mouth voxel target (center-right seated upper torso)
const MOUTH_POS = { x: 0.25, y: -0.15, z: 1.42 };

export function evaluateMayabazarLoop(elapsedSec: number): MayabazarSceneState {
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const loopT = (safeSec % MAYABAZAR_LOOP_SEC) / MAYABAZAR_LOOP_SEC;

  const beat: MayabazarBeat =
    loopT < 0.32
      ? 'awakening'
      : loopT < 0.64
      ? 'orbit'
      : loopT < 0.86
      ? 'gulp'
      : 'settle';

  // Mouth opens gently as the first treat approaches and shuts cleanly after the third lands
  let mouthOpen = 0;
  if (loopT >= 0.22 && loopT < 0.38) {
    mouthOpen = easeInOutSine((loopT - 0.22) / 0.16);
  } else if (loopT >= 0.38 && loopT < 0.72) {
    mouthOpen = 0.85 + 0.15 * Math.sin((loopT - 0.38) * Math.PI * 10);
  } else if (loopT >= 0.72 && loopT < 0.82) {
    mouthOpen = 1 - easeInOutSine((loopT - 0.72) / 0.1);
  }

  const happyEyes = loopT >= 0.78 && loopT <= 0.96;
  const leanForward =
    loopT >= 0.18 && loopT < 0.78
      ? Math.sin(clamp01((loopT - 0.18) / 0.6) * Math.PI) * 0.14
      : 0;
  const bellyPat =
    loopT >= 0.76 && loopT < 0.97
      ? Math.sin(((loopT - 0.76) / 0.21) * Math.PI * 3)
      : 0;

  // Platter gently pulses as treats summon & replenish
  const platterGlow =
    loopT < 0.28
      ? 0.45 + 0.5 * Math.sin((loopT / 0.28) * Math.PI)
      : loopT > 0.84
      ? 0.35 + 0.45 * Math.sin(((loopT - 0.84) / 0.16) * Math.PI)
      : 0.32;

  const treats: FeastTreatState[] = TREAT_ORDER.map((kind, idx) => {
    // Staggered launch windows inside the 7.2s loop so treats arrive one-by-one smoothly
    const startT = 0.08 + idx * 0.14;
    const endT = 0.54 + idx * 0.12;
    const restX = PLATTER_POS.x + (idx - 1) * 0.22;
    const restY = PLATTER_POS.y + (idx === 1 ? -0.18 : 0.14);
    const restZ = PLATTER_POS.z;

    if (loopT < startT) {
      // Waiting serenely on the brass thali before floating
      const breathe = Math.sin((loopT / Math.max(0.01, startT)) * Math.PI) * 0.04;
      return {
        kind,
        vx: restX,
        vy: restY,
        vz: restZ + breathe,
        scale: 1,
        alpha: 0.95,
        shadowAlpha: 0.32,
        spinRad: 0,
      };
    }

    if (loopT <= endT) {
      const u = clamp01((loopT - startT) / (endT - startT));
      const eased = easeInOutSine(u);

      // Arc high through the courtyard air toward Ghatotkacha's mouth
      const ctrlX = -0.55 + idx * 0.14;
      const ctrlY = -0.55 + idx * 0.16;
      const ctrlZ = 2.45 + idx * 0.18;

      const vx = quadBezier(restX, ctrlX, MOUTH_POS.x, eased);
      const vy = quadBezier(restY, ctrlY, MOUTH_POS.y, eased);
      const vz = quadBezier(restZ, ctrlZ, MOUTH_POS.z, eased);

      // Shrink & dissolve smoothly in the last 16% as treat enters mouth
      const swallowFade = u > 0.84 ? 1 - easeInCubic((u - 0.84) / 0.16) : 1;
      const scale = 0.45 + 0.55 * swallowFade;
      const shadowAlpha = clamp01(0.32 - (vz - 0.4) * 0.095) * swallowFade;

      return {
        kind,
        vx,
        vy,
        vz,
        scale,
        alpha: 0.96 * swallowFade,
        shadowAlpha,
        spinRad: eased * Math.PI * (idx % 2 === 0 ? 1.4 : -1.2),
      };
    }

    // Regenerate gently onto the brass platter during the settle beat (0.86..1.0)
    if (loopT >= 0.86) {
      const respawnU = easeInOutSine((loopT - 0.86) / 0.14);
      return {
        kind,
        vx: restX,
        vy: restY,
        vz: restZ + (1 - respawnU) * 0.14,
        scale: 0.5 + 0.5 * respawnU,
        alpha: 0.95 * respawnU,
        shadowAlpha: 0.32 * respawnU,
        spinRad: 0,
      };
    }

    // Consumed inside mouth until platter refreshes cleanly at beat 4
    return {
      kind,
      vx: MOUTH_POS.x,
      vy: MOUTH_POS.y,
      vz: MOUTH_POS.z,
      scale: 0,
      alpha: 0,
      shadowAlpha: 0,
      spinRad: 0,
    };
  });

  return {
    loopT,
    beat,
    mouthOpen,
    happyEyes,
    leanForward,
    bellyPat,
    platterGlow,
    treats,
  };
}

/**
 * Eega Micro-Scene:
 * Miniature chibi housefly hero hovering over a glowing study desk,
 * swooping to tip/lift a tiny golden sewing needle beside a warm brass desk lamp,
 * celebrating atop the brass paperweight before drifting calmly back into hover.
 */
export function evaluateEegaLoop(elapsedSec: number): EegaSceneState {
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const loopT = (safeSec % EEGA_LOOP_SEC) / EEGA_LOOP_SEC;

  const beat: EegaBeat =
    loopT < 0.28
      ? 'patrol'
      : loopT < 0.56
      ? 'nudge'
      : loopT < 0.82
      ? 'triumph'
      : 'settle';

  // Anchor keyframes in desk isometric coordinates
  const patrolCenter = { x: -0.55, y: 0.35, z: 1.48 };
  const needleGrip = { x: 0.38, y: 0.42, z: 0.72 };
  const perchSpot = { x: 0.82, y: -0.42, z: 1.16 };

  let flyX = patrolCenter.x;
  let flyY = patrolCenter.y;
  let flyZ = patrolCenter.z;
  let flyYawRad = 0.2;

  if (loopT < 0.28) {
    const u = loopT / 0.28;
    const angle = u * Math.PI * 2;
    flyX = patrolCenter.x + Math.sin(angle) * 0.42;
    flyY = patrolCenter.y + Math.cos(angle) * 0.24;
    flyZ = patrolCenter.z + Math.sin(angle * 2) * 0.1;
    flyYawRad = Math.cos(angle) * 0.35;
  } else if (loopT < 0.56) {
    const u = easeInOutSine((loopT - 0.28) / 0.28);
    flyX = quadBezier(patrolCenter.x, 0.05, needleGrip.x, u);
    flyY = quadBezier(patrolCenter.y, -0.08, needleGrip.y, u);
    flyZ = quadBezier(patrolCenter.z, 1.56, needleGrip.z, u);
    flyYawRad = lerp(0.25, -0.22, u);
  } else if (loopT < 0.82) {
    const u = easeInOutSine((loopT - 0.56) / 0.26);
    flyX = quadBezier(needleGrip.x, 0.72, perchSpot.x, Math.min(1, u * 1.4));
    flyY = quadBezier(needleGrip.y, 0.05, perchSpot.y, Math.min(1, u * 1.4));
    flyZ = quadBezier(needleGrip.z, 1.62, perchSpot.z, Math.min(1, u * 1.4));
    if (u > 0.65) {
      flyZ += Math.sin(((u - 0.65) / 0.35) * Math.PI * 2) * 0.08;
    }
    flyYawRad = lerp(-0.22, 0.35, Math.min(1, u * 1.4));
  } else {
    const u = easeInOutSine((loopT - 0.82) / 0.18);
    flyX = quadBezier(perchSpot.x, 0.18, patrolCenter.x, u);
    flyY = quadBezier(perchSpot.y, -0.2, patrolCenter.y + 0.24, u);
    flyZ = quadBezier(perchSpot.z, 1.72, patrolCenter.z, u);
    flyYawRad = lerp(0.35, 0.2, u);
  }

  // Needle lifts & tilts upward smoothly as Eega nudges it, then settles softly
  let needleLiftZ = 0;
  let needleTiltRad = 0;
  if (loopT >= 0.44 && loopT < 0.62) {
    const u = easeInOutSine((loopT - 0.44) / 0.18);
    needleLiftZ = u * 0.38;
    needleTiltRad = u * -0.52;
  } else if (loopT >= 0.62 && loopT < 0.84) {
    const breathe = Math.sin(((loopT - 0.62) / 0.22) * Math.PI) * 0.04;
    needleLiftZ = 0.38 + breathe;
    needleTiltRad = -0.52;
  } else if (loopT >= 0.84) {
    const u = easeInOutSine((loopT - 0.84) / 0.16);
    needleLiftZ = (1 - u) * 0.38;
    needleTiltRad = (1 - u) * -0.52;
  }

  const wingFlap = Math.sin(safeSec * 38);
  const shadowAlpha = clamp01(0.38 - (flyZ - 0.65) * 0.14);
  const needleGlint =
    loopT >= 0.48 && loopT <= 0.82
      ? 0.65 + 0.35 * Math.abs(Math.sin((loopT - 0.48) * Math.PI * 4))
      : 0.2;
  const lampGlow = 0.72 + 0.18 * Math.sin(loopT * Math.PI * 2);
  const triumphSparkle = loopT >= 0.58 && loopT <= 0.78;

  return {
    loopT,
    beat,
    flyX,
    flyY,
    flyZ,
    flyYawRad,
    wingFlap,
    shadowAlpha,
    needleLiftZ,
    needleTiltRad,
    needleGlint,
    lampGlow,
    triumphSparkle,
  };
}

/**
 * Baahubali Micro-Scene:
 * Miniature chibi Shivudu at the misty waterfall base steadily hoisting the sacred
 * basalt Shiva Lingam onto his shoulder in a calm, heroic multi-beat cycle.
 */
export function evaluateBaahubaliLoop(elapsedSec: number): BaahubaliSceneState {
  const safeSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const loopT = (safeSec % BAAHUBALI_LOOP_SEC) / BAAHUBALI_LOOP_SEC;

  const beat: BaahubaliBeat =
    loopT < 0.22
      ? 'approach'
      : loopT < 0.58
      ? 'hoist'
      : loopT < 0.82
      ? 'consecrate'
      : 'settle';

  const restPos = { x: -0.58, y: 0.66, z: 0.24 };
  const shoulderPos = { x: 0.28, y: 0.2, z: 1.54 };

  let squatFactor = 0;
  let armRaise = 0;
  let lingamX = restPos.x;
  let lingamY = restPos.y;
  let lingamZ = restPos.z;
  let lingamTiltRad = 0;

  if (loopT < 0.22) {
    // Calm breath before gripping pedestal stone
    const u = easeInOutSine(loopT / 0.22);
    squatFactor = u * 0.45;
    armRaise = u * 0.35;
  } else if (loopT < 0.58) {
    const u = easeInOutSine((loopT - 0.22) / 0.36);
    // Squat down to grip, then drive up heroically
    squatFactor = u < 0.35 ? lerp(0.45, 0.85, u / 0.35) : lerp(0.85, 0, (u - 0.35) / 0.65);
    armRaise = lerp(0.35, 1, u);
    lingamX = quadBezier(restPos.x, -0.08, shoulderPos.x, u);
    lingamY = quadBezier(restPos.y, 0.35, shoulderPos.y, u);
    lingamZ = quadBezier(restPos.z, 1.38, shoulderPos.z, u);
    lingamTiltRad = Math.sin(u * Math.PI) * 0.14;
  } else if (loopT < 0.82) {
    // Held proudly atop shoulder while mist & sacred diya glow swell gently
    const holdBob = Math.sin(((loopT - 0.58) / 0.24) * Math.PI) * 0.04;
    squatFactor = 0;
    armRaise = 1;
    lingamX = shoulderPos.x;
    lingamY = shoulderPos.y;
    lingamZ = shoulderPos.z + holdBob;
    lingamTiltRad = 0;
  } else {
    // Smoothly lower Lingam back onto river stone pedestal
    const u = easeInOutSine((loopT - 0.82) / 0.18);
    squatFactor = Math.sin(u * Math.PI) * 0.4;
    armRaise = 1 - u;
    lingamX = lerp(shoulderPos.x, restPos.x, u);
    lingamY = lerp(shoulderPos.y, restPos.y, u);
    lingamZ = quadBezier(shoulderPos.z, 1.12, restPos.z, u);
    lingamTiltRad = Math.sin(u * Math.PI) * -0.1;
  }

  const waterfallFlow = (safeSec * 0.65) % 1;
  const mistAlpha =
    beat === 'consecrate' ? 0.55 + 0.2 * Math.sin(loopT * Math.PI * 6) : 0.35;
  const sacredGlow =
    beat === 'consecrate' ? 0.72 + 0.25 * Math.sin(((loopT - 0.58) / 0.24) * Math.PI) : 0.34;

  return {
    loopT,
    beat,
    squatFactor,
    armRaise,
    lingamX,
    lingamY,
    lingamZ,
    lingamTiltRad,
    waterfallFlow,
    mistAlpha,
    sacredGlow,
  };
}
