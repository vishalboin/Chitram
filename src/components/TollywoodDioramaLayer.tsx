import { useEffect, useRef } from 'react';
import { GamePhase } from '../types/game';
import {
  BaahubaliSceneState,
  computeDioramaPlacement,
  DioramaSceneId,
  DIORAMA_SCENES,
  EegaSceneState,
  evaluateBaahubaliLoop,
  evaluateEegaLoop,
  evaluateMayabazarLoop,
  FeastTreatState,
  isoToScreen,
  MayabazarSceneState,
  resolveActiveDioramaScene,
  resolveExpeditionDioramaScene,
} from '../utils/tollywoodDiorama';

interface TollywoodDioramaLayerProps {
  phase: GamePhase;
  archivalCut: boolean;
  roundNumber: number;
  dioramaOrder: DioramaSceneId[];
}

interface DioramaParticle {
  active: boolean;
  kind: 'mote' | 'sparkle' | 'mist';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 28;
const BOX_W = 300;
const BOX_H = 290;

function readForcedSceneFromUrl(): DioramaSceneId | null {
  if (typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('diorama');
  if (raw && (DIORAMA_SCENES as string[]).includes(raw)) {
    return raw as DioramaSceneId;
  }
  return null;
}

function makeGlowSprite(innerColor: string, midColor: string, outerColor: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const gctx = c.getContext('2d');
  if (gctx) {
    const grad = gctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(0.45, midColor);
    grad.addColorStop(1, outerColor);
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 64, 64);
  }
  return c;
}

/**
 * Draws a crisp chunky 3D isometric voxel box with distinct Top, Left, and Right shaded faces.
 */
function drawIsoBox(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  unit: number,
  cx: number,
  cy: number,
  cz: number,
  w: number,
  d: number,
  h: number,
  topColor: string,
  leftColor: string,
  rightColor: string,
  edgeColor = 'rgba(12, 10, 14, 0.45)'
) {
  const hw = w * 0.5;
  const hd = d * 0.5;

  const p0 = isoToScreen(cx - hw, cy - hd, cz + h, unit);
  const p1 = isoToScreen(cx + hw, cy - hd, cz + h, unit);
  const p2 = isoToScreen(cx + hw, cy + hd, cz + h, unit);
  const p3 = isoToScreen(cx - hw, cy + hd, cz + h, unit);

  const b1 = isoToScreen(cx + hw, cy - hd, cz, unit);
  const b2 = isoToScreen(cx + hw, cy + hd, cz, unit);
  const b3 = isoToScreen(cx - hw, cy + hd, cz, unit);

  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(ox + p0.x, oy + p0.y);
  ctx.lineTo(ox + p1.x, oy + p1.y);
  ctx.lineTo(ox + p2.x, oy + p2.y);
  ctx.lineTo(ox + p3.x, oy + p3.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 0.85;
  ctx.stroke();

  ctx.fillStyle = leftColor;
  ctx.beginPath();
  ctx.moveTo(ox + p3.x, oy + p3.y);
  ctx.lineTo(ox + p2.x, oy + p2.y);
  ctx.lineTo(ox + b2.x, oy + b2.y);
  ctx.lineTo(ox + b3.x, oy + b3.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = rightColor;
  ctx.beginPath();
  ctx.moveTo(ox + p2.x, oy + p2.y);
  ctx.lineTo(ox + p1.x, oy + p1.y);
  ctx.lineTo(ox + b1.x, oy + b1.y);
  ctx.lineTo(ox + b2.x, oy + b2.y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawGroundedPlinthBase(
  sCtx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  unit: number,
  scale: number,
  glowInner: string,
  glowMid: string,
  plinthColors: {
    botTop: string;
    botLeft: string;
    botRight: string;
    topTop: string;
    topLeft: string;
    topRight: string;
    trim: string;
  }
) {
  const shadowPos = isoToScreen(0, 0, -0.32, unit);
  const floorGlow = sCtx.createRadialGradient(
    ox + shadowPos.x,
    oy + shadowPos.y,
    14 * scale,
    ox + shadowPos.x,
    oy + shadowPos.y,
    126 * scale
  );
  floorGlow.addColorStop(0, glowInner);
  floorGlow.addColorStop(0.58, glowMid);
  floorGlow.addColorStop(1, 'rgba(14, 14, 17, 0)');
  sCtx.fillStyle = floorGlow;
  sCtx.beginPath();
  sCtx.ellipse(ox + shadowPos.x, oy + shadowPos.y, 126 * scale, 70 * scale, 0, 0, Math.PI * 2);
  sCtx.fill();

  // Contact occlusion beneath stepped plinth
  sCtx.fillStyle = 'rgba(4, 4, 7, 0.66)';
  sCtx.beginPath();
  sCtx.ellipse(ox + shadowPos.x, oy + shadowPos.y + 8 * scale, 90 * scale, 46 * scale, 0, 0, Math.PI * 2);
  sCtx.fill();

  drawIsoBox(
    sCtx,
    ox,
    oy,
    unit,
    0,
    0,
    -0.36,
    4.0,
    3.6,
    0.22,
    plinthColors.botTop,
    plinthColors.botLeft,
    plinthColors.botRight
  );
  drawIsoBox(
    sCtx,
    ox,
    oy,
    unit,
    0,
    0,
    -0.14,
    3.65,
    3.25,
    0.24,
    plinthColors.topTop,
    plinthColors.topLeft,
    plinthColors.topRight,
    plinthColors.trim
  );
}

export function TollywoodDioramaLayer({
  phase,
  archivalCut,
  roundNumber,
  dioramaOrder,
}: TollywoodDioramaLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ phase, archivalCut, roundNumber, dioramaOrder });
  const syncPlacementRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { phase, archivalCut, roundNumber, dioramaOrder };
    syncPlacementRef.current?.();
  }, [phase, archivalCut, roundNumber, dioramaOrder]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const forcedScene = readForcedSceneFromUrl();

    const particles: DioramaParticle[] = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      kind: 'mote',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 1.5,
      life: 0,
      maxLife: 1,
      color: '#D6A03C',
    }));

    const spawnParticle = (init: Partial<DioramaParticle> & { kind: DioramaParticle['kind'] }) => {
      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.active) {
          p.active = true;
          p.kind = init.kind;
          p.x = init.x ?? 0;
          p.y = init.y ?? 0;
          p.vx = init.vx ?? 0;
          p.vy = init.vy ?? -10;
          p.size = init.size ?? 1.5;
          p.life = 0;
          p.maxLife = init.maxLife ?? 1.4;
          p.color = init.color ?? '#D6A03C';
          return;
        }
      }
    };

    const warmGlowSprite = makeGlowSprite(
      'rgba(246, 196, 98, 0.92)',
      'rgba(222, 134, 42, 0.34)',
      'rgba(222, 122, 34, 0)'
    );
    const mistGlowSprite = makeGlowSprite(
      'rgba(148, 206, 226, 0.72)',
      'rgba(78, 148, 182, 0.24)',
      'rgba(58, 120, 152, 0)'
    );

    const stageCaches: Record<DioramaSceneId, HTMLCanvasElement> = {
      mayabazar: document.createElement('canvas'),
      eega: document.createElement('canvas'),
      baahubali: document.createElement('canvas'),
    };
    let cachedScale = 0;
    let cachedDpr = 1;

    const localOriginX = BOX_W * 0.5;
    const localOriginY = BOX_H * 0.62;

    const rebuildAllStaticStages = (scale: number, dpr: number) => {
      cachedScale = scale;
      cachedDpr = dpr;
      const ox = localOriginX;
      const oy = localOriginY;
      const unit = 25 * scale;

      const prep = (id: DioramaSceneId): CanvasRenderingContext2D | null => {
        const c = stageCaches[id];
        c.width = Math.max(1, Math.round(BOX_W * dpr));
        c.height = Math.max(1, Math.round(BOX_H * dpr));
        const sCtx = c.getContext('2d');
        if (!sCtx) return null;
        sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        sCtx.clearRect(0, 0, BOX_W, BOX_H);
        return sCtx;
      };

      // 1. MAYABAZAR STATIC STAGE
      const mCtx = prep('mayabazar');
      if (mCtx) {
        drawGroundedPlinthBase(
          mCtx,
          ox,
          oy,
          unit,
          scale,
          'rgba(204, 144, 52, 0.16)',
          'rgba(92, 42, 34, 0.08)',
          {
            botTop: '#211E25',
            botLeft: '#17151B',
            botRight: '#110F14',
            topTop: '#302B34',
            topLeft: '#231F27',
            topRight: '#19161D',
            trim: 'rgba(226, 168, 59, 0.16)',
          }
        );

        const tileCorners = [
          isoToScreen(-1.55, -1.35, 0.1, unit),
          isoToScreen(1.55, -1.35, 0.1, unit),
          isoToScreen(1.55, 1.35, 0.1, unit),
          isoToScreen(-1.55, 1.35, 0.1, unit),
        ];
        mCtx.strokeStyle = 'rgba(214, 160, 60, 0.14)';
        mCtx.lineWidth = 1;
        mCtx.beginPath();
        mCtx.moveTo(ox + tileCorners[0].x, oy + tileCorners[0].y);
        tileCorners.slice(1).forEach((pt) => mCtx.lineTo(ox + pt.x, oy + pt.y));
        mCtx.closePath();
        mCtx.stroke();

        // Carved temple corner pillar (-1.45, -1.28)
        drawIsoBox(mCtx, ox, oy, unit, -1.45, -1.28, 0.1, 0.56, 0.56, 0.22, '#423A46', '#312B35', '#241F28');
        drawIsoBox(mCtx, ox, oy, unit, -1.45, -1.28, 0.32, 0.38, 0.38, 1.25, '#3A323E', '#2B2530', '#1F1A23');
        drawIsoBox(mCtx, ox, oy, unit, -1.45, -1.28, 1.57, 0.58, 0.58, 0.2, '#51454E', '#3B323B', '#2A232B', 'rgba(214, 160, 60, 0.22)');
        drawIsoBox(mCtx, ox, oy, unit, -1.45, -1.28, 1.77, 0.26, 0.26, 0.2, '#C79238', '#996D24', '#704E18');

        // Crimson velvet gaddi + bolster
        drawIsoBox(mCtx, ox, oy, unit, 0.32, -0.12, 0.1, 1.65, 1.48, 0.16, '#7E2B37', '#5D1D27', '#42131B', 'rgba(226, 168, 59, 0.28)');
        drawIsoBox(mCtx, ox, oy, unit, 0.28, -0.78, 0.26, 1.28, 0.32, 0.28, '#963442', '#6F222E', '#4F1620', 'rgba(226, 168, 59, 0.25)');

        // Pedestal feast table + brass thali
        drawIsoBox(mCtx, ox, oy, unit, -1.35, 1.05, 0.1, 0.45, 0.45, 0.2, '#422D25', '#30201A', '#221511');
        drawIsoBox(mCtx, ox, oy, unit, -1.35, 1.05, 0.3, 0.96, 0.88, 0.1, '#583A2C', '#40291F', '#2E1D15');
        drawIsoBox(mCtx, ox, oy, unit, -1.35, 1.05, 0.4, 0.78, 0.72, 0.05, '#C4923B', '#966D25', '#6E4E18');

        // Diya stands
        drawIsoBox(mCtx, ox, oy, unit, -1.38, -0.22, 0.1, 0.26, 0.26, 0.16, '#B88735', '#8C6321', '#654615');
        drawIsoBox(mCtx, ox, oy, unit, 1.28, 1.18, 0.1, 0.26, 0.26, 0.16, '#B88735', '#8C6321', '#654615');
      }

      // 2. EEGA STATIC STAGE (Warm Teak Workbench + Brass Lamp + Sketchbook + Paperweight)
      const eCtx = prep('eega');
      if (eCtx) {
        drawGroundedPlinthBase(
          eCtx,
          ox,
          oy,
          unit,
          scale,
          'rgba(218, 164, 68, 0.15)',
          'rgba(58, 108, 118, 0.08)',
          {
            botTop: '#241B18',
            botLeft: '#1A1311',
            botRight: '#120D0C',
            topTop: '#3C2A21',
            topLeft: '#2C1E17',
            topRight: '#1F1510',
            trim: 'rgba(214, 160, 60, 0.18)',
          }
        );

        // Open cream artist sketchbook pad (center-left desk surface)
        drawIsoBox(eCtx, ox, oy, unit, -0.45, 0.35, 0.1, 1.75, 1.35, 0.08, '#9A8C76', '#726755', '#52493D');
        drawIsoBox(eCtx, ox, oy, unit, -0.45, 0.35, 0.18, 1.56, 1.18, 0.05, '#D4CBB8', '#ACA392', '#827B6E', 'rgba(110, 96, 76, 0.3)');
        // Center spine crease
        const spA = isoToScreen(-0.45, -0.22, 0.24, unit);
        const spB = isoToScreen(-0.45, 0.92, 0.24, unit);
        eCtx.strokeStyle = 'rgba(84, 72, 58, 0.45)';
        eCtx.lineWidth = 1.1;
        eCtx.beginPath();
        eCtx.moveTo(ox + spA.x, oy + spA.y);
        eCtx.lineTo(ox + spB.x, oy + spB.y);
        eCtx.stroke();

        // Vintage Brass Desk Lamp at back-left (-1.28, -1.12)
        drawIsoBox(eCtx, ox, oy, unit, -1.28, -1.12, 0.1, 0.62, 0.62, 0.12, '#B68534', '#8B6221', '#644515');
        drawIsoBox(eCtx, ox, oy, unit, -1.32, -1.18, 0.22, 0.16, 0.16, 1.35, '#9E732C', '#76541D', '#543A12');
        drawIsoBox(eCtx, ox, oy, unit, -1.1, -1.04, 1.48, 0.56, 0.16, 0.14, '#B68534', '#8B6221', '#644515');
        // Muted emerald-glass cinema lamp shade
        drawIsoBox(eCtx, ox, oy, unit, -0.82, -0.88, 1.24, 0.66, 0.54, 0.34, '#367568', '#26584E', '#1B4039', 'rgba(226, 168, 59, 0.32)');
        // Warm bulb glow inside shade
        drawIsoBox(eCtx, ox, oy, unit, -0.82, -0.88, 1.16, 0.26, 0.26, 0.08, '#F6CA6E', '#D9A03C', '#AD7B24');

        // Brass Inkwell / Paperweight Pedestal on right (0.82, -0.42)
        drawIsoBox(eCtx, ox, oy, unit, 0.82, -0.42, 0.1, 0.72, 0.72, 0.24, '#B48436', '#896122', '#624416');
        drawIsoBox(eCtx, ox, oy, unit, 0.82, -0.42, 0.34, 0.52, 0.52, 0.34, '#C89742', '#9C722B', '#72511B');
        drawIsoBox(eCtx, ox, oy, unit, 0.82, -0.42, 0.68, 0.34, 0.34, 0.14, '#DFB054', '#B18535', '#825F22');

        // Wooden pencil resting diagonally across desk front edge
        drawIsoBox(eCtx, ox, oy, unit, 0.95, 0.96, 0.1, 0.95, 0.14, 0.12, '#CE8C36', '#9E6822', '#754C16');
      }

      // 3. BAAHUBALI STATIC STAGE (Misty Basalt Cliff + River Pool + Stone Pedestal)
      const bCtx = prep('baahubali');
      if (bCtx) {
        drawGroundedPlinthBase(
          bCtx,
          ox,
          oy,
          unit,
          scale,
          'rgba(86, 152, 184, 0.15)',
          'rgba(206, 146, 56, 0.08)',
          {
            botTop: '#1B1D22',
            botLeft: '#13151A',
            botRight: '#0E1014',
            topTop: '#292D34',
            topLeft: '#1E2228',
            topRight: '#15181D',
            trim: 'rgba(116, 178, 206, 0.16)',
          }
        );

        // Shallow river pool basin on foreground-right
        drawIsoBox(bCtx, ox, oy, unit, -0.35, 0.55, 0.1, 2.35, 1.55, 0.05, '#244A5C', '#1A3746', '#122733', 'rgba(130, 194, 222, 0.2)');

        // Stepped mossy basalt cliff wall along back-left (-1.25, -1.15)
        drawIsoBox(bCtx, ox, oy, unit, -1.25, -1.05, 0.1, 1.25, 1.15, 0.85, '#353A42', '#262A31', '#1B1F25');
        drawIsoBox(bCtx, ox, oy, unit, -1.3, -1.15, 0.95, 1.05, 0.92, 0.95, '#3F454E', '#2D323A', '#20242B');
        // Moss patches atop cliff ledges
        drawIsoBox(bCtx, ox, oy, unit, -1.45, -1.2, 1.9, 0.72, 0.64, 0.1, '#486349', '#354B36', '#263827');
        drawIsoBox(bCtx, ox, oy, unit, 0.15, -1.22, 0.1, 1.32, 0.68, 0.62, '#343840', '#252930', '#1A1E24');
        drawIsoBox(bCtx, ox, oy, unit, 0.2, -1.24, 0.72, 1.1, 0.5, 0.1, '#466147', '#334834', '#243525');

        // Sacred carved stone Lingam altar slab (-0.58, 0.66)
        drawIsoBox(bCtx, ox, oy, unit, -0.58, 0.66, 0.1, 0.86, 0.86, 0.14, '#4B4F58', '#363A42', '#262930', 'rgba(214, 160, 60, 0.2)');

        // Twin temple stone diya stands
        drawIsoBox(bCtx, ox, oy, unit, -1.42, 0.85, 0.1, 0.26, 0.26, 0.18, '#B28234', '#865F21', '#5F4215');
        drawIsoBox(bCtx, ox, oy, unit, 1.25, 1.1, 0.1, 0.26, 0.26, 0.18, '#B28234', '#865F21', '#5F4215');
      }
    };

    // ------------------- SCENE 1: MAYABAZAR RENDERER -------------------
    const drawGhatotkacha = (
      ox: number,
      oy: number,
      unit: number,
      scene: MayabazarSceneState
    ) => {
      const gx = 0.32;
      const gy = -0.05;
      const baseZ = 0.26;
      const breathe = Math.sin(scene.loopT * Math.PI * 2) * 0.025;
      const tiltShift = scene.leanForward * 0.28;

      const gPos = isoToScreen(gx, gy, baseZ, unit);
      ctx.fillStyle = 'rgba(18, 5, 8, 0.48)';
      ctx.beginPath();
      ctx.ellipse(ox + gPos.x, oy + gPos.y + 4, 20 * (unit / 25), 11 * (unit / 25), 0, 0, Math.PI * 2);
      ctx.fill();

      // Cross-legged silk dhoti knees & zari belt
      drawIsoBox(ctx, ox, oy, unit, gx - 0.38, gy + 0.28, baseZ, 0.56, 0.42, 0.26, '#9B3842', '#752730', '#541920');
      drawIsoBox(ctx, ox, oy, unit, gx + 0.36, gy + 0.32, baseZ, 0.56, 0.42, 0.26, '#9B3842', '#752730', '#541920');
      drawIsoBox(ctx, ox, oy, unit, gx, gy + 0.14, baseZ, 0.92, 0.64, 0.3, '#A8414B', '#802D36', '#5C1E25');
      drawIsoBox(ctx, ox, oy, unit, gx, gy + 0.12, baseZ + 0.28, 0.88, 0.6, 0.09, '#D2A142', '#A67B2A', '#7A581B');

      // Torso & belly
      const torsoY = gy + tiltShift * 0.4;
      const torsoZ = baseZ + 0.35 + breathe;
      drawIsoBox(ctx, ox, oy, unit, gx, torsoY, torsoZ, 0.82, 0.62, 0.64, '#9B6549', '#7F5039', '#613B29');
      drawIsoBox(ctx, ox, oy, unit, gx + 0.06, torsoY + 0.22, torsoZ + 0.06, 0.62, 0.32, 0.42, '#AA7154', '#8A5940', '#69422E');
      drawIsoBox(ctx, ox, oy, unit, gx - 0.14, torsoY + 0.08, torsoZ + 0.36, 0.24, 0.54, 0.28, '#D2A142', '#A5792A', '#7A581B');

      // Arms & belly pat
      const patLift = Math.max(0, scene.bellyPat) * 0.12;
      drawIsoBox(ctx, ox, oy, unit, gx - 0.5, torsoY + 0.14, torsoZ + 0.06, 0.24, 0.26, 0.38, '#945F44', '#764A34', '#583524');
      drawIsoBox(
        ctx,
        ox,
        oy,
        unit,
        gx + 0.46 - Math.abs(scene.bellyPat) * 0.08,
        torsoY + 0.22 + patLift * 0.3,
        torsoZ + 0.12 + patLift,
        0.24,
        0.28,
        0.34,
        '#A66E51',
        '#86563D',
        '#633D2B'
      );
      drawIsoBox(ctx, ox, oy, unit, gx - 0.5, torsoY + 0.14, torsoZ + 0.3, 0.26, 0.28, 0.08, '#D2A142', '#A67B2A', '#7A581B');
      drawIsoBox(ctx, ox, oy, unit, gx + 0.46, torsoY + 0.22, torsoZ + 0.32 + patLift, 0.26, 0.3, 0.08, '#D2A142', '#A67B2A', '#7A581B');

      // Oversized Chibi Head
      const hx = gx + tiltShift * 0.25;
      const hy = gy + tiltShift * 0.7;
      const hz = torsoZ + 0.64;
      drawIsoBox(ctx, ox, oy, unit, hx, hy, hz, 0.74, 0.64, 0.6, '#A66F52', '#89583F', '#68412D');

      const faceCenter = isoToScreen(hx + 0.03, hy + 0.33, hz + 0.21, unit);
      const scaleF = unit / 25;

      ctx.fillStyle = 'rgba(218, 128, 98, 0.34)';
      ctx.beginPath();
      ctx.ellipse(ox + faceCenter.x - 5.8 * scaleF, oy + faceCenter.y + 1.8 * scaleF, 2.2 * scaleF, 1.4 * scaleF, 0, 0, Math.PI * 2);
      ctx.ellipse(ox + faceCenter.x + 5.8 * scaleF, oy + faceCenter.y + 1.8 * scaleF, 2.2 * scaleF, 1.4 * scaleF, 0, 0, Math.PI * 2);
      ctx.fill();

      const mouthH = (2.1 + scene.mouthOpen * 7.2) * scaleF;
      const mouthW = (6.8 + scene.mouthOpen * 2.5) * scaleF;
      ctx.fillStyle = '#260D11';
      ctx.beginPath();
      ctx.ellipse(ox + faceCenter.x, oy + faceCenter.y + 4.8 * scaleF, mouthW * 0.5, mouthH * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      if (scene.mouthOpen > 0.22) {
        ctx.fillStyle = '#A84852';
        ctx.beginPath();
        ctx.ellipse(ox + faceCenter.x, oy + faceCenter.y + (4.9 + scene.mouthOpen * 1.4) * scaleF, mouthW * 0.3, mouthH * 0.24, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#17131B';
      ctx.lineWidth = 2.7 * scaleF;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ox + faceCenter.x - 7.4 * scaleF, oy + faceCenter.y - 0.8 * scaleF);
      ctx.quadraticCurveTo(ox + faceCenter.x - 3.2 * scaleF, oy + faceCenter.y + 2.8 * scaleF, ox + faceCenter.x, oy + faceCenter.y + 0.9 * scaleF);
      ctx.quadraticCurveTo(ox + faceCenter.x + 3.2 * scaleF, oy + faceCenter.y + 2.8 * scaleF, ox + faceCenter.x + 7.4 * scaleF, oy + faceCenter.y - 0.8 * scaleF);
      ctx.stroke();

      const eyeY = oy + faceCenter.y - 4.1 * scaleF;
      if (scene.happyEyes) {
        ctx.strokeStyle = '#18141B';
        ctx.lineWidth = 1.85 * scaleF;
        for (const dx of [-4.4 * scaleF, 4.4 * scaleF]) {
          ctx.beginPath();
          ctx.arc(ox + faceCenter.x + dx, eyeY + 1.2 * scaleF, 2.3 * scaleF, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
      } else {
        for (const dx of [-4.4 * scaleF, 4.4 * scaleF]) {
          ctx.fillStyle = '#EAE3D2';
          ctx.beginPath();
          ctx.arc(ox + faceCenter.x + dx, eyeY, 2.2 * scaleF, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#151319';
          ctx.beginPath();
          ctx.arc(ox + faceCenter.x + dx - 0.35 * scaleF, eyeY + 0.2 * scaleF, 1.2 * scaleF, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      drawIsoBox(ctx, ox, oy, unit, hx, hy, hz + 0.6, 0.72, 0.62, 0.13, '#BA8D3A', '#946D26', '#6D4F19');
      drawIsoBox(ctx, ox, oy, unit, hx, hy, hz + 0.73, 0.48, 0.42, 0.18, '#C89B44', '#9E762A', '#74541B');
      drawIsoBox(ctx, ox, oy, unit, hx, hy, hz + 0.91, 0.22, 0.2, 0.16, '#D6AA4F', '#AA802F', '#7C5B1F');
      const gemPt = isoToScreen(hx + 0.05, hy + 0.34, hz + 0.69, unit);
      ctx.fillStyle = '#A8323A';
      ctx.beginPath();
      ctx.arc(ox + gemPt.x, oy + gemPt.y, 2 * scaleF, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawTreat = (ox: number, oy: number, unit: number, treat: FeastTreatState) => {
      if (treat.alpha <= 0.02 || treat.scale <= 0.05) return;
      const scaleF = (unit / 25) * treat.scale;

      if (treat.shadowAlpha > 0.02) {
        const groundPt = isoToScreen(treat.vx, treat.vy, 0.22, unit);
        ctx.save();
        ctx.fillStyle = `rgba(6, 5, 9, ${treat.shadowAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(ox + groundPt.x, oy + groundPt.y, 8.5 * scaleF, 4.4 * scaleF, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      const pt = isoToScreen(treat.vx, treat.vy, treat.vz, unit);
      const sx = ox + pt.x;
      const sy = oy + pt.y;

      ctx.save();
      ctx.globalAlpha = treat.alpha * 0.42;
      const auraR = 16 * scaleF;
      ctx.drawImage(warmGlowSprite, sx - auraR, sy - auraR, auraR * 2, auraR * 2);
      ctx.globalAlpha = treat.alpha;

      if (treat.kind === 'laddu') {
        drawIsoBox(ctx, ox, oy, unit, treat.vx, treat.vy, treat.vz - 0.12, 0.34 * treat.scale, 0.34 * treat.scale, 0.29 * treat.scale, '#E6A63A', '#BE7F22', '#905B14');
        ctx.fillStyle = '#7C9B53';
        ctx.fillRect(sx - 1.8 * scaleF, sy - 4.8 * scaleF, 2.4 * scaleF, 2.4 * scaleF);
      } else if (treat.kind === 'jalebi') {
        ctx.translate(sx, sy);
        ctx.rotate(treat.spinRad);
        ctx.scale(1, 0.75);
        ctx.strokeStyle = '#6E3610';
        ctx.lineWidth = 5.4 * scaleF;
        ctx.beginPath();
        ctx.arc(0, 0, 6.2 * scaleF, 0, Math.PI * 1.9);
        ctx.stroke();

        ctx.strokeStyle = '#DF7F28';
        ctx.lineWidth = 3.2 * scaleF;
        ctx.beginPath();
        ctx.arc(0, 0, 6.2 * scaleF, 0, Math.PI * 1.9);
        ctx.stroke();

        ctx.strokeStyle = '#F2B456';
        ctx.lineWidth = 1.6 * scaleF;
        ctx.beginPath();
        ctx.arc(0, 0, 2.8 * scaleF, 0, Math.PI * 1.65);
        ctx.stroke();
      } else {
        drawIsoBox(ctx, ox, oy, unit, treat.vx, treat.vy, treat.vz - 0.08, 0.4 * treat.scale, 0.4 * treat.scale, 0.11 * treat.scale, '#D6D1C7', '#A49F97', '#78746E');
        drawIsoBox(ctx, ox, oy, unit, treat.vx, treat.vy, treat.vz + 0.03, 0.27 * treat.scale, 0.27 * treat.scale, 0.09 * treat.scale, '#E5A33B', '#BE7E23', '#925D15');
      }
      ctx.restore();
    };

    const drawMayabazar = (
      ox: number,
      oy: number,
      unit: number,
      scale: number,
      localSec: number,
      globalAlpha: number,
      prevState: { happy: boolean }
    ) => {
      const scene = evaluateMayabazarLoop(localSec);

      const platterPt = isoToScreen(-1.35, 1.05, 0.46, unit);
      const platterR = 26 * scale;
      ctx.save();
      ctx.globalAlpha = globalAlpha * scene.platterGlow * 0.45;
      ctx.drawImage(warmGlowSprite, ox + platterPt.x - platterR, oy + platterPt.y - platterR, platterR * 2, platterR * 2);
      ctx.restore();

      const diyaPositions = [
        { x: -1.38, y: -0.22, phase: 0 },
        { x: 1.28, y: 1.18, phase: 1.7 },
      ];
      for (const dPos of diyaPositions) {
        const pt = isoToScreen(dPos.x, dPos.y, 0.3, unit);
        const flicker = prefersReduced ? 1 : 0.86 + 0.14 * Math.sin(localSec * 7.5 + dPos.phase);
        const fx = ox + pt.x;
        const fy = oy + pt.y;
        const haloR = 18 * scale * flicker;
        ctx.save();
        ctx.globalAlpha = globalAlpha * 0.46;
        ctx.drawImage(warmGlowSprite, fx - haloR, fy - haloR, haloR * 2, haloR * 2);
        ctx.restore();

        ctx.fillStyle = '#F7CA6E';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 1.5 * scale, 1.8 * scale, 3.2 * scale * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      drawGhatotkacha(ox, oy, unit, scene);

      const sortedTreats = [...scene.treats].sort((a, b) => a.vx + a.vy - (b.vx + b.vy));
      for (const t of sortedTreats) {
        if (t.alpha > 0.25 && t.vz > 0.65 && !prefersReduced && Math.random() < 0.28) {
          const tScreen = isoToScreen(t.vx, t.vy, t.vz, unit);
          spawnParticle({
            kind: 'sparkle',
            x: ox + tScreen.x + (Math.random() - 0.5) * 4,
            y: oy + tScreen.y + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 8,
            vy: 6 + Math.random() * 6,
            size: 1.25,
            maxLife: 0.42,
            color: '#F2C15A',
          });
        }
        drawTreat(ox, oy, unit, t);
      }

      if (scene.happyEyes && !prevState.happy && !prefersReduced) {
        const mouthPt = isoToScreen(0.28, -0.05, 1.48, unit);
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + 0.3;
          spawnParticle({
            kind: 'sparkle',
            x: ox + mouthPt.x,
            y: oy + mouthPt.y,
            vx: Math.cos(ang) * (16 + i * 2),
            vy: Math.sin(ang) * (12 + i * 2) - 8,
            size: 1.8,
            maxLife: 0.65,
            color: '#F2C15A',
          });
        }
      }
      prevState.happy = scene.happyEyes;
    };

    // ------------------- SCENE 2: EEGA RENDERER -------------------
    const drawEega = (
      ox: number,
      oy: number,
      unit: number,
      scale: number,
      localSec: number,
      globalAlpha: number,
      prevState: { sparkle: boolean }
    ) => {
      const scene: EegaSceneState = evaluateEegaLoop(localSec);
      const scaleF = unit / 25;

      // Warm study-lamp cone pool over the sketchbook & desk
      const lampSpot = isoToScreen(-0.4, -0.25, 0.25, unit);
      const lampR = 52 * scale;
      ctx.save();
      ctx.globalAlpha = globalAlpha * scene.lampGlow * 0.44;
      ctx.drawImage(warmGlowSprite, ox + lampSpot.x - lampR, oy + lampSpot.y - lampR, lampR * 2, lampR * 2);
      ctx.restore();

      // Miniature Golden Sewing Needle resting / tilting beside sketchbook
      const needleBase = isoToScreen(0.32, 0.56, 0.24 + scene.needleLiftZ, unit);
      const needleShadow = isoToScreen(0.32, 0.56, 0.22, unit);
      ctx.save();
      ctx.fillStyle = `rgba(10, 8, 8, ${(0.34 - scene.needleLiftZ * 0.35).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(ox + needleShadow.x, oy + needleShadow.y + 3 * scaleF, 14 * scaleF, 3.2 * scaleF, -0.35, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(ox + needleBase.x, oy + needleBase.y);
      ctx.rotate(-0.35 + scene.needleTiltRad);
      // Needle shaft + golden eye
      ctx.strokeStyle = '#CFC9BD';
      ctx.lineWidth = 2.4 * scaleF;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-14 * scaleF, 0);
      ctx.lineTo(14 * scaleF, 0);
      ctx.stroke();
      ctx.strokeStyle = '#DFAA46';
      ctx.lineWidth = 1.6 * scaleF;
      ctx.beginPath();
      ctx.ellipse(-11 * scaleF, 0, 3 * scaleF, 1.5 * scaleF, 0, 0, Math.PI * 2);
      ctx.stroke();
      // Needle tip glint
      if (scene.needleGlint > 0.45) {
        ctx.fillStyle = `rgba(246, 224, 152, ${scene.needleGlint.toFixed(2)})`;
        ctx.fillRect(12 * scaleF, -2 * scaleF, 3.5 * scaleF, 1.4 * scaleF);
        ctx.fillRect(13 * scaleF, -3 * scaleF, 1.4 * scaleF, 3.5 * scaleF);
      }
      ctx.restore();

      // Grounded drop shadow directly beneath hovering Eega
      const flyGround = isoToScreen(scene.flyX, scene.flyY, 0.24, unit);
      ctx.save();
      ctx.fillStyle = `rgba(8, 6, 10, ${scene.shadowAlpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(ox + flyGround.x, oy + flyGround.y + 2 * scaleF, 11 * scaleF, 5.5 * scaleF, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Iridescent cyan-gold halo around Eega hero
      const flyScreen = isoToScreen(scene.flyX, scene.flyY, scene.flyZ, unit);
      const fx = ox + flyScreen.x;
      const fy = oy + flyScreen.y;
      ctx.save();
      ctx.globalAlpha = globalAlpha * 0.35;
      ctx.drawImage(mistGlowSprite, fx - 18 * scaleF, fy - 18 * scaleF, 36 * scaleF, 36 * scaleF);
      ctx.restore();

      // Chunky Voxel Chibi Eega Body
      // Abdomen (chunky striped emerald-charcoal)
      drawIsoBox(ctx, ox, oy, unit, scene.flyX - 0.16, scene.flyY - 0.1, scene.flyZ - 0.04, 0.36, 0.32, 0.28, '#2C3D42', '#1F2C30', '#162024', 'rgba(130, 198, 214, 0.28)');
      drawIsoBox(ctx, ox, oy, unit, scene.flyX - 0.24, scene.flyY - 0.14, scene.flyZ + 0.02, 0.18, 0.33, 0.1, '#4C767B', '#37585C', '#263F42');
      // Thorax
      drawIsoBox(ctx, ox, oy, unit, scene.flyX + 0.08, scene.flyY + 0.04, scene.flyZ, 0.34, 0.3, 0.3, '#333642', '#242730', '#1A1C24');
      // Tiny golden hero headband / collar accent
      drawIsoBox(ctx, ox, oy, unit, scene.flyX + 0.2, scene.flyY + 0.12, scene.flyZ + 0.16, 0.28, 0.26, 0.08, '#D8A23E', '#A87A29', '#7C571B');
      // Oversized Chibi Head + huge faceted crimson-amber eyes
      drawIsoBox(ctx, ox, oy, unit, scene.flyX + 0.26, scene.flyY + 0.16, scene.flyZ + 0.02, 0.32, 0.3, 0.32, '#2B2D38', '#1F212A', '#15171E');

      const headPt = isoToScreen(scene.flyX + 0.34, scene.flyY + 0.24, scene.flyZ + 0.18, unit);
      const hx = ox + headPt.x;
      const hy = oy + headPt.y;
      ctx.fillStyle = '#B83D3A';
      ctx.beginPath();
      ctx.ellipse(hx - 4.2 * scaleF, hy - 1.2 * scaleF, 3.2 * scaleF, 3.8 * scaleF, -0.15, 0, Math.PI * 2);
      ctx.ellipse(hx + 3.6 * scaleF, hy - 0.5 * scaleF, 3.2 * scaleF, 3.8 * scaleF, 0.15, 0, Math.PI * 2);
      ctx.fill();
      // Eye specular highlights
      ctx.fillStyle = '#F6D8B8';
      ctx.beginPath();
      ctx.arc(hx - 5.1 * scaleF, hy - 2.6 * scaleF, 1.05 * scaleF, 0, Math.PI * 2);
      ctx.arc(hx + 2.7 * scaleF, hy - 1.9 * scaleF, 1.05 * scaleF, 0, Math.PI * 2);
      ctx.fill();

      // Tiny articulated dark legs underneath
      ctx.strokeStyle = '#181920';
      ctx.lineWidth = 1.4 * scaleF;
      ctx.beginPath();
      ctx.moveTo(fx - 3 * scaleF, fy + 5 * scaleF);
      ctx.lineTo(fx - 5 * scaleF, fy + 10 * scaleF);
      ctx.moveTo(fx + 3 * scaleF, fy + 5 * scaleF);
      ctx.lineTo(fx + 5 * scaleF, fy + 10 * scaleF);
      ctx.stroke();

      // Fluttering translucent cyan-ivory wings
      const wingTilt = scene.wingFlap * 0.42;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(fx - 2 * scaleF, fy - 4 * scaleF);
        ctx.rotate(side * (0.68 + wingTilt) + scene.flyYawRad * 0.25);
        ctx.fillStyle = 'rgba(176, 224, 238, 0.44)';
        ctx.strokeStyle = 'rgba(232, 246, 250, 0.65)';
        ctx.lineWidth = 1 * scaleF;
        ctx.beginPath();
        ctx.ellipse(side * 8 * scaleF, -7 * scaleF, 9.5 * scaleF, 4.2 * scaleF, side * -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      if (scene.triumphSparkle && !prevState.sparkle && !prefersReduced) {
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2;
          spawnParticle({
            kind: 'sparkle',
            x: fx,
            y: fy - 6 * scaleF,
            vx: Math.cos(ang) * 18,
            vy: Math.sin(ang) * 14 - 8,
            size: 1.5,
            maxLife: 0.6,
            color: '#9BE0EE',
          });
        }
      }
      prevState.sparkle = scene.triumphSparkle;
    };

    // ------------------- SCENE 3: BAAHUBALI RENDERER -------------------
    const drawBaahubali = (
      ox: number,
      oy: number,
      unit: number,
      scale: number,
      localSec: number,
      globalAlpha: number
    ) => {
      const scene: BaahubaliSceneState = evaluateBaahubaliLoop(localSec);
      const scaleF = unit / 25;

      // Waterfall ribbons flowing gently down the back-left cliff (-0.98, -0.62)
      const wfTop = isoToScreen(-0.98, -0.62, 1.88, unit);
      const wfBot = isoToScreen(-0.98, -0.62, 0.14, unit);
      const wfX = ox + wfTop.x;
      const wfYTop = oy + wfTop.y;
      const wfYBot = oy + wfBot.y;

      ctx.save();
      ctx.fillStyle = 'rgba(72, 142, 174, 0.46)';
      ctx.fillRect(wfX - 12 * scaleF, wfYTop, 24 * scaleF, wfYBot - wfYTop);
      ctx.fillStyle = 'rgba(154, 214, 238, 0.56)';
      ctx.fillRect(wfX - 7 * scaleF, wfYTop + 2 * scaleF, 6 * scaleF, wfYBot - wfYTop - 2 * scaleF);
      ctx.fillRect(wfX + 2 * scaleF, wfYTop + 2 * scaleF, 5 * scaleF, wfYBot - wfYTop - 2 * scaleF);

      // Animated scrolling foam bands inside waterfall
      ctx.fillStyle = 'rgba(230, 245, 252, 0.58)';
      const bandSpan = wfYBot - wfYTop;
      for (let i = 0; i < 4; i++) {
        const t = (scene.waterfallFlow + i * 0.25) % 1;
        const by = wfYTop + t * bandSpan;
        ctx.fillRect(wfX - 10 * scaleF, by, 20 * scaleF, 3.4 * scaleF);
      }

      // Soft mist pool glow at waterfall base
      ctx.globalAlpha = globalAlpha * scene.mistAlpha;
      ctx.drawImage(mistGlowSprite, wfX - 28 * scaleF, wfYBot - 16 * scaleF, 56 * scaleF, 32 * scaleF);
      ctx.restore();

      if (!prefersReduced && Math.random() < 0.22) {
        spawnParticle({
          kind: 'mist',
          x: wfX + (Math.random() - 0.5) * 20 * scaleF,
          y: wfYBot - 4 * scaleF,
          vx: (Math.random() - 0.5) * 10,
          vy: -8 - Math.random() * 6,
          size: 2.2 + Math.random() * 1.4,
          maxLife: 1.1,
          color: 'rgba(182, 224, 242, 0.42)',
        });
      }

      // Twin flickering temple lamps
      for (const dPos of [
        { x: -1.42, y: 0.85, ph: 0.4 },
        { x: 1.25, y: 1.1, ph: 2.1 },
      ]) {
        const pt = isoToScreen(dPos.x, dPos.y, 0.32, unit);
        const flicker = prefersReduced ? 1 : 0.88 + 0.12 * Math.sin(localSec * 6.5 + dPos.ph);
        const fx = ox + pt.x;
        const fy = oy + pt.y;
        const haloR = 16 * scale * flicker;
        ctx.save();
        ctx.globalAlpha = globalAlpha * 0.42;
        ctx.drawImage(warmGlowSprite, fx - haloR, fy - haloR, haloR * 2, haloR * 2);
        ctx.restore();

        ctx.fillStyle = '#F7CA6E';
        ctx.beginPath();
        ctx.ellipse(fx, fy - 1.5 * scale, 1.8 * scale, 3 * scale * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawLingam = () => {
        if (scene.sacredGlow > 0.35) {
          const lScreen = isoToScreen(scene.lingamX, scene.lingamY, scene.lingamZ + 0.35, unit);
          ctx.save();
          ctx.globalAlpha = globalAlpha * scene.sacredGlow * 0.34;
          ctx.drawImage(warmGlowSprite, ox + lScreen.x - 24 * scaleF, oy + lScreen.y - 24 * scaleF, 48 * scaleF, 48 * scaleF);
          ctx.restore();
        }
        drawIsoBox(ctx, ox, oy, unit, scene.lingamX, scene.lingamY, scene.lingamZ, 0.62, 0.58, 0.18, '#555A66', '#3E424B', '#2A2D34', 'rgba(226, 168, 59, 0.2)');
        drawIsoBox(ctx, ox, oy, unit, scene.lingamX, scene.lingamY, scene.lingamZ + 0.18, 0.34, 0.34, 0.42, '#494E5A', '#323640', '#21242B');
        drawIsoBox(ctx, ox, oy, unit, scene.lingamX, scene.lingamY, scene.lingamZ + 0.6, 0.24, 0.24, 0.1, '#555C69', '#3C414B', '#292C33');

        const vPt = isoToScreen(scene.lingamX, scene.lingamY + 0.18, scene.lingamZ + 0.42, unit);
        ctx.fillStyle = 'rgba(236, 232, 222, 0.88)';
        ctx.fillRect(ox + vPt.x - 3 * scaleF, oy + vPt.y - 2.4 * scaleF, 6 * scaleF, 1.1 * scaleF);
        ctx.fillRect(ox + vPt.x - 3 * scaleF, oy + vPt.y, 6 * scaleF, 1.1 * scaleF);
        ctx.fillRect(ox + vPt.x - 3 * scaleF, oy + vPt.y + 2.4 * scaleF, 6 * scaleF, 1.1 * scaleF);
        ctx.fillStyle = '#B8363A';
        ctx.beginPath();
        ctx.arc(ox + vPt.x, oy + vPt.y + 0.5 * scaleF, 1.2 * scaleF, 0, Math.PI * 2);
        ctx.fill();
      };

      const sx = 0.38;
      const sy = 0.08;
      const lingamOnTop = scene.lingamZ > 0.72 || scene.lingamX + scene.lingamY >= sx + sy;
      if (!lingamOnTop) {
        drawLingam();
      }

      // Chibi Voxel Shivudu
      const squatDrop = scene.squatFactor * 0.18;
      const sGround = isoToScreen(sx, sy, 0.12, unit);
      ctx.fillStyle = 'rgba(8, 8, 12, 0.46)';
      ctx.beginPath();
      ctx.ellipse(ox + sGround.x, oy + sGround.y + 3 * scaleF, 17 * scaleF, 9 * scaleF, 0, 0, Math.PI * 2);
      ctx.fill();

      const legH = 0.36 - squatDrop * 0.6;
      drawIsoBox(ctx, ox, oy, unit, sx - 0.16, sy + 0.08, 0.12, 0.24, 0.24, legH, '#9E6A4C', '#7F5239', '#5E3B28');
      drawIsoBox(ctx, ox, oy, unit, sx + 0.18, sy + 0.08, 0.12, 0.24, 0.24, legH, '#9E6A4C', '#7F5239', '#5E3B28');
      drawIsoBox(ctx, ox, oy, unit, sx, sy + 0.06, 0.12 + legH - 0.1, 0.62, 0.48, 0.24, '#7E5E44', '#5F4531', '#453122');

      const torsoZ = 0.12 + legH + 0.12;
      drawIsoBox(ctx, ox, oy, unit, sx, sy, torsoZ, 0.64, 0.46, 0.54, '#A46D4E', '#85553B', '#643E29');
      drawIsoBox(ctx, ox, oy, unit, sx, sy + 0.04, torsoZ + 0.04, 0.66, 0.48, 0.12, '#BA8838', '#8F6525', '#684817');

      const armLiftZ = torsoZ + 0.16 + scene.armRaise * 0.48;
      drawIsoBox(ctx, ox, oy, unit, sx - 0.42, sy + 0.12, armLiftZ, 0.2, 0.22, 0.36, '#A66F50', '#87573D', '#663F2A');
      drawIsoBox(ctx, ox, oy, unit, sx + 0.42, sy + 0.12, armLiftZ, 0.2, 0.22, 0.36, '#A66F50', '#87573D', '#663F2A');

      // Chibi Head + expressive eyes & determined brow
      const headZ = torsoZ + 0.54;
      drawIsoBox(ctx, ox, oy, unit, sx, sy, headZ, 0.56, 0.5, 0.48, '#AA7253', '#8C5B40', '#6A432D');
      drawIsoBox(ctx, ox, oy, unit, sx - 0.04, sy - 0.04, headZ + 0.38, 0.6, 0.54, 0.16, '#1E1A22', '#151218', '#0E0C10');
      drawIsoBox(ctx, ox, oy, unit, sx, sy, headZ + 0.31, 0.58, 0.52, 0.07, '#A6463E', '#7D322C', '#5A221E');

      const sFace = isoToScreen(sx + 0.02, sy + 0.27, headZ + 0.18, unit);
      for (const dx of [-3.6 * scaleF, 3.6 * scaleF]) {
        ctx.fillStyle = '#EAE3D2';
        ctx.beginPath();
        ctx.arc(ox + sFace.x + dx, oy + sFace.y, 1.8 * scaleF, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#151319';
        ctx.beginPath();
        ctx.arc(ox + sFace.x + dx, oy + sFace.y + 0.2 * scaleF, 1.0 * scaleF, 0, Math.PI * 2);
        ctx.fill();
      }
      // Slight determined beard/mustache trim
      ctx.strokeStyle = '#19151C';
      ctx.lineWidth = 1.8 * scaleF;
      ctx.beginPath();
      ctx.moveTo(ox + sFace.x - 4.2 * scaleF, oy + sFace.y + 4.2 * scaleF);
      ctx.lineTo(ox + sFace.x + 4.2 * scaleF, oy + sFace.y + 4.2 * scaleF);
      ctx.stroke();

      if (lingamOnTop) {
        drawLingam();
      }
    };

    let placement = computeDioramaPlacement(window.innerWidth, window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let popProgress = 1;
    let sceneLocalTimer = 0;

    const resolveCurrentScene = (
      curElapsed: number
    ): { sceneId: DioramaSceneId | null; sceneLocalSec: number; transitionAlpha: number; allowBottom: boolean; depthSlot: number } => {
      const { phase: curPhase, roundNumber: curRound, dioramaOrder: curOrder } = stateRef.current;

      if (curPhase === 'playing' || curPhase === 'reveal') {
        const expScene = resolveExpeditionDioramaScene(curRound, curOrder, forcedScene);
        return {
          sceneId: expScene,
          sceneLocalSec: sceneLocalTimer,
          transitionAlpha: 1,
          allowBottom: true,
          depthSlot: Math.max(0, curRound - 4),
        };
      }

      if (curPhase === 'countdown') {
        if (forcedScene) {
          return {
            sceneId: forcedScene,
            sceneLocalSec: curElapsed,
            transitionAlpha: 1,
            allowBottom: false,
            depthSlot: 0,
          };
        }
        return {
          sceneId: null,
          sceneLocalSec: 0,
          transitionAlpha: 0,
          allowBottom: false,
          depthSlot: 0,
        };
      }

      // Title & Summary: gentle showcase on desktop theater wing
      const active = resolveActiveDioramaScene(curElapsed, forcedScene);
      return {
        sceneId: active.sceneId,
        sceneLocalSec: active.sceneLocalSec,
        transitionAlpha: active.transitionAlpha,
        allowBottom: false,
        depthSlot: 0,
      };
    };

    const syncPlacement = () => {
      const { phase: curPhase, roundNumber: curRound, dioramaOrder: curOrder } = stateRef.current;
      const isExpedition = curPhase === 'playing' || curPhase === 'reveal';
      const activeScene = isExpedition
        ? resolveExpeditionDioramaScene(curRound, curOrder, forcedScene)
        : curPhase === 'countdown' && !forcedScene
        ? null
        : 'mayabazar';

      placement = computeDioramaPlacement(window.innerWidth, window.innerHeight, {
        allowBottomStage: isExpedition,
        depthSlot: isExpedition ? Math.max(0, curRound - 4) : 0,
      });
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (!placement.visible || !activeScene) {
        canvas.style.display = 'none';
        if (!activeScene) {
          canvas.dataset.scene = 'none';
        }
        return;
      }

      canvas.style.display = 'block';
      const targetW = Math.round(BOX_W * dpr);
      const targetH = Math.round(BOX_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      canvas.style.width = `${BOX_W}px`;
      canvas.style.height = `${BOX_H}px`;
      canvas.style.transform = `translate3d(${(placement.originX - localOriginX).toFixed(1)}px, ${(
        placement.originY - localOriginY
      ).toFixed(1)}px, 0)`;

      if (Math.abs(cachedScale - placement.scale) > 0.01 || cachedDpr !== dpr) {
        rebuildAllStaticStages(placement.scale, dpr);
      }
    };

    syncPlacementRef.current = syncPlacement;
    syncPlacement();
    window.addEventListener('resize', syncPlacement);

    let rafId = 0;
    let frameTimerId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedSec = 1.6;
    let moteCooldown = 0;
    let lastSceneId: DioramaSceneId | null = null;
    let lastDepthRound = -1;
    const prevState = { happy: false, sparkle: false };

    const scheduleNext = () => {
      if (prefersReduced || disposed) return;
      frameTimerId = window.setTimeout(() => {
        if (!disposed) {
          rafId = window.requestAnimationFrame(drawFrame);
        }
      }, 33);
    };

    const drawFrame = (now: number) => {
      if (disposed) return;

      const dt = Math.min(0.06, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!prefersReduced) {
        elapsedSec += dt;
        sceneLocalTimer += dt;
      }

      const schedule = resolveCurrentScene(prefersReduced ? 2.1 : elapsedSec);
      const { phase: curPhase, archivalCut: isArchival, roundNumber: curRound } = stateRef.current;

      if (!schedule.sceneId || !placement.visible) {
        lastSceneId = schedule.sceneId;
        lastDepthRound = curRound;
        canvas.dataset.scene = 'none';
        canvas.style.display = 'none';
        scheduleNext();
        return;
      }

      if (canvas.style.display !== 'block') {
        syncPlacement();
      }

      const sceneChanged = schedule.sceneId !== lastSceneId;
      const expeditionDepthChanged =
        (curPhase === 'playing' || curPhase === 'reveal') && curRound !== lastDepthRound;

      if (sceneChanged || expeditionDepthChanged) {
        lastSceneId = schedule.sceneId;
        lastDepthRound = curRound;
        prevState.happy = false;
        prevState.sparkle = false;
        for (const p of particles) p.active = false;

        if (curPhase === 'playing' || curPhase === 'reveal') {
          sceneLocalTimer = 0.25;
          popProgress = prefersReduced ? 1 : 0;

          if (!prefersReduced) {
            const burstColor =
              schedule.sceneId === 'baahubali'
                ? '#9BE0EE'
                : schedule.sceneId === 'eega'
                ? '#DFAA46'
                : '#E2A83B';
            for (let i = 0; i < 10; i++) {
              const ang = (i / 10) * Math.PI * 2;
              spawnParticle({
                kind: 'sparkle',
                x: localOriginX + Math.cos(ang) * 26 * placement.scale,
                y: localOriginY + Math.sin(ang) * 14 * placement.scale - 14,
                vx: Math.cos(ang) * 26,
                vy: Math.sin(ang) * 18 - 18,
                size: 1.7,
                maxLife: 0.72,
                color: burstColor,
              });
            }
          }
        } else {
          popProgress = 1;
        }
      }

      if (popProgress < 1 && !prefersReduced) {
        popProgress = Math.min(1, popProgress + dt / 0.62);
      }

      // Smooth overshoot ease-out for Krillion-style pop-up entrance
      const pInv = 1 - popProgress;
      const popScale = popProgress < 1 ? 1 - 0.24 * pInv * pInv : 1;
      const popOffsetY = popProgress < 1 ? 26 * pInv * pInv : 0;
      const popAlpha = popProgress < 1 ? Math.min(1, popProgress * 1.45) : 1;

      canvas.dataset.scene = schedule.sceneId;
      canvas.dataset.mode = placement.mode;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, BOX_W, BOX_H);

      const baseAlpha =
        placement.mode === 'bottom'
          ? curPhase === 'playing'
            ? 0.56
            : 0.4
          : curPhase === 'playing'
          ? 0.78
          : curPhase === 'reveal'
          ? 0.86
          : isArchival
          ? 0.92
          : 0.82;
      const globalAlpha = baseAlpha * schedule.transitionAlpha * popAlpha;

      ctx.save();
      ctx.globalAlpha = globalAlpha;
      if (popScale !== 1 || popOffsetY !== 0) {
        ctx.translate(localOriginX, localOriginY + popOffsetY);
        ctx.scale(popScale, popScale);
        ctx.translate(-localOriginX, -localOriginY);
      }

      const activeCache = stageCaches[schedule.sceneId];
      if (activeCache.width > 0) {
        ctx.drawImage(activeCache, 0, 0, BOX_W, BOX_H);
      }

      const ox = localOriginX;
      const oy = localOriginY;
      const unit = 25 * placement.scale;

      if (schedule.sceneId === 'mayabazar') {
        drawMayabazar(ox, oy, unit, placement.scale, schedule.sceneLocalSec, globalAlpha, prevState);
      } else if (schedule.sceneId === 'eega') {
        drawEega(ox, oy, unit, placement.scale, schedule.sceneLocalSec, globalAlpha, prevState);
      } else {
        drawBaahubali(ox, oy, unit, placement.scale, schedule.sceneLocalSec, globalAlpha);
      }

      moteCooldown -= dt;
      if (moteCooldown <= 0 && !prefersReduced) {
        moteCooldown = 0.3;
        const pOrigin = isoToScreen(
          (Math.random() - 0.5) * 2.2,
          (Math.random() - 0.5) * 1.8,
          0.35 + Math.random() * 0.8,
          unit
        );
        spawnParticle({
          kind: 'mote',
          x: ox + pOrigin.x,
          y: oy + pOrigin.y,
          vx: (Math.random() - 0.5) * 6,
          vy: -8 - Math.random() * 8,
          size: 1.2 + Math.random() * 1.0,
          maxLife: 1.8 + Math.random() * 1.0,
          color:
            schedule.sceneId === 'baahubali'
              ? 'rgba(156, 212, 232, 0.42)'
              : 'rgba(226, 168, 59, 0.5)',
        });
      }

      for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
        const p = particles[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const t = p.life / p.maxLife;
        const a = p.kind === 'sparkle' ? 1 - t : Math.sin(t * Math.PI);

        ctx.save();
        ctx.globalAlpha = a * 0.85 * schedule.transitionAlpha * popAlpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === 'sparkle' ? 1 - t * 0.4 : 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
      scheduleNext();
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      syncPlacementRef.current = null;
      window.removeEventListener('resize', syncPlacement);
      window.clearTimeout(frameTimerId);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="tollywood-diorama-canvas"
      data-scene="none"
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[2]"
    />
  );
}
