import { useEffect, useRef } from 'react';
import { ArenaPropTheme, PartyPassEvent, PartyPopEvent, PartyRoomPhase } from '../../types/party';

export interface SeatScreenCoord {
  id: string;
  x: number;
  y: number;
  color: string;
}

interface ArenaPropCenterpieceProps {
  propTheme?: ArenaPropTheme;
  phase: PartyRoomPhase;
  escalationLevel: 0 | 1 | 2 | 3 | 4 | 5;
  sleeping?: boolean;
  centerX: number;
  centerY: number;
  width: number;
  height: number;
  targetCoord: SeatScreenCoord | null;
  winnerCoord: SeatScreenCoord | null;
  lastPass: PartyPassEvent | null;
  lastPop: PartyPopEvent | null;
  scaleFactor?: number;
}

type ParticleKind = 'mote' | 'suck' | 'trail' | 'shard' | 'burst' | 'confetti' | 'flash' | 'filmstrip';

interface PooledParticle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  len: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
}

interface DriftingReelSil {
  x: number;
  y: number;
  vx: number;
  radius: number;
  rot: number;
  alpha: number;
}

const POOL_SIZE = 160;

function normalizeAngle(rad: number): number {
  return Math.atan2(Math.sin(rad), Math.cos(rad));
}

export function ArenaPropCenterpiece({
  phase,
  escalationLevel,
  sleeping = false,
  centerX,
  centerY,
  width,
  height,
  targetCoord,
  winnerCoord,
  lastPass,
  lastPop,
  scaleFactor = 1,
}: ArenaPropCenterpieceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const propBoxRef = useRef<HTMLDivElement | null>(null);
  const zzzRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  const propsRef = useRef({
    phase,
    escalationLevel,
    sleeping,
    centerX,
    centerY,
    width,
    height,
    targetCoord,
    winnerCoord,
    scaleFactor,
  });

  propsRef.current = {
    phase,
    escalationLevel,
    sleeping,
    centerX,
    centerY,
    width,
    height,
    targetCoord,
    winnerCoord,
    scaleFactor,
  };

  // Spring physics + FX state stored outside React state for 60fps zero-reconcile animation
  const simRef = useRef({
    x: centerX,
    y: centerY,
    prevCenterX: centerX,
    prevCenterY: centerY,
    spotX: centerX,
    spotY: centerY,
    spotInitialized: false,
    ringAngle: 0,
    aimAngle: 0,
    tiltRad: 0,
    faceDir: 1 as 1 | -1,
    springScale: 0,
    springVel: 0,
    reelAngle: 0,
    prevLevel: 0,
    lastPassSeq: 0,
    lastPopSeq: 0,
    hiddenForPop: false,
    trailCooldown: 0,
    confettiCooldown: 0,
    burnHoleAlpha: 0,
    burnHoleRadius: 0,
  });

  // Trigger crisp spring bounce when lastPass updates (spotlight sweeps continuously!)
  useEffect(() => {
    if (!lastPass || lastPass.seq === simRef.current.lastPassSeq) return;
    simRef.current.lastPassSeq = lastPass.seq;
    simRef.current.springVel += 4.6;
  }, [lastPass]);

  // Trigger explosion particles & burn-hole meltdown when lastPop updates
  const pendingExplosionRef = useRef<PartyPopEvent | null>(null);
  useEffect(() => {
    if (!lastPop || lastPop.seq === simRef.current.lastPopSeq) return;
    simRef.current.lastPopSeq = lastPop.seq;
    pendingExplosionRef.current = lastPop;
  }, [lastPop]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pool: PooledParticle[] = Array.from({ length: POOL_SIZE }, () => ({
      active: false,
      kind: 'mote',
      x: 0,
      y: 0,
      sx: 0,
      sy: 0,
      tx: 0,
      ty: 0,
      vx: 0,
      vy: 0,
      rot: 0,
      vrot: 0,
      size: 2,
      len: 12,
      angle: 0,
      life: 0,
      maxLife: 1,
      color: '#E2A83B',
    }));

    const bgReels: DriftingReelSil[] = [];

    const spawn = (init: Partial<PooledParticle> & { kind: ParticleKind }) => {
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) {
          p.active = true;
          p.kind = init.kind;
          p.x = init.x ?? 0;
          p.y = init.y ?? 0;
          p.sx = init.sx ?? p.x;
          p.sy = init.sy ?? p.y;
          p.tx = init.tx ?? p.x;
          p.ty = init.ty ?? p.y;
          p.vx = init.vx ?? 0;
          p.vy = init.vy ?? 0;
          p.rot = init.rot ?? 0;
          p.vrot = init.vrot ?? 0;
          p.size = init.size ?? 3;
          p.len = init.len ?? 12;
          p.angle = init.angle ?? 0;
          p.life = 0;
          p.maxLife = init.maxLife ?? 1;
          p.color = init.color ?? '#E2A83B';
          return;
        }
      }
    };

    let moteCooldown = 0;
    let stripCooldown = 0.6;
    let flashCooldown = 1.2;
    let reelCooldown = 1.4;
    let rafId = 0;
    let lastTime = performance.now();

    // Offscreen cache for static cinema curtains, velvet floor ellipse, and brass arch (rebuilt only on resize)
    let cachedW = 0;
    let cachedH = 0;
    const bgCanvas = document.createElement('canvas');
    const bgCtx = bgCanvas.getContext('2d');

    const rebuildStaticBackdrop = (w: number, h: number, cx: number, cy: number, dpr: number) => {
      if (!bgCtx) return;
      cachedW = w;
      cachedH = h;
      bgCanvas.width = Math.max(1, Math.round(w * dpr));
      bgCanvas.height = Math.max(1, Math.round(h * dpr));
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgCtx.clearRect(0, 0, w, h);

      // Soft velvet stage floor ellipse under theater ring
      const stageRx = Math.min(w * 0.44, 460);
      const stageRy = Math.min(h * 0.36, 235);
      const floorGrad = bgCtx.createRadialGradient(cx, cy, stageRx * 0.12, cx, cy, stageRx);
      floorGrad.addColorStop(0, 'rgba(98, 24, 32, 0.24)');
      floorGrad.addColorStop(0.68, 'rgba(42, 16, 24, 0.14)');
      floorGrad.addColorStop(1, 'rgba(14, 14, 17, 0)');
      bgCtx.fillStyle = floorGrad;
      bgCtx.beginPath();
      bgCtx.ellipse(cx, cy, stageRx, stageRy, 0, 0, Math.PI * 2);
      bgCtx.fill();

      // Subtle concentric brass proscenium boundary rings
      bgCtx.strokeStyle = 'rgba(226, 168, 59, 0.09)';
      bgCtx.lineWidth = 1.2;
      bgCtx.beginPath();
      bgCtx.ellipse(cx, cy, stageRx * 0.88, stageRy * 0.88, 0, 0, Math.PI * 2);
      bgCtx.stroke();

      bgCtx.strokeStyle = 'rgba(226, 168, 59, 0.045)';
      bgCtx.lineWidth = 1;
      bgCtx.beginPath();
      bgCtx.ellipse(cx, cy, stageRx * 0.62, stageRy * 0.62, 0, 0, Math.PI * 2);
      bgCtx.stroke();

      // Framed Velvet Theater Curtains on left & right walls
      const drapeW = w < 640 ? 22 : Math.min(76, w * 0.068);
      for (const side of [-1, 1] as const) {
        const baseX = side === -1 ? 0 : w;
        const grad = bgCtx.createLinearGradient(
          baseX,
          0,
          side === -1 ? drapeW : w - drapeW,
          0
        );
        grad.addColorStop(0, 'rgba(88, 16, 26, 0.44)');
        grad.addColorStop(0.65, 'rgba(58, 12, 20, 0.22)');
        grad.addColorStop(1, 'rgba(14, 14, 17, 0)');
        bgCtx.fillStyle = grad;
        bgCtx.fillRect(side === -1 ? 0 : w - drapeW, 0, drapeW, h);

        for (let f = 0; f < 3; f++) {
          const fx =
            side === -1
              ? (f + 0.5) * (drapeW / 3)
              : w - (f + 0.5) * (drapeW / 3);
          bgCtx.strokeStyle = 'rgba(20, 6, 10, 0.34)';
          bgCtx.lineWidth = 2;
          bgCtx.beginPath();
          bgCtx.moveTo(fx, 0);
          bgCtx.quadraticCurveTo(fx + side * 4, h * 0.52, fx - side * 2, h);
          bgCtx.stroke();
        }

        // Brass tieback accent
        bgCtx.strokeStyle = 'rgba(226, 168, 59, 0.2)';
        bgCtx.lineWidth = 2;
        bgCtx.beginPath();
        bgCtx.moveTo(side === -1 ? 0 : w, h * 0.52);
        bgCtx.quadraticCurveTo(
          side === -1 ? drapeW * 0.72 : w - drapeW * 0.72,
          h * 0.56,
          side === -1 ? drapeW * 0.18 : w - drapeW * 0.18,
          h * 0.49
        );
        bgCtx.stroke();
      }
    };

    const loop = (now: number) => {
      rafId = window.requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const tSec = now * 0.001;

      const cur = propsRef.current;
      const sim = simRef.current;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(1, Math.round(cur.width * dpr));
      const ch = Math.max(1, Math.round(cur.height * dpr));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      if (cachedW !== cur.width || cachedH !== cur.height) {
        rebuildStaticBackdrop(cur.width, cur.height, cur.centerX, cur.centerY, dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cur.width, cur.height);

      // =========================================================================
      // LAYER 0: Rich Cinema Hall Backdrop (Cached Curtains/Floor + Live Rays,
      // Chasing Marquee Bulbs, & Rolling 35mm Silhouette Reels)
      // =========================================================================
      {
        const w = cur.width;
        const h = cur.height;
        const drapeW = w < 640 ? 22 : Math.min(76, w * 0.068);

        if (bgCanvas.width > 0) {
          ctx.drawImage(bgCanvas, 0, 0, w, h);
        }

        // Overhead projection-booth light shafts (soft diagonal volumetric wash)
        for (let b = 0; b < 3; b++) {
          const sway = prefersReduced ? 0 : Math.sin(tSec * 0.45 + b * 2.1) * 24;
          const topX = w * (0.24 + b * 0.26);
          const botX = topX + (b - 1) * 84 + sway;
          ctx.fillStyle = 'rgba(226, 168, 59, 0.032)';
          ctx.beginPath();
          ctx.moveTo(topX - 24, 0);
          ctx.lineTo(topX + 24, 0);
          ctx.lineTo(botX + 110, h * 0.88);
          ctx.lineTo(botX - 110, h * 0.88);
          ctx.closePath();
          ctx.fill();
        }

        // Chasing Marquee Amber Bulbs along upper auditorium wings
        if (w >= 540) {
          const bulbCount = w >= 1024 ? 14 : 8;
          for (let i = 0; i < bulbCount; i++) {
            const bx =
              i < bulbCount / 2
                ? drapeW + 18 + (i / (bulbCount / 2)) * (w * 0.18)
                : w - drapeW - 18 - ((i - bulbCount / 2) / (bulbCount / 2)) * (w * 0.18);
            const by = 18 + Math.sin(i * 0.7) * 4;
            const pulse = prefersReduced
              ? 0.35
              : 0.2 + 0.45 * Math.max(0, Math.sin(tSec * 3.2 - i * 0.85));
            ctx.fillStyle = `rgba(255, 209, 102, ${pulse.toFixed(2)})`;
            ctx.beginPath();
            ctx.arc(bx, by, 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Distant silhouette 35mm film reels drifting quietly along back rows
        reelCooldown -= dt;
        if (reelCooldown <= 0 && bgReels.length < 2 && !prefersReduced) {
          reelCooldown = 4.5 + Math.random() * 4;
          const fromLeft = Math.random() < 0.5;
          bgReels.push({
            x: fromLeft ? -40 : w + 40,
            y: Math.random() < 0.5 ? h * (0.18 + Math.random() * 0.14) : h * (0.74 + Math.random() * 0.14),
            vx: (fromLeft ? 1 : -1) * (18 + Math.random() * 14),
            radius: 14 + Math.random() * 10,
            rot: Math.random() * Math.PI * 2,
            alpha: 0.08 + Math.random() * 0.06,
          });
        }

        for (let i = bgReels.length - 1; i >= 0; i--) {
          const r = bgReels[i];
          r.x += r.vx * dt;
          r.rot += (r.vx * dt) / Math.max(10, r.radius);
          if (r.x < -70 || r.x > w + 70) {
            bgReels.splice(i, 1);
            continue;
          }
          ctx.save();
          ctx.translate(r.x, r.y);
          ctx.rotate(r.rot);
          ctx.strokeStyle = `rgba(226, 168, 59, ${r.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, r.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, r.radius * 0.3, 0, Math.PI * 2);
          ctx.stroke();
          for (let s = 0; s < 3; s++) {
            const ang = (s / 3) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * r.radius * 0.3, Math.sin(ang) * r.radius * 0.3);
            ctx.lineTo(Math.cos(ang) * r.radius, Math.sin(ang) * r.radius);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Handle escalation level-up intake pulse
      if (cur.escalationLevel > sim.prevLevel && cur.phase === 'playing') {
        sim.springVel += 3.6;
        if (!prefersReduced) {
          for (let i = 0; i < 7; i++) {
            const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.4;
            const dist = 42 + Math.random() * 24;
            spawn({
              kind: 'suck',
              sx: sim.x + Math.cos(ang) * dist,
              sy: sim.y + Math.sin(ang) * dist,
              tx: sim.x,
              ty: sim.y,
              size: 2.3,
              maxLife: 0.42,
              color: 'rgba(226, 168, 59, 0.85)',
            });
          }
        }
      }
      sim.prevLevel = cur.escalationLevel;

      // Consume pending explosion
      if (pendingExplosionRef.current) {
        pendingExplosionRef.current = null;
        sim.hiddenForPop = true;
        sim.burnHoleAlpha = 1;
        sim.burnHoleRadius = 18;

        if (flashRef.current && !prefersReduced) {
          flashRef.current.classList.remove('active');
          void flashRef.current.offsetWidth;
          flashRef.current.classList.add('active');
        }

        if (!prefersReduced) {
          for (let i = 0; i < 16; i++) {
            const ang = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
            spawn({
              kind: 'burst',
              x: sim.x,
              y: sim.y,
              angle: ang,
              len: 38 + Math.random() * 44,
              size: 4,
              maxLife: 0.45,
              color: i % 2 === 0 ? '#E2A83B' : '#FF5A4E',
            });
          }
          for (let i = 0; i < 24; i++) {
            const ang = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const spd = 160 + Math.random() * 230;
            spawn({
              kind: 'shard',
              x: sim.x,
              y: sim.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 90,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 14,
              size: 8 + Math.random() * 7,
              maxLife: 0.85 + Math.random() * 0.45,
              color: i % 2 === 0 ? '#E2A83B' : '#C84B4B',
            });
          }
        }
      }

      if (cur.phase === 'playing' || cur.phase === 'waiting' || cur.phase === 'countdown') {
        sim.hiddenForPop = false;
      }

      // Snap immediately on viewport resize so projector stays dead-center without laggy drift
      if (Math.hypot(cur.centerX - sim.prevCenterX, cur.centerY - sim.prevCenterY) > 12) {
        sim.x = cur.centerX;
        sim.y = cur.centerY;
        if (cur.targetCoord) {
          sim.spotX = cur.targetCoord.x;
          sim.spotY = cur.targetCoord.y;
        }
      }
      sim.prevCenterX = cur.centerX;
      sim.prevCenterY = cur.centerY;

      // Target offset & smooth sweeping spotlight pan toward active player
      let desiredX = cur.centerX;
      let desiredY = cur.centerY;
      if (cur.targetCoord && cur.phase === 'playing') {
        if (!sim.spotInitialized) {
          sim.spotX = cur.targetCoord.x;
          sim.spotY = cur.targetCoord.y;
          sim.spotInitialized = true;
        } else {
          const panAlpha = Math.min(1, dt * 13);
          sim.spotX += (cur.targetCoord.x - sim.spotX) * panAlpha;
          sim.spotY += (cur.targetCoord.y - sim.spotY) * panAlpha;
        }

        const dx = sim.spotX - cur.centerX;
        const dy = sim.spotY - cur.centerY;
        const dist = Math.hypot(dx, dy) || 1;
        desiredX += (dx / dist) * 16 * cur.scaleFactor;
        desiredY += (dy / dist) * 7 * cur.scaleFactor;

        const targetAngle = Math.atan2(dy, dx);
        const delta = normalizeAngle(targetAngle - sim.aimAngle);
        sim.aimAngle = normalizeAngle(sim.aimAngle + delta * Math.min(1, dt * 14));

        // Flip projector smoothly horizontally when crossing centerline, then swivel barrel to match exact seat elevation
        if (Math.abs(dx) > 10) {
          sim.faceDir = dx >= 0 ? 1 : -1;
        }
        const rawTilt =
          sim.faceDir === 1 ? sim.aimAngle : normalizeAngle(sim.aimAngle - Math.PI);
        const clampedTilt = Math.max(-1.45, Math.min(1.45, rawTilt));
        sim.tiltRad += (clampedTilt - sim.tiltRad) * Math.min(1, dt * 14);
      } else {
        sim.spotInitialized = false;
        const idleBobAngle = cur.sleeping ? -0.06 : Math.sin(tSec * 0.8) * 0.06;
        sim.aimAngle += (idleBobAngle - sim.aimAngle) * Math.min(1, dt * 5);
        sim.tiltRad += (idleBobAngle - sim.tiltRad) * Math.min(1, dt * 5);
      }

      const bobY = prefersReduced
        ? 0
        : cur.sleeping
        ? Math.sin(tSec * 1.4) * 2.5
        : Math.sin(tSec * 2.1) * 4 + Math.cos(tSec * 0.9) * 1.8;

      sim.x += (desiredX - sim.x) * Math.min(1, dt * 9);
      sim.y += (desiredY + bobY - sim.y) * Math.min(1, dt * 9);

      // Spring bounce & aperture ring spin
      sim.springVel += (-110 * sim.springScale - 11 * sim.springVel) * dt;
      sim.springScale += sim.springVel * dt;
      const reelSpeed = cur.sleeping ? 0.5 : 1.4 + cur.escalationLevel * 1.35;
      sim.reelAngle += dt * reelSpeed;
      sim.ringAngle += dt * (1.05 + cur.escalationLevel * 0.55);

      const levelScale = 1 + cur.escalationLevel * 0.085;
      const totalScale =
        (sim.hiddenForPop ? 0.01 : levelScale * (1 + 0.09 * sim.springScale)) *
        cur.scaleFactor;
      const combinedRot = sim.tiltRad;

      // Exact transformed world coordinates of projector lens glass mouth
      // SVG viewBox is 136x120 (center 68,60); lens front glass face is x=124, y=72 -> local (+56, +12)
      const cosR = Math.cos(combinedRot);
      const sinR = Math.sin(combinedRot);
      const localToWorld = (lx: number, ly: number) => {
        const sx = lx * totalScale * sim.faceDir;
        const sy = ly * totalScale;
        return {
          x: sim.x + sx * cosR - sy * sinR,
          y: sim.y + sx * sinR + sy * cosR,
        };
      };
      const lensCenter = localToWorld(56, 12);
      const lensEdgeA = localToWorld(56, 1);
      const lensEdgeB = localToWorld(56, 23);

      // Ambient motes & drifting 35mm film-strip frames & balcony camera flashes
      moteCooldown -= dt;
      if (moteCooldown <= 0 && !prefersReduced) {
        moteCooldown = 0.28;
        spawn({
          kind: 'mote',
          x: cur.centerX + (Math.random() - 0.5) * Math.min(cur.width * 0.72, 620),
          y: cur.centerY + (Math.random() - 0.5) * Math.min(cur.height * 0.5, 320),
          vx: (Math.random() - 0.5) * 14,
          vy: -12 - Math.random() * 18,
          size: 1.5 + Math.random() * 2,
          maxLife: 2.2 + Math.random() * 1.4,
          color: 'rgba(226, 168, 59, 0.35)',
        });
      }

      stripCooldown -= dt;
      if (stripCooldown <= 0 && !prefersReduced) {
        stripCooldown = 1.6 + Math.random() * 1.4;
        spawn({
          kind: 'filmstrip',
          x: Math.random() < 0.5 ? cur.width * 0.14 + Math.random() * 90 : cur.width * 0.86 - Math.random() * 90,
          y: cur.height * (0.65 + Math.random() * 0.25),
          vx: (Math.random() - 0.5) * 10,
          vy: -18 - Math.random() * 14,
          rot: (Math.random() - 0.5) * 0.4,
          vrot: (Math.random() - 0.5) * 0.25,
          size: 11 + Math.random() * 5,
          maxLife: 4.5 + Math.random() * 2,
          color: 'rgba(226, 168, 59, 0.16)',
        });
      }

      flashCooldown -= dt;
      if (flashCooldown <= 0 && !prefersReduced) {
        flashCooldown = 1.8 + Math.random() * 2.5;
        const leftWing = Math.random() < 0.5;
        spawn({
          kind: 'flash',
          x: leftWing
            ? 32 + Math.random() * Math.max(40, cur.width * 0.18)
            : cur.width - 32 - Math.random() * Math.max(40, cur.width * 0.18),
          y: 36 + Math.random() * Math.max(60, cur.height * 0.38),
          size: 6 + Math.random() * 6,
          maxLife: 0.45,
          color: 'rgba(255, 240, 200, 0.7)',
        });
      }

      // Active ember trail from lens mouth toward target seat
      if (cur.phase === 'playing' && cur.targetCoord && !sim.hiddenForPop && !prefersReduced) {
        sim.trailCooldown -= dt;
        if (sim.trailCooldown <= 0) {
          sim.trailCooldown = cur.escalationLevel >= 4 ? 0.16 : 0.34;
          spawn({
            kind: 'trail',
            sx: lensCenter.x,
            sy: lensCenter.y,
            tx: cur.targetCoord.x,
            ty: cur.targetCoord.y,
            size: 2.5 + cur.escalationLevel * 0.35,
            maxLife: 0.68,
            color: cur.escalationLevel >= 4 ? '#FF5A4E' : '#E2A83B',
          });
        }
      }

      // Winner golden kagithalu confetti fountain
      if (cur.phase === 'ended' && cur.winnerCoord && !prefersReduced) {
        sim.confettiCooldown -= dt;
        if (sim.confettiCooldown <= 0) {
          sim.confettiCooldown = 0.08;
          for (let i = 0; i < 2; i++) {
            const ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.4;
            const spd = 120 + Math.random() * 160;
            spawn({
              kind: 'confetti',
              x: cur.winnerCoord.x + (Math.random() - 0.5) * 32,
              y: cur.winnerCoord.y - 16,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 10,
              size: 5 + Math.random() * 4,
              maxLife: 1.5,
              color: ['#E2A83B', '#FFD166', '#F3EFE6', '#DE7A22', '#3C91A6'][
                Math.floor(Math.random() * 5)
              ],
            });
          }
        }
      }

      // Soft round gimbal pedestal shadow on stage floor below projector
      if (!sim.hiddenForPop) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
        ctx.beginPath();
        ctx.ellipse(
          sim.x,
          sim.y + 44 * cur.scaleFactor,
          34 * cur.scaleFactor,
          10 * cur.scaleFactor,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }

      // =========================================================================
      // HERO SPOTLIGHT BEAM: Anchored pixel-tight to exact transformed lens edges
      // =========================================================================
      if (cur.phase === 'playing' && cur.targetCoord && !sim.hiddenForPop) {
        const esc = cur.escalationLevel;
        const ox = lensCenter.x;
        const oy = lensCenter.y;
        const dx = sim.spotX - ox;
        const dy = sim.spotY - oy;
        const dist = Math.hypot(dx, dy);

        const flicker =
          esc >= 5 ? 0.84 + 0.16 * Math.sin(tSec * 28) : esc >= 4 ? 0.9 + 0.1 * Math.sin(tSec * 15) : 1;

        const baseRgb =
          esc >= 5 ? '255, 82, 74' : esc >= 4 ? '240, 138, 50' : esc >= 2 ? '234, 178, 72' : '226, 168, 59';

        if (dist > 14) {
          const ang = Math.atan2(dy, dx);
          const nx = -Math.sin(ang);
          const ny = Math.cos(ang);
          const beamHalfEnd = (48 + esc * 3.5) * cur.scaleFactor;
          const innerHalfEnd = (22 + esc * 1.5) * cur.scaleFactor;

          // Match cone mouth top/bottom ordering with target perpendicular vector
          const dotA = (lensEdgeA.x - ox) * nx + (lensEdgeA.y - oy) * ny;
          const topMouth = dotA >= 0 ? lensEdgeA : lensEdgeB;
          const botMouth = dotA >= 0 ? lensEdgeB : lensEdgeA;

          const topCore = {
            x: ox + (topMouth.x - ox) * 0.45,
            y: oy + (topMouth.y - oy) * 0.45,
          };
          const botCore = {
            x: ox + (botMouth.x - ox) * 0.45,
            y: oy + (botMouth.y - oy) * 0.45,
          };

          // 1. Wide atmospheric volumetric cone straight out of lens rim
          const outerGrad = ctx.createLinearGradient(ox, oy, sim.spotX, sim.spotY);
          outerGrad.addColorStop(0, `rgba(${baseRgb}, ${(0.4 * flicker).toFixed(3)})`);
          outerGrad.addColorStop(0.5, `rgba(${baseRgb}, ${(0.16 * flicker).toFixed(3)})`);
          outerGrad.addColorStop(1, `rgba(${baseRgb}, ${(0.04 * flicker).toFixed(3)})`);

          ctx.save();
          ctx.fillStyle = outerGrad;
          ctx.beginPath();
          ctx.moveTo(topMouth.x, topMouth.y);
          ctx.lineTo(sim.spotX + nx * beamHalfEnd, sim.spotY + ny * beamHalfEnd);
          ctx.lineTo(sim.spotX - nx * beamHalfEnd, sim.spotY - ny * beamHalfEnd);
          ctx.lineTo(botMouth.x, botMouth.y);
          ctx.closePath();
          ctx.fill();

          // 2. Crisp core optical shaft from center of lens glass
          const coreGrad = ctx.createLinearGradient(ox, oy, sim.spotX, sim.spotY);
          coreGrad.addColorStop(0, `rgba(255, 246, 218, ${(0.44 * flicker).toFixed(3)})`);
          coreGrad.addColorStop(0.55, `rgba(${baseRgb}, ${(0.2 * flicker).toFixed(3)})`);
          coreGrad.addColorStop(1, `rgba(${baseRgb}, ${(0.07 * flicker).toFixed(3)})`);

          ctx.fillStyle = coreGrad;
          ctx.beginPath();
          ctx.moveTo(topCore.x, topCore.y);
          ctx.lineTo(sim.spotX + nx * innerHalfEnd, sim.spotY + ny * innerHalfEnd);
          ctx.lineTo(sim.spotX - nx * innerHalfEnd, sim.spotY - ny * innerHalfEnd);
          ctx.lineTo(botCore.x, botCore.y);
          ctx.closePath();
          ctx.fill();

          // 3. Hot bright lens glass flare point right on the bulb
          const flareGrad = ctx.createRadialGradient(ox, oy, 1, ox, oy, 18 * cur.scaleFactor);
          flareGrad.addColorStop(0, `rgba(255, 248, 224, ${(0.85 * flicker).toFixed(3)})`);
          flareGrad.addColorStop(0.5, `rgba(${baseRgb}, ${(0.35 * flicker).toFixed(3)})`);
          flareGrad.addColorStop(1, `rgba(${baseRgb}, 0)`);
          ctx.fillStyle = flareGrad;
          ctx.beginPath();
          ctx.arc(ox, oy, 18 * cur.scaleFactor, 0, Math.PI * 2);
          ctx.fill();

          // 4. Drifting light rays inside cone
          if (!prefersReduced) {
            for (let rIdx = -1; rIdx <= 1; rIdx += 2) {
              const sway = Math.sin(tSec * 2.3 + rIdx) * 0.25;
              const offsetRatio = rIdx * 0.42 + sway * 0.14;
              ctx.strokeStyle = `rgba(255, 244, 206, ${(0.15 * flicker).toFixed(3)})`;
              ctx.lineWidth = 1.6 * cur.scaleFactor;
              ctx.beginPath();
              ctx.moveTo(
                ox + (topMouth.x - ox) * (offsetRatio * 0.45),
                oy + (topMouth.y - oy) * (offsetRatio * 0.45)
              );
              ctx.lineTo(
                sim.spotX + nx * (beamHalfEnd * offsetRatio),
                sim.spotY + ny * (beamHalfEnd * offsetRatio)
              );
              ctx.stroke();
            }
          }

          // 5. Illuminated stage floor pool + rotating focus aperture ring at active seat
          const poolY = sim.spotY + 4 * cur.scaleFactor;
          const poolRx = (52 + esc * 2.2) * cur.scaleFactor;
          const poolRy = (22 + esc * 1.1) * cur.scaleFactor;
          const poolGrad = ctx.createRadialGradient(sim.spotX, poolY, 4, sim.spotX, poolY, poolRx);
          poolGrad.addColorStop(0, `rgba(${baseRgb}, ${(0.3 * flicker).toFixed(3)})`);
          poolGrad.addColorStop(0.65, `rgba(${baseRgb}, ${(0.12 * flicker).toFixed(3)})`);
          poolGrad.addColorStop(1, `rgba(${baseRgb}, 0)`);

          ctx.fillStyle = poolGrad;
          ctx.beginPath();
          ctx.ellipse(sim.spotX, poolY, poolRx, poolRy, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.save();
          ctx.translate(sim.spotX, poolY);
          ctx.scale(1, 0.44);
          ctx.rotate(sim.ringAngle);
          ctx.strokeStyle = `rgba(${baseRgb}, ${(0.62 * flicker).toFixed(3)})`;
          ctx.lineWidth = 1.8;
          ctx.setLineDash([10, 8]);
          ctx.beginPath();
          ctx.arc(0, 0, poolRx * 0.92, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          ctx.restore();
        }
      }

      // Draw 35mm Celluloid Burn-Hole Meltdown ring when Reel Burn explodes
      if (sim.burnHoleAlpha > 0.01) {
        sim.burnHoleRadius += dt * 360;
        sim.burnHoleAlpha = Math.max(0, sim.burnHoleAlpha - dt * 1.45);
        ctx.save();
        ctx.globalAlpha = sim.burnHoleAlpha;
        ctx.strokeStyle = '#FF9F43';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, sim.burnHoleRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#E2A83B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sim.x, sim.y, sim.burnHoleRadius * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw pooled particles
      for (let i = 0; i < POOL_SIZE; i++) {
        const p = pool[i];
        if (!p.active) continue;
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.active = false;
          continue;
        }
        const t = p.life / p.maxLife;

        if (p.kind === 'mote') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const a = Math.sin(t * Math.PI);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = a * 0.75;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (p.kind === 'filmstrip') {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          const a = Math.sin(t * Math.PI);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = a * 0.9;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(-p.size * 0.65, -p.size * 0.45, p.size * 1.3, p.size * 0.9);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.45, -p.size * 0.25, p.size * 0.9, p.size * 0.5);
          ctx.restore();
        } else if (p.kind === 'flash') {
          const a = Math.sin(t * Math.PI);
          const r = p.size * (0.6 + t * 1.4);
          const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r);
          g.addColorStop(0, `rgba(255, 245, 215, ${(a * 0.55).toFixed(3)})`);
          g.addColorStop(1, 'rgba(255, 245, 215, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'suck') {
          const ease = t * t;
          const px = p.sx + (p.tx - p.sx) * ease;
          const py = p.sy + (p.ty - p.sy) * ease;
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = 1 - t;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px, py, p.size * (1 - 0.4 * t), 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (p.kind === 'trail') {
          const px = p.sx + (p.tx - p.sx) * t;
          const py = p.sy + (p.ty - p.sy) * t - Math.sin(t * Math.PI) * 14;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.85;
          ctx.beginPath();
          ctx.arc(px, py, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else if (p.kind === 'burst') {
          const reach = p.len * (1 - Math.pow(1 - t, 3));
          const x1 = p.x + Math.cos(p.angle) * (reach * 0.35);
          const y1 = p.y + Math.sin(p.angle) * (reach * 0.35);
          const x2 = p.x + Math.cos(p.angle) * reach;
          const y2 = p.y + Math.sin(p.angle) * reach;
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = 1 - t;
          ctx.lineWidth = p.size * (1 - t * 0.6);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (p.kind === 'shard' || p.kind === 'confetti') {
          p.vy += 320 * dt;
          p.vx *= 0.985;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size * 0.32, p.size, p.size * 0.64);
          ctx.restore();
        }
      }

      // Position & animate the DOM SVG 35mm Projector Head smoothly at 60fps
      if (propBoxRef.current) {
        const jx =
          !prefersReduced && cur.escalationLevel >= 4 && !sim.hiddenForPop
            ? (Math.random() - 0.5) * (cur.escalationLevel === 5 ? 5.2 : 2)
            : 0;
        const jy =
          !prefersReduced && cur.escalationLevel >= 4 && !sim.hiddenForPop
            ? (Math.random() - 0.5) * (cur.escalationLevel === 5 ? 5.2 : 2)
            : 0;

        propBoxRef.current.style.transform = `translate3d(${(sim.x + jx).toFixed(1)}px, ${(
          sim.y + jy
        ).toFixed(1)}px, 0) translate(-50%, -50%) rotate(${combinedRot.toFixed(3)}rad) scale(${(
          totalScale * sim.faceDir
        ).toFixed(3)}, ${totalScale.toFixed(3)})`;
        propBoxRef.current.style.opacity = sim.hiddenForPop ? '0' : '1';
      }

      if (zzzRef.current) {
        const showZ = cur.sleeping && !sim.hiddenForPop;
        zzzRef.current.style.display = showZ ? 'block' : 'none';
        if (showZ) {
          const cycle = (tSec * 0.55) % 1;
          const label = cycle < 0.33 ? 'z' : cycle < 0.66 ? 'z z' : 'z z z';
          if (zzzRef.current.textContent !== label) zzzRef.current.textContent = label;
          zzzRef.current.style.transform = `translate3d(${(sim.x + 36).toFixed(0)}px, ${(
            sim.y - 44 - cycle * 14
          ).toFixed(0)}px, 0)`;
          zzzRef.current.style.opacity = String(0.45 + 0.5 * Math.sin(cycle * Math.PI));
        }
      }
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const heatTint =
    escalationLevel >= 5
      ? '#FF4D4D'
      : escalationLevel >= 4
      ? '#F08A32'
      : escalationLevel >= 2
      ? '#E2A83B'
      : '#D4B475';

  const reelSpinDuration =
    sleeping ? '6s' : `${Math.max(0.42, 2.2 - escalationLevel * 0.34).toFixed(2)}s`;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
      <canvas ref={canvasRef} data-testid="party-arena-canvas" className="h-full w-full" />

      {/* Centerpiece SVG 35mm Swivel Projector Head */}
      <div
        ref={propBoxRef}
        data-testid="arena-prop-centerpiece"
        data-prop-theme="reel-burn"
        data-escalation={escalationLevel}
        className="absolute left-0 top-0 will-change-transform"
      >
        <svg
          width="136"
          height="120"
          viewBox="0 0 136 120"
          fill="none"
          aria-label="35mm Projector"
        >
          {/* Heat aura */}
          <circle
            cx="68"
            cy="64"
            r={36 + escalationLevel * 4}
            fill={heatTint}
            fillOpacity={0.07 + escalationLevel * 0.045}
          />

          {/* Left & Right 35mm Film Reels */}
          <g style={{ transformOrigin: '42px 32px', animation: `spin ${reelSpinDuration} linear infinite` }}>
            <circle cx="42" cy="32" r="22" fill="#18181F" stroke={heatTint} strokeWidth="2.5" />
            <circle cx="42" cy="32" r="15" stroke="#2D2D38" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle cx="42" cy="32" r="5" fill={heatTint} />
            <circle cx="42" cy="20" r="3" fill="#0E0E11" />
            <circle cx="42" cy="44" r="3" fill="#0E0E11" />
            <circle cx="30" cy="32" r="3" fill="#0E0E11" />
            <circle cx="54" cy="32" r="3" fill="#0E0E11" />
          </g>

          <g style={{ transformOrigin: '92px 34px', animation: `spin ${reelSpinDuration} linear infinite` }}>
            <circle cx="92" cy="34" r="20" fill="#18181F" stroke={heatTint} strokeWidth="2.5" />
            <circle cx="92" cy="34" r="13" stroke="#2D2D38" strokeWidth="1.5" strokeDasharray="5 4" />
            <circle cx="92" cy="34" r="4.5" fill={heatTint} />
            <circle cx="92" cy="23" r="2.6" fill="#0E0E11" />
            <circle cx="92" cy="45" r="2.6" fill="#0E0E11" />
            <circle cx="81" cy="34" r="2.6" fill="#0E0E11" />
            <circle cx="103" cy="34" r="2.6" fill="#0E0E11" />
          </g>

          {/* Projector Housing Body */}
          <rect
            x="30"
            y="52"
            width="72"
            height="42"
            rx="8"
            fill="#1E1E26"
            stroke={heatTint}
            strokeWidth="2.4"
          />
          <rect x="38" y="60" width="36" height="24" rx="4" fill="#121217" stroke="#343442" strokeWidth="1.2" />
          {/* Glowing Nitrate Gate Window */}
          <rect
            x="44"
            y="66"
            width="24"
            height="12"
            rx="2"
            fill={heatTint}
            fillOpacity={0.35 + escalationLevel * 0.12}
          />
          {/* Projection Lens Barrel */}
          <path d="M102 62L124 55V89L102 82V62Z" fill="#2A2A35" stroke={heatTint} strokeWidth="2" />
          <ellipse
            cx="124"
            cy="72"
            rx="4"
            ry="14"
            fill={escalationLevel >= 4 ? '#FF6B5B' : '#FFF1C9'}
            fillOpacity={0.82 + escalationLevel * 0.04}
          />
          {/* Compact Gimbal Mount Yoke under Housing */}
          <path d="M54 94H80L74 102H60L54 94Z" fill="#2A2A35" stroke="#7A766E" strokeWidth="1.8" />
          {escalationLevel >= 3 && (
            <path
              d="M52 50c2-7 8-7 6-14M74 48c2-6 8-6 6-13"
              stroke={escalationLevel >= 5 ? '#FF5A4E' : '#F08A32'}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
          )}
        </svg>
      </div>

      {/* Sleeping z z z indicator in lobby */}
      <div
        ref={zzzRef}
        className="absolute left-0 top-0 font-mono-tabular text-xs font-bold tracking-widest text-[#E2A83B]"
        style={{ display: 'none' }}
      >
        z z
      </div>

      {/* Screen-wide camera/projector flash on meltdown */}
      <div ref={flashRef} className="pf-flash pointer-events-none fixed inset-0" />
    </div>
  );
}
