import { MutableRefObject, useEffect, useRef } from 'react';
import { GamePhase } from '../types/game';

export interface BackdropBurst {
  key: number;
  color: string;
  intensity: number; // 0 for Assam, 0.3..1.0 for Routine..Banisa
}

export interface LiveReelMotion {
  /** Live cumulative footage (0..7000) updated every animation frame during drops */
  footage: number;
  /** Instantaneous drop velocity normalized 0..1 (drives sprocket blur, speed lines, dust rush) */
  velocity: number;
  /** Active accent color (stays neutral warm brass during drop so tier isn't spoiled; switches on reveal!) */
  accentColor: string;
  /** True briefly during an Assam film jam rattle */
  jammed: boolean;
}

interface CinemaBackdropProps {
  phase: GamePhase;
  runningScore: number;
  roundNumber: number;
  archivalCut: boolean;
  isUrgent?: boolean;
  rareStreak?: number;
  burst?: BackdropBurst | null;
  liveReelRef?: MutableRefObject<LiveReelMotion>;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface SpeedStreak {
  x: number;
  y: number;
  len: number;
  speedMul: number;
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

interface StockPalette {
  bgTop: string;
  bgBottom: string;
  celluloidRail: string;
  frameTint: string;
  sprocketLight: string;
  edgeText: string;
  accent: string;
}

const REEL_MILESTONES = [
  { footage: 0, label: '0000 FT · FILM LEADER', color: '#C8C2B6' },
  { footage: 1000, label: '1,000 FT · MATINEE REEL', color: '#9DA4B0' },
  { footage: 2500, label: '2,500 FT · FDFS CINEPHILE', color: '#4FB4CC' },
  { footage: 4000, label: '4,000 FT · CULT ARCHIVE', color: '#F08A32' },
  { footage: 5500, label: '5,500 FT · BANISA VAULT', color: '#F2BC4E' },
  { footage: 7000, label: '7,000 FT · FULL FEATURE PRINT', color: '#F7F2E6' },
];

function getStockPalette(footage: number, archival: boolean): StockPalette {
  if (archival || footage >= 5000) {
    // Glowing Golden Nitrate Vault
    return {
      bgTop: '#0B0907',
      bgBottom: '#181108',
      celluloidRail: '#261E14',
      frameTint: 'rgba(235, 178, 66, 0.13)',
      sprocketLight: 'rgba(246, 214, 140, 0.34)',
      edgeText: 'rgba(242, 188, 78, 0.56)',
      accent: '#E2A83B',
    };
  }
  if (footage >= 3200) {
    // Warm Cult Amber Eastmancolor Stock
    return {
      bgTop: '#0B090C',
      bgBottom: '#1A110C',
      celluloidRail: '#241B17',
      frameTint: 'rgba(222, 122, 34, 0.115)',
      sprocketLight: 'rgba(240, 170, 108, 0.3)',
      edgeText: 'rgba(240, 138, 50, 0.52)',
      accent: '#DE7A22',
    };
  }
  if (footage >= 1400) {
    // Cool Cinephile Tungsten Kodachrome Stock
    return {
      bgTop: '#080B10',
      bgBottom: '#0F1821',
      celluloidRail: '#18212A',
      frameTint: 'rgba(60, 145, 166, 0.115)',
      sprocketLight: 'rgba(144, 212, 228, 0.28)',
      edgeText: 'rgba(92, 186, 208, 0.52)',
      accent: '#3C91A6',
    };
  }
  // Classic Warm-Silver 35mm Matinee Leader
  return {
    bgTop: '#09090C',
    bgBottom: '#131217',
    celluloidRail: '#1F1E24',
    frameTint: 'rgba(235, 224, 198, 0.085)',
    sprocketLight: 'rgba(243, 232, 206, 0.24)',
    edgeText: 'rgba(226, 168, 59, 0.45)',
    accent: '#E2A83B',
  };
}

// Generous physical scale: 1 foot = 3.2px of moving 35mm celluloid film so every drop feels unmistakable!
const PX_PER_FOOT = 3.2;

export function CinemaBackdrop({
  phase,
  runningScore,
  roundNumber,
  archivalCut,
  isUrgent = false,
  rareStreak = 0,
  burst = null,
  liveReelRef,
}: CinemaBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    phase,
    runningScore,
    roundNumber,
    archivalCut,
    isUrgent,
    rareStreak,
  });
  const pendingBurstRef = useRef<BackdropBurst | null>(null);
  const lastBurstKeyRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = { phase, runningScore, roundNumber, archivalCut, isUrgent, rareStreak };
  }, [phase, runningScore, roundNumber, archivalCut, isUrgent, rareStreak]);

  useEffect(() => {
    if (burst && burst.key !== lastBurstKeyRef.current) {
      lastBurstKeyRef.current = burst.key;
      pendingBurstRef.current = burst;
    }
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const motes: DustMote[] = Array.from({ length: 48 }, (_, i) => ({
      x: 0.12 + ((i * 193) % 760) / 1000,
      y: ((i * 317) % 1000) / 1000,
      r: 0.9 + ((i * 17) % 8) * 0.18,
      vx: (((i * 29) % 10) - 5) * 0.000016,
      vy: 0.00002 + ((i * 13) % 7) * 0.000009,
      alpha: 0.12 + ((i * 23) % 10) * 0.022,
      phase: i * 0.7,
    }));

    const streaks: SpeedStreak[] = Array.from({ length: 34 }, (_, i) => ({
      x: 0.06 + ((i * 269) % 880) / 1000,
      y: ((i * 419) % 1000) / 1000,
      len: 34 + (i % 5) * 28,
      speedMul: 0.7 + (i % 4) * 0.28,
      alpha: 0.14 + (i % 4) * 0.07,
    }));

    const sparks: BurstSpark[] = Array.from({ length: 44 }, () => ({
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

    let shockwave = {
      active: false,
      radius: 0,
      maxRadius: 480,
      alpha: 0,
      color: '#E2A83B',
    };

    let width = 0;
    let height = 0;
    let smoothedFootage = stateRef.current.runningScore;
    let smoothedVel = 0;
    let idleScrollPx = 0;

    // Offscreen caches for heavy full-viewport gradients (rebuilt only on resize or palette shift)
    const staticBgCanvas = document.createElement('canvas');
    const staticBgCtx = staticBgCanvas.getContext('2d');
    const staticVigCanvas = document.createElement('canvas');
    const staticVigCtx = staticVigCanvas.getContext('2d');
    let cachedBgKey = '';

    const rebuildStaticLayers = (
      w: number,
      h: number,
      stripLeftVal: number,
      stripWVal: number,
      palette: StockPalette,
      hotStreakActive: boolean
    ) => {
      const key = `${w}x${h}:${palette.bgTop}:${hotStreakActive ? 1 : 0}`;
      if (key === cachedBgKey && staticBgCanvas.width === w && staticBgCanvas.height === h) {
        return;
      }
      cachedBgKey = key;

      staticBgCanvas.width = Math.max(1, w);
      staticBgCanvas.height = Math.max(1, h);
      if (staticBgCtx) {
        const bgGrad = staticBgCtx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, palette.bgTop);
        bgGrad.addColorStop(1, palette.bgBottom);
        staticBgCtx.fillStyle = bgGrad;
        staticBgCtx.fillRect(0, 0, w, h);

        const tableGlow = staticBgCtx.createRadialGradient(
          w * 0.5,
          h * 0.5,
          40,
          w * 0.5,
          h * 0.5,
          Math.max(stripWVal * 0.62, h * 0.52)
        );
        tableGlow.addColorStop(
          0,
          hotStreakActive ? 'rgba(235, 178, 66, 0.165)' : palette.frameTint
        );
        tableGlow.addColorStop(0.68, 'rgba(20, 19, 25, 0.55)');
        tableGlow.addColorStop(1, 'rgba(8, 8, 11, 0.92)');
        staticBgCtx.fillStyle = tableGlow;
        staticBgCtx.fillRect(stripLeftVal, 0, stripWVal, h);
      }

      staticVigCanvas.width = Math.max(1, w);
      staticVigCanvas.height = Math.max(1, h);
      if (staticVigCtx) {
        const topBottomVig = staticVigCtx.createLinearGradient(0, 0, 0, h);
        topBottomVig.addColorStop(0, 'rgba(7, 7, 10, 0.75)');
        topBottomVig.addColorStop(0.22, 'rgba(7, 7, 10, 0.14)');
        topBottomVig.addColorStop(0.78, 'rgba(7, 7, 10, 0.14)');
        topBottomVig.addColorStop(1, 'rgba(7, 7, 10, 0.78)');
        staticVigCtx.fillStyle = topBottomVig;
        staticVigCtx.fillRect(0, 0, w, h);
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      cachedBgKey = '';
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let idleTimerId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const scheduleNext = (activeFx: boolean) => {
      if (prefersReducedMotion || disposed) return;
      if (activeFx) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        idleTimerId = window.setTimeout(() => {
          if (!disposed) {
            rafId = window.requestAnimationFrame(drawFrame);
          }
        }, 70);
      }
    };

    const drawFrame = (now: number) => {
      if (disposed) return;

      const {
        phase: curPhase,
        runningScore: fallbackScore,
        archivalCut: isArchival,
        isUrgent: urgentNow,
        rareStreak: hotStreak,
      } = stateRef.current;

      const live = liveReelRef?.current;
      const isPlayingOrReveal = curPhase === 'playing' || curPhase === 'reveal';
      const activeVel = isPlayingOrReveal && live ? live.velocity : 0;
      const hasActiveFx =
        activeVel > 0.01 ||
        smoothedVel > 0.01 ||
        shockwave.active ||
        Boolean(pendingBurstRef.current) ||
        Boolean(isPlayingOrReveal && live?.jammed) ||
        (urgentNow && curPhase === 'playing') ||
        curPhase === 'countdown';

      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const targetFootage =
        isPlayingOrReveal && live ? live.footage : curPhase === 'title' ? 0 : fallbackScore;
      const targetVel = isPlayingOrReveal && live ? live.velocity : 0;
      const isJammed = Boolean(isPlayingOrReveal && live?.jammed);

      // Tight tracking during active drop so visual film velocity matches footage 1:1
      const followRate = targetVel > 0.01 ? 32 : 7;
      smoothedFootage += (targetFootage - smoothedFootage) * Math.min(1, dt * followRate);
      smoothedVel += (targetVel - smoothedVel) * Math.min(1, dt * 12);

      if (!prefersReducedMotion) {
        if (curPhase === 'title') {
          idleScrollPx += dt * 18;
        } else if (curPhase === 'countdown') {
          idleScrollPx += dt * 140;
        }
      }

      // Consume lock-in spark burst
      if (pendingBurstRef.current) {
        const b = pendingBurstRef.current;
        pendingBurstRef.current = null;
        if (!prefersReducedMotion && b.intensity > 0) {
          shockwave = {
            active: true,
            radius: 44,
            maxRadius: Math.min(width, height) * (0.48 + b.intensity * 0.36),
            alpha: 0.55 + b.intensity * 0.32,
            color: b.color,
          };
          const count = Math.round(18 + b.intensity * 24);
          for (let i = 0; i < sparks.length; i++) {
            if (i >= count) {
              sparks[i].active = false;
              continue;
            }
            const ang = (i / count) * Math.PI * 2 + (now % 100) * 0.01;
            const speed = 160 + ((i * 41) % 230) * (0.65 + b.intensity * 0.65);
            sparks[i].active = true;
            sparks[i].x = width * 0.5;
            sparks[i].y = height * 0.5;
            sparks[i].vx = Math.cos(ang) * speed;
            sparks[i].vy = Math.sin(ang) * speed - 20;
            sparks[i].r = 1.8 + (i % 3) * 1.1;
            sparks[i].life = 0;
            sparks[i].maxLife = 0.68 + (i % 4) * 0.14;
            sparks[i].color = b.color;
          }
        }
      }

      const palette = getStockPalette(smoothedFootage, isArchival);

      // Subtle jam vibration on Assam OR faint gate chatter in final 5 seconds
      const jamJitterX = isJammed && !prefersReducedMotion
        ? Math.sin(now * 0.09) * 6
        : urgentNow && curPhase === 'playing' && !prefersReducedMotion
        ? Math.sin(now * 0.065) * 1.15
        : 0;
      const urgentChatterY =
        urgentNow && curPhase === 'playing' && !prefersReducedMotion
          ? Math.cos(now * 0.08) * 0.9
          : 0;

      // 2. CRYSTAL-CLEAR BACKLIT 35MM FILM STRIP (Centered Hero Architecture)
      const isWide = width >= 900;
      const stripW = isWide
        ? Math.min(820, Math.max(660, width * 0.56))
        : width >= 600
        ? width - 28
        : width - 6;
      const baseStripLeft = (width - stripW) / 2;
      const stripLeft = baseStripLeft + jamJitterX;
      const stripRight = stripLeft + stripW;
      const railW = isWide ? 60 : width >= 540 ? 42 : 26;
      const apertureLeft = stripLeft + railW;
      const apertureRight = stripRight - railW;
      const apertureW = apertureRight - apertureLeft;

      // 1. DEEP THEATER SURROUND BACKDROP + TABLE GLOW (Cached offscreen)
      rebuildStaticLayers(width, height, baseStripLeft, stripW, palette, hotStreak >= 2);
      if (staticBgCanvas.width > 0) {
        ctx.drawImage(staticBgCanvas, 0, 0);
      }
      if (urgentChatterY !== 0) {
        ctx.fillStyle = palette.frameTint;
        ctx.fillRect(stripLeft, urgentChatterY, stripW, height);
      }

      const worldScrollPx =
        curPhase === 'title' || curPhase === 'countdown'
          ? idleScrollPx
          : smoothedFootage * PX_PER_FOOT;

      // Crisp outer celluloid edges with warm specular bevel
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(stripLeft, 0);
      ctx.lineTo(stripLeft, height);
      ctx.moveTo(stripRight, 0);
      ctx.lineTo(stripRight, height);
      ctx.stroke();

      // Solid smoked-celluloid sprocket edge rails (distinct contrast against theater & backlit frames!)
      ctx.fillStyle = palette.celluloidRail;
      ctx.fillRect(stripLeft, 0, railW, height);
      ctx.fillRect(apertureRight, 0, railW, height);

      // Subtle inner rail trim separating sprockets from the picture aperture
      ctx.strokeStyle = 'rgba(243, 239, 230, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(apertureLeft, 0);
      ctx.lineTo(apertureLeft, height);
      ctx.moveTo(apertureRight, 0);
      ctx.lineTo(apertureRight, height);
      ctx.stroke();

      // 3. LUMINOUS BACKLIT 35MM SPROCKET PERFORATIONS (Unmistakable moving film holes!)
      // Light shines THROUGH the sprocket holes from the projector lamp behind the film!
      const perfStep = isWide ? 48 : 38;
      const perfW = isWide ? 22 : width >= 540 ? 15 : 10;
      const basePerfH = isWide ? 24 : 18;
      const perfH = basePerfH + smoothedVel * 16;
      const perfOffset = -((worldScrollPx % perfStep) + perfStep) % perfStep;
      const lx = stripLeft + (railW - perfW) / 2;
      const rx = apertureRight + (railW - perfW) / 2;

      // Batch dark cut bevel shadows into one path
      ctx.fillStyle = '#070709';
      ctx.beginPath();
      for (let y = perfOffset - perfStep; y < height + perfStep; y += perfStep) {
        ctx.roundRect(lx - 1, y - 1, perfW + 2, perfH + 2, 4);
        ctx.roundRect(rx - 1, y - 1, perfW + 2, perfH + 2, 4);
      }
      ctx.fill();

      // Draw backlit sprocket holes cleanly without redundant save/restore overhead
      ctx.fillStyle = urgentNow ? 'rgba(220, 90, 90, 0.35)' : palette.sprocketLight;
      for (let y = perfOffset - perfStep; y < height + perfStep; y += perfStep) {
        const centerDist = Math.abs(y + perfH * 0.5 - height * 0.5) / (height * 0.58);
        const lampFalloff = Math.max(0.28, 1 - centerDist * 0.72);
        ctx.globalAlpha = lampFalloff * (0.78 + smoothedVel * 0.22);
        ctx.beginPath();
        ctx.roundRect(lx, y, perfW, perfH, 3);
        ctx.roundRect(rx, y, perfW, perfH, 3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. DISTINCT INDIVIDUAL 35MM PICTURE FRAMES SCROLLING UPWARD (4-perf = 192px pitch)
      const framePitch = perfStep * 4;
      const frameOffset = -((worldScrollPx % framePitch) + framePitch) % framePitch;
      const firstFrameIdx = Math.floor(worldScrollPx / framePitch) - 1;
      const barH = 14;

      for (
        let y = frameOffset - framePitch, idx = firstFrameIdx;
        y < height + framePitch;
        y += framePitch, idx++
      ) {
        const frameTop = y + barH / 2;
        const frameInnerH = framePitch - barH;

        if (idx >= 0) {
          ctx.fillStyle = palette.frameTint;
          ctx.fillRect(apertureLeft + 6, frameTop + 4, apertureW - 12, frameInnerH - 8);

          // Crisp corner film-frame registration marks on every celluloid frame
          ctx.strokeStyle = 'rgba(243, 239, 230, 0.12)';
          ctx.lineWidth = 1;
          const m = 12;
          const c = 10;
          // Top-left & top-right ticks
          ctx.beginPath();
          ctx.moveTo(apertureLeft + m, frameTop + m + c);
          ctx.lineTo(apertureLeft + m, frameTop + m);
          ctx.lineTo(apertureLeft + m + c, frameTop + m);
          ctx.moveTo(apertureRight - m - c, frameTop + m);
          ctx.lineTo(apertureRight - m, frameTop + m);
          ctx.lineTo(apertureRight - m, frameTop + m + c);
          ctx.stroke();

          // Readable Eastman-style edge foot code on every frame so motion speed is unmistakable!
          const ftMark = Math.round((idx * framePitch) / PX_PER_FOOT);
          if (ftMark >= 0 && ftMark <= 7600) {
            ctx.save();
            ctx.font = '600 10px "JetBrains Mono", monospace';
            ctx.fillStyle = palette.edgeText;
            ctx.textAlign = 'left';
            ctx.fillText(
              `35MM  ${String(ftMark).padStart(4, '0')} FT`,
              apertureLeft + 18,
              frameTop + 20
            );
            if (isWide) {
              ctx.textAlign = 'right';
              ctx.fillText(
                `FRAME ${String(idx + 1).padStart(3, '0')}A`,
                apertureRight - 18,
                frameTop + 20
              );
            }
            ctx.restore();
          }
        }

        // Bold matte-black horizontal 35mm inter-frame divider bar
        ctx.fillStyle = '#07070A';
        ctx.fillRect(apertureLeft, y - barH / 2, apertureW, barH);
        ctx.strokeStyle = 'rgba(243, 239, 230, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(apertureLeft, y - barH / 2);
        ctx.lineTo(apertureRight, y - barH / 2);
        ctx.moveTo(apertureLeft, y + barH / 2);
        ctx.lineTo(apertureRight, y + barH / 2);
        ctx.stroke();
      }

      // 5. CLEAR MILESTONE SPLICE BANDS THAT SWEEP PAST AS YOU DROP DOWN THE 7,000 FT REEL
      if (curPhase !== 'title' && curPhase !== 'countdown') {
        const centerY = height * 0.5;
        for (const m of REEL_MILESTONES) {
          const sy = centerY + (m.footage - smoothedFootage) * PX_PER_FOOT;
          if (sy > -70 && sy < height + 70) {
            ctx.save();
            ctx.fillStyle = 'rgba(10, 10, 14, 0.72)';
            ctx.fillRect(apertureLeft, sy - 13, apertureW, 26);

            ctx.strokeStyle = `${m.color}B0`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([10, 6]);
            ctx.beginPath();
            ctx.moveTo(apertureLeft + 6, sy - 13);
            ctx.lineTo(apertureRight - 6, sy - 13);
            ctx.moveTo(apertureLeft + 6, sy + 13);
            ctx.lineTo(apertureRight - 6, sy + 13);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.fillStyle = m.color;
            ctx.textAlign = 'center';
            ctx.fillText(m.label, width * 0.5 + jamJitterX, sy + 4);
            ctx.restore();
          }
        }
      }

      // 6. HIGH-SPEED VERTICAL STREAKS (Scale clearly with live drop velocity!)
      if (!prefersReducedMotion && smoothedVel > 0.08) {
        ctx.save();
        for (let i = 0; i < streaks.length; i++) {
          const st = streaks[i];
          st.y -= dt * (0.55 + smoothedVel * 3.1) * st.speedMul;
          if (st.y < -0.18) {
            st.y = 1.15;
          }
          const sx = apertureLeft + st.x * apertureW;
          const sy = st.y * height;
          const streakLen = st.len * (0.5 + smoothedVel * 2.4);
          const alphaHex = Math.round(Math.min(0.7, st.alpha * smoothedVel * 2.1) * 255)
            .toString(16)
            .padStart(2, '0');
          const grad = ctx.createLinearGradient(sx, sy, sx, sy + streakLen);
          grad.addColorStop(0, 'rgba(243, 239, 230, 0)');
          grad.addColorStop(0.5, `#F3E2B8${alphaHex}`);
          grad.addColorStop(1, 'rgba(243, 239, 230, 0)');
          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.2 + smoothedVel * 1.3;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx, sy + streakLen);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 7. FLOATING PROJECTOR DUST MOTES (whipping upward with reel speed!)
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!prefersReducedMotion) {
          m.x += m.vx + Math.sin(now * 0.0005 + m.phase) * 0.00003;
          m.y += m.vy - smoothedVel * dt * (0.8 + (i % 5) * 0.22);
          if (m.y > 1.03) m.y = -0.02;
          else if (m.y < -0.03) m.y = 1.02;
          if (m.x < 0.06) m.x = 0.94;
          if (m.x > 0.94) m.x = 0.06;
        }
        const px = apertureLeft + m.x * apertureW;
        const py = m.y * height;
        const shimmer = 0.72 + 0.28 * Math.sin(now * 0.0022 + m.phase);
        ctx.fillStyle = `rgba(246, 226, 182, ${m.alpha * shimmer})`;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 8. LOCK-IN SHOCKWAVE & SPARK BURST (fires only when reel stops!)
      if (shockwave.active) {
        shockwave.radius += dt * 580;
        shockwave.alpha -= dt * 0.92;
        if (shockwave.alpha <= 0 || shockwave.radius >= shockwave.maxRadius) {
          shockwave.active = false;
        } else {
          ctx.save();
          ctx.globalAlpha = Math.max(0, shockwave.alpha);
          ctx.strokeStyle = shockwave.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(width * 0.5, height * 0.5, shockwave.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      let sparksAlive = false;
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!s.active) continue;
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.active = false;
          continue;
        }
        sparksAlive = true;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 125 * dt;
        s.vx *= 0.97;
        const a = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = a * 0.92;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 9. URGENT PERIMETER VIGNETTE (<5s left)
      if (urgentNow && curPhase === 'playing') {
        const pulse = 0.06 + 0.04 * Math.sin(now * 0.01);
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.28,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72
        );
        vig.addColorStop(0, 'rgba(200, 75, 75, 0)');
        vig.addColorStop(1, `rgba(200, 75, 75, ${pulse})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // Top & bottom cinema aperture shadow (cached offscreen) so center content pops with WCAG AA legibility
      if (staticVigCanvas.width > 0) {
        ctx.drawImage(staticVigCanvas, 0, 0);
      }

      scheduleNext(hasActiveFx || sparksAlive);
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      disposed = true;
      window.removeEventListener('resize', resize);
      window.clearTimeout(idleTimerId);
      window.cancelAnimationFrame(rafId);
    };
  }, [liveReelRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="cinema-backdrop-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
