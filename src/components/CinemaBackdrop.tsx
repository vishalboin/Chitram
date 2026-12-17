import { useEffect, useRef } from 'react';
import { GamePhase } from '../types/game';

export interface BackdropBurst {
  key: number;
  color: string;
  intensity: number; // 0 for Assam, 0.3..1.0 for Routine..Banisa
}

interface CinemaBackdropProps {
  phase: GamePhase;
  runningScore: number;
  roundNumber: number;
  archivalCut: boolean;
  isUrgent?: boolean;
  burst?: BackdropBurst | null;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  isEmber: boolean;
}

interface WorldArtifact {
  kind: 'reel' | 'clapper' | 'ticket' | 'aperture';
  xRatio: number; // placed toward left/right flanks (0.06..0.24 or 0.76..0.94)
  worldY: number;
  size: number;
  parallax: number;
  speedX: number;
  rotSpeed: number;
  rot: number;
  phase: number;
  alpha: number;
}

interface FilmRibbon {
  worldY: number;
  parallax: number;
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  alpha: number;
}

interface BurstSpark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  color: string;
}

export function CinemaBackdrop({
  phase,
  runningScore,
  roundNumber,
  archivalCut,
  isUrgent = false,
  burst = null,
}: CinemaBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    phase,
    runningScore,
    roundNumber,
    archivalCut,
    isUrgent,
  });
  const pointerRef = useRef({ x: 0.5, y: 0.35, targetX: 0.5, targetY: 0.35 });
  const pendingBurstRef = useRef<BackdropBurst | null>(null);
  const lastBurstKeyRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = { phase, runningScore, roundNumber, archivalCut, isUrgent };
  }, [phase, runningScore, roundNumber, archivalCut, isUrgent]);

  useEffect(() => {
    if (burst && burst.key !== lastBurstKeyRef.current) {
      lastBurstKeyRef.current = burst.key;
      pendingBurstRef.current = burst;
    }
  }, [burst]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (window.innerWidth > 0 && window.innerHeight > 0) {
        pointerRef.current.targetX = e.clientX / window.innerWidth;
        pointerRef.current.targetY = e.clientY / window.innerHeight;
      }
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Pre-allocated particle pools (zero per-frame GC)
    const motes: DustMote[] = Array.from({ length: 56 }, (_, i) => ({
      x: ((i * 193) % 1000) / 1000,
      y: ((i * 317) % 1000) / 1000,
      r: 0.85 + ((i * 17) % 10) * 0.16,
      vx: (((i * 29) % 10) - 5) * 0.000018,
      vy: i % 4 === 0 ? -(0.000028 + ((i * 11) % 5) * 0.00001) : 0.000032 + ((i * 13) % 7) * 0.000011,
      alpha: 0.11 + ((i * 23) % 10) * 0.024,
      phase: i * 0.7,
      isEmber: i % 4 === 0,
    }));

    const artifacts: WorldArtifact[] = [
      // Upper foyer tickets & reels
      { kind: 'ticket', xRatio: 0.11, worldY: 160, size: 15, parallax: 0.55, speedX: 0.000012, rotSpeed: 0.35, rot: 0.2, phase: 0.2, alpha: 0.22 },
      { kind: 'ticket', xRatio: 0.87, worldY: 220, size: 14, parallax: 0.6, speedX: -0.00001, rotSpeed: -0.3, rot: -0.3, phase: 1.4, alpha: 0.2 },
      { kind: 'reel', xRatio: 0.13, worldY: 360, size: 32, parallax: 0.42, speedX: 0, rotSpeed: 0.22, rot: 0, phase: 0.5, alpha: 0.16 },
      { kind: 'reel', xRatio: 0.86, worldY: 480, size: 26, parallax: 0.48, speedX: 0, rotSpeed: -0.26, rot: 1.1, phase: 2.1, alpha: 0.15 },
      // Mid projection balcony clappers & reels
      { kind: 'clapper', xRatio: 0.14, worldY: 740, size: 22, parallax: 0.58, speedX: 0.000008, rotSpeed: 0.08, rot: -0.14, phase: 0.9, alpha: 0.18 },
      { kind: 'reel', xRatio: 0.85, worldY: 880, size: 38, parallax: 0.44, speedX: 0, rotSpeed: 0.18, rot: 0.6, phase: 2.8, alpha: 0.16 },
      { kind: 'ticket', xRatio: 0.16, worldY: 1020, size: 16, parallax: 0.64, speedX: 0.000015, rotSpeed: 0.4, rot: 0.5, phase: 3.1, alpha: 0.18 },
      { kind: 'clapper', xRatio: 0.83, worldY: 1180, size: 24, parallax: 0.52, speedX: -0.000009, rotSpeed: -0.1, rot: 0.12, phase: 1.9, alpha: 0.17 },
      // Deep celluloid vault & Banisa sanctum
      { kind: 'reel', xRatio: 0.12, worldY: 1380, size: 42, parallax: 0.45, speedX: 0, rotSpeed: 0.2, rot: 0.3, phase: 0.7, alpha: 0.18 },
      { kind: 'aperture', xRatio: 0.84, worldY: 1560, size: 34, parallax: 0.55, speedX: 0, rotSpeed: -0.24, rot: 0, phase: 2.4, alpha: 0.2 },
      { kind: 'aperture', xRatio: 0.15, worldY: 1740, size: 36, parallax: 0.52, speedX: 0, rotSpeed: 0.25, rot: 0.4, phase: 1.2, alpha: 0.22 },
      { kind: 'reel', xRatio: 0.86, worldY: 1940, size: 46, parallax: 0.48, speedX: 0, rotSpeed: -0.18, rot: 1.5, phase: 3.7, alpha: 0.18 },
      { kind: 'aperture', xRatio: 0.14, worldY: 2140, size: 40, parallax: 0.56, speedX: 0, rotSpeed: 0.3, rot: 0.8, phase: 0.3, alpha: 0.24 },
      { kind: 'aperture', xRatio: 0.85, worldY: 2280, size: 44, parallax: 0.54, speedX: 0, rotSpeed: -0.28, rot: 0.2, phase: 2.9, alpha: 0.25 },
    ];

    const ribbons: FilmRibbon[] = [
      { worldY: 420, parallax: 0.45, amp: 26, freq: 0.0055, speed: 24, phase: 0.4, alpha: 0.07 },
      { worldY: 1080, parallax: 0.52, amp: 32, freq: 0.0045, speed: -20, phase: 2.1, alpha: 0.085 },
      { worldY: 1760, parallax: 0.58, amp: 28, freq: 0.005, speed: 28, phase: 4.0, alpha: 0.095 },
    ];

    const sparks: BurstSpark[] = Array.from({ length: 32 }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      r: 2,
      life: 0,
      maxLife: 1,
      color: '#E2A83B',
    }));

    let shockwave = { active: false, radius: 0, maxRadius: 420, alpha: 0, color: '#E2A83B' };

    let width = 0;
    let height = 0;
    let smoothedScore = stateRef.current.runningScore;
    let cameraY = 0;
    let sprocketOffset = 0;

    // Offscreen cache for static dark theater backdrop + blurred beam cone
    const beamCache = document.createElement('canvas');
    const beamCtx = beamCache.getContext('2d');
    let cachedKey = '';

    const rebuildBeamCache = (
      w: number,
      h: number,
      key: string,
      curPhase: GamePhase,
      isArchival: boolean,
      depthRatio: number
    ) => {
      if (!beamCtx) return;
      cachedKey = key;
      beamCache.width = w;
      beamCache.height = h;

      // Progressive chiaroscuro warmth as player descends into deeper cinema strata
      const bgGrad = beamCtx.createLinearGradient(0, 0, 0, h);
      if (isArchival || depthRatio > 0.7) {
        bgGrad.addColorStop(0, '#0B0A0D');
        bgGrad.addColorStop(0.5, '#110E0B');
        bgGrad.addColorStop(1, '#1A1309');
      } else if (depthRatio > 0.35) {
        bgGrad.addColorStop(0, '#0A0B0F');
        bgGrad.addColorStop(0.55, '#0F0F16');
        bgGrad.addColorStop(1, '#151218');
      } else {
        bgGrad.addColorStop(0, '#0A0A0D');
        bgGrad.addColorStop(0.55, '#0D0E13');
        bgGrad.addColorStop(1, '#101016');
      }
      beamCtx.fillStyle = bgGrad;
      beamCtx.fillRect(0, 0, w, h);

      const beamTopX = w * 0.5;
      const beamTopY = -36;
      const spread = Math.min(w * 0.56, 560);
      const baseAlpha = isArchival ? 0.14 : curPhase === 'playing' || curPhase === 'countdown' ? 0.105 : 0.085;

      beamCtx.save();
      beamCtx.filter = 'blur(26px)';
      const coneGrad = beamCtx.createLinearGradient(beamTopX, 0, beamTopX, h * 0.92);
      coneGrad.addColorStop(0, `rgba(226, 168, 59, ${baseAlpha * 1.35})`);
      coneGrad.addColorStop(0.45, `rgba(226, 168, 59, ${baseAlpha * 0.45})`);
      coneGrad.addColorStop(1, 'rgba(226, 168, 59, 0)');

      beamCtx.fillStyle = coneGrad;
      beamCtx.beginPath();
      beamCtx.moveTo(beamTopX - 36, beamTopY);
      beamCtx.lineTo(beamTopX + 36, beamTopY);
      beamCtx.lineTo(beamTopX + spread, h * 0.96);
      beamCtx.lineTo(beamTopX - spread, h * 0.96);
      beamCtx.closePath();
      beamCtx.fill();
      beamCtx.restore();

      const lensBloom = beamCtx.createRadialGradient(beamTopX, 6, 4, beamTopX, 36, Math.min(w * 0.42, 380));
      lensBloom.addColorStop(0, `rgba(243, 224, 178, ${isArchival ? 0.15 : 0.09})`);
      lensBloom.addColorStop(0.45, `rgba(226, 168, 59, ${isArchival ? 0.06 : 0.035})`);
      lensBloom.addColorStop(1, 'rgba(226, 168, 59, 0)');
      beamCtx.fillStyle = lensBloom;
      beamCtx.fillRect(0, 0, w, h * 0.65);
    };

    const drawArtifact = (a: WorldArtifact, px: number, py: number, now: number) => {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(a.rot);
      ctx.globalAlpha = a.alpha;

      if (a.kind === 'reel') {
        const r = a.size;
        ctx.strokeStyle = '#E2A83B';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#96938B';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.76, 0, Math.PI * 2);
        ctx.stroke();

        for (let k = 0; k < 5; k++) {
          const ang = (k * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.arc(Math.cos(ang) * r * 0.46, Math.sin(ang) * r * 0.46, r * 0.16, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#E2A83B';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      } else if (a.kind === 'clapper') {
        const s = a.size;
        ctx.strokeStyle = '#E2A83B';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(-s * 0.75, -s * 0.3, s * 1.5, s * 1.0);
        // Open clap top bar
        ctx.save();
        ctx.translate(-s * 0.75, -s * 0.3);
        ctx.rotate(-0.24 + Math.sin(now * 0.001 + a.phase) * 0.05);
        ctx.strokeRect(0, -s * 0.24, s * 1.5, s * 0.24);
        for (let d = 0; d < 4; d++) {
          ctx.fillStyle = 'rgba(226, 168, 59, 0.35)';
          ctx.fillRect(d * s * 0.38 + 4, -s * 0.24, s * 0.16, s * 0.24);
        }
        ctx.restore();
      } else if (a.kind === 'ticket') {
        const w = a.size * 1.6;
        const h = a.size * 0.85;
        ctx.strokeStyle = '#F3EFE6';
        ctx.lineWidth = 1;
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        ctx.strokeStyle = 'rgba(226, 168, 59, 0.6)';
        ctx.beginPath();
        ctx.moveTo(-w * 0.15, -h / 2);
        ctx.lineTo(-w * 0.15, h / 2);
        ctx.stroke();
      } else {
        // Golden Banisa Aperture Ring
        const r = a.size;
        ctx.strokeStyle = '#E2A83B';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([4, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(-r * 1.2, 0);
        ctx.lineTo(r * 1.2, 0);
        ctx.moveTo(0, -r * 1.2);
        ctx.lineTo(0, r * 1.2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawFilmRibbon = (ribbon: FilmRibbon, screenY: number, now: number) => {
      if (screenY < -140 || screenY > height + 140) return;
      const filmH = 26;
      const stepX = 28;
      const scroll = (now * 0.001 * ribbon.speed) % stepX;

      ctx.save();
      ctx.globalAlpha = ribbon.alpha;
      ctx.strokeStyle = '#E2A83B';
      ctx.lineWidth = 1;

      // Top & bottom celluloid edges
      for (const edgeOffset of [-filmH / 2, filmH / 2]) {
        ctx.beginPath();
        for (let x = 0; x <= width; x += 24) {
          const y =
            screenY +
            edgeOffset +
            Math.sin(x * ribbon.freq + ribbon.phase + now * 0.0005) * ribbon.amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Vertical frame separators & tiny sprocket boxes along ribbon
      for (let x = -stepX + scroll; x < width + stepX; x += stepX) {
        const cy =
          screenY + Math.sin(x * ribbon.freq + ribbon.phase + now * 0.0005) * ribbon.amp;
        ctx.strokeStyle = 'rgba(226, 168, 59, 0.55)';
        ctx.beginPath();
        ctx.moveTo(x, cy - filmH / 2);
        ctx.lineTo(x, cy + filmH / 2);
        ctx.stroke();

        ctx.fillStyle = 'rgba(226, 168, 59, 0.45)';
        ctx.fillRect(x + 8, cy - filmH / 2 + 2.5, 6, 3);
        ctx.fillRect(x + 8, cy + filmH / 2 - 5.5, 6, 3);
      }

      ctx.restore();
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      cachedKey = '';
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawTime = 0;

    const drawFrame = (now: number) => {
      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
      if (lastDrawTime !== 0 && now - lastDrawTime < 41) {
        return;
      }
      lastDrawTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const {
        phase: curPhase,
        runningScore: targetScore,
        roundNumber: curRound,
        archivalCut: isArchival,
        isUrgent: urgentNow,
      } = stateRef.current;

      // Smoothly ease pointer sway
      pointerRef.current.x += (pointerRef.current.targetX - pointerRef.current.x) * Math.min(1, dt * 4);
      pointerRef.current.y += (pointerRef.current.targetY - pointerRef.current.y) * Math.min(1, dt * 4);

      // Continuous world camera target across phases, reels, and score depth
      const targetWorldY =
        curPhase === 'title'
          ? 0
          : curPhase === 'countdown'
          ? 180
          : curPhase === 'summary'
          ? 600 + (targetScore / 7000) * 1650
          : 260 + (curRound - 1) * 130 + (targetScore / 7000) * 1300;

      const prevCameraY = cameraY;
      cameraY += (targetWorldY - cameraY) * Math.min(1, dt * 2.8);
      const cameraVel = Math.abs(cameraY - prevCameraY) / Math.max(dt, 0.001);

      smoothedScore += (targetScore - smoothedScore) * Math.min(1, dt * 4.5);

      if (!prefersReducedMotion) {
        const baseSpeed =
          curPhase === 'countdown' ? 54 : curPhase === 'playing' ? 20 : curPhase === 'reveal' ? 32 : 8;
        sprocketOffset = (sprocketOffset + dt * (baseSpeed + Math.min(140, cameraVel * 0.18))) % 44;
      }

      // Consume any pending answer lock-in burst
      if (pendingBurstRef.current) {
        const b = pendingBurstRef.current;
        pendingBurstRef.current = null;
        if (!prefersReducedMotion && b.intensity > 0) {
          shockwave = {
            active: true,
            radius: 36,
            maxRadius: Math.min(width, height) * (0.45 + b.intensity * 0.35),
            alpha: 0.45 + b.intensity * 0.3,
            color: b.color,
          };
          const count = Math.round(14 + b.intensity * 18);
          for (let i = 0; i < sparks.length; i++) {
            if (i >= count) {
              sparks[i].active = false;
              continue;
            }
            const ang = (i / count) * Math.PI * 2 + (now % 100) * 0.01;
            const speed = 130 + ((i * 37) % 190) * (0.6 + b.intensity * 0.6);
            sparks[i].active = true;
            sparks[i].x = width * 0.5;
            sparks[i].y = height * 0.48;
            sparks[i].vx = Math.cos(ang) * speed;
            sparks[i].vy = Math.sin(ang) * speed - 30;
            sparks[i].r = 1.6 + (i % 3) * 0.9;
            sparks[i].life = 0;
            sparks[i].maxLife = 0.65 + (i % 4) * 0.14;
            sparks[i].color = b.color;
          }
        }
      }

      const depthRatio = Math.min(1, smoothedScore / 7000);
      const depthBand = depthRatio > 0.7 ? 2 : depthRatio > 0.35 ? 1 : 0;
      const nextKey = `${width}x${height}-${curPhase}-${isArchival ? 1 : 0}-${depthBand}`;
      if (nextKey !== cachedKey) {
        rebuildBeamCache(width, height, nextKey, curPhase, isArchival, depthRatio);
      }

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(beamCache, 0, 0);

      // Interactive cursor-reactive secondary sweeping spotlight cone (subtle & liquid smooth)
      const swayX = (pointerRef.current.x - 0.5) * Math.min(width * 0.22, 180) + Math.sin(now * 0.00045) * 38;
      ctx.save();
      const swayGrad = ctx.createLinearGradient(width * 0.5, 0, width * 0.5 + swayX, height * 0.85);
      swayGrad.addColorStop(0, `rgba(243, 224, 178, ${isArchival ? 0.075 : 0.045})`);
      swayGrad.addColorStop(1, 'rgba(243, 224, 178, 0)');
      ctx.fillStyle = swayGrad;
      ctx.beginPath();
      ctx.moveTo(width * 0.5 - 18, -10);
      ctx.lineTo(width * 0.5 + 18, -10);
      ctx.lineTo(width * 0.5 + swayX + 190, height * 0.9);
      ctx.lineTo(width * 0.5 + swayX - 190, height * 0.9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Marquee Canopy Bulbs near Title / Foyer (scrolls upward out of frame as you descend!)
      const marqueeScreenY = 74 - cameraY * 0.85;
      if (marqueeScreenY > -40 && marqueeScreenY < height) {
        const bulbCount = width >= 760 ? 15 : 9;
        const spanW = Math.min(width * 0.64, 640);
        const startX = (width - spanW) / 2;
        const chaseStep = Math.floor(now / 320) % 3;
        for (let b = 0; b < bulbCount; b++) {
          const bx = startX + (b / (bulbCount - 1)) * spanW;
          const lit = b % 3 === chaseStep;
          ctx.fillStyle = lit ? 'rgba(226, 168, 59, 0.34)' : 'rgba(226, 168, 59, 0.09)';
          ctx.beginPath();
          ctx.arc(bx, marqueeScreenY, lit ? 2.4 : 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Flowing 35mm Celluloid Film Ribbons across parallax bands
      for (let i = 0; i < ribbons.length; i++) {
        const rb = ribbons[i];
        const sy = rb.worldY - cameraY * rb.parallax;
        drawFilmRibbon(rb, sy, now);
      }

      // Floating Cinema Artifacts (reels, clappers, FDFS tickets, golden apertures) along outer flanks
      for (let i = 0; i < artifacts.length; i++) {
        const a = artifacts[i];
        if (!prefersReducedMotion) {
          a.rot += a.rotSpeed * dt;
          a.xRatio += a.speedX * 60 * dt;
          if (a.xRatio < 0.05) a.xRatio = 0.22;
          if (a.xRatio > 0.95) a.xRatio = 0.78;
        }
        const bob = Math.sin(now * 0.0011 + a.phase) * 9;
        const sy = a.worldY - cameraY * a.parallax + bob;
        if (sy > -90 && sy < height + 90) {
          // On narrower viewports keep artifacts near far left/right margins
          if (width >= 680 || a.kind === 'ticket' || a.kind === 'aperture') {
            drawArtifact(a, a.xRatio * width, sy, now);
          }
        }
      }

      // Drifting golden dust motes & rising nitrate embers
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!prefersReducedMotion) {
          const speedMul = urgentNow ? 1.8 : 1;
          m.x += m.vx + Math.sin(now * 0.0005 + m.phase) * 0.00004;
          m.y += m.vy * speedMul;
          if (m.y > 1.02) {
            m.y = -0.02;
            m.x = 0.16 + ((i * 137) % 680) / 1000;
          } else if (m.y < -0.02) {
            m.y = 1.02;
            m.x = 0.16 + ((i * 179) % 680) / 1000;
          }
          if (m.x < 0.06) m.x = 0.94;
          if (m.x > 0.94) m.x = 0.06;
        }

        const px = m.x * width;
        const py = m.y * height;
        const distFromCenter = Math.abs(m.x - 0.5) * 2;
        const beamMask = m.isEmber ? 0.65 : Math.max(0.14, 1 - distFromCenter * 1.12);
        const shimmer = 0.72 + 0.28 * Math.sin(now * 0.0022 + m.phase);

        ctx.fillStyle = m.isEmber
          ? `rgba(226, 168, 59, ${m.alpha * 1.25 * shimmer})`
          : `rgba(243, 224, 178, ${m.alpha * beamMask * shimmer})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Kinetic Tier Shockwave & Burst Sparks on Answer Lock-In
      if (shockwave.active) {
        shockwave.radius += dt * 520;
        shockwave.alpha -= dt * 0.95;
        if (shockwave.alpha <= 0 || shockwave.radius >= shockwave.maxRadius) {
          shockwave.active = false;
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, shockwave.alpha);
          ctx.strokeStyle = shockwave.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(width * 0.5, height * 0.48, shockwave.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!s.active) continue;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt; // subtle gravity arc
        s.vx *= 0.97;
        const a = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = a * 0.85;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 35mm Film Strip Sprocket Rails along left & right edges (desktop & tablet)
      if (width >= 760) {
        const railWidth = width >= 1120 ? 32 : 22;
        const holeW = width >= 1120 ? 11 : 8;
        const holeH = 17;
        const step = 44;

        ctx.fillStyle = 'rgba(16, 16, 20, 0.84)';
        ctx.fillRect(0, 0, railWidth, height);
        ctx.fillRect(width - railWidth, 0, railWidth, height);

        ctx.strokeStyle = 'rgba(40, 40, 48, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(railWidth, 0);
        ctx.lineTo(railWidth, height);
        ctx.moveTo(width - railWidth, 0);
        ctx.lineTo(width - railWidth, height);
        ctx.stroke();

        ctx.fillStyle = '#070709';
        ctx.strokeStyle = urgentNow ? 'rgba(200, 75, 75, 0.25)' : 'rgba(226, 168, 59, 0.14)';
        for (let y = -step + sprocketOffset; y < height + step; y += step) {
          const lx = (railWidth - holeW) / 2;
          const rx = width - railWidth + (railWidth - holeW) / 2;

          ctx.beginPath();
          ctx.roundRect(lx, y, holeW, holeH, 3);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.roundRect(rx, y, holeW, holeH, 3);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Urgent perimeter glow handled in PlayScreen + canvas vignette below

      // Subtle urgent perimeter pulse in last 5s of a round
      if (urgentNow && curPhase === 'playing') {
        const pulse = 0.04 + 0.03 * Math.sin(now * 0.01);
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.3,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        vig.addColorStop(0, 'rgba(200, 75, 75, 0)');
        vig.addColorStop(1, `rgba(200, 75, 75, ${pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // Bottom theater glow
      const floorGrad = ctx.createLinearGradient(0, height - 110, 0, height);
      floorGrad.addColorStop(0, 'rgba(14, 14, 17, 0)');
      floorGrad.addColorStop(
        1,
        curRound >= 5 || isArchival ? 'rgba(226, 168, 59, 0.055)' : 'rgba(14, 14, 17, 0.52)'
      );
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, height - 110, width, 110);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="cinema-backdrop-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
