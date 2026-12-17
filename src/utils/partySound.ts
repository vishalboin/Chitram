import { TierId } from '../types/game';
import { ArenaPropTheme } from '../types/party';
import { isSoundMuted } from './sound';

let partyAudioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (isSoundMuted() || typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!partyAudioCtx) partyAudioCtx = new Ctx();
  if (partyAudioCtx.state === 'suspended') {
    partyAudioCtx.resume().catch(() => {});
  }
  return partyAudioCtx;
}

export function playPartyPassChime(
  tier: Exclude<TierId, 'assam'>,
  gainedLife: boolean
): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tactile clapperboard snap
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'square';
    snapOsc.frequency.setValueAtTime(340, now);
    snapOsc.frequency.exponentialRampToValueAtTime(88, now + 0.04);
    snapGain.gain.setValueAtTime(0.045, now);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    snapOsc.connect(snapGain);
    snapGain.connect(ctx.destination);
    snapOsc.start(now);
    snapOsc.stop(now + 0.05);

    const chordMap: Record<Exclude<TierId, 'assam'>, number[]> = {
      routine: [392, 493.88],
      cinephile: [440, 554.37],
      cult: [493.88, 659.25, 739.99],
      banisa: [523.25, 659.25, 783.99, 1046.5],
    };
    const notes = chordMap[tier];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + 0.02 + idx * 0.04;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.048, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });

    if (gainedLife) {
      [783.99, 987.77, 1174.66].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + 0.14 + idx * 0.055;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.055, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.32);
      });
    }
  } catch {
    // Silent fallback
  }
}

export function playPartyStagePulse(level: number, _propTheme?: ArenaPropTheme): void {
  try {
    const ctx = getCtx();
    if (!ctx || level <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    // Mechanical 35mm projector sprocket heat-click
    osc.type = 'triangle';
    const base = 210 + level * 70;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.65, now + 0.045);
    gain.gain.setValueAtTime(0.036, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // Silent fallback
  }
}

export function playPartyMeltdown(_propTheme?: ArenaPropTheme): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Deep theater sub-thump
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sawtooth';
    boom.frequency.setValueAtTime(145, now);
    boom.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    boomGain.gain.setValueAtTime(0.095, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + 0.38);

    // Celluloid snap crackles
    [0, 0.08].forEach((offset, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const t = now + offset;
      o.type = 'square';
      o.frequency.setValueAtTime(320 - idx * 45, t);
      o.frequency.exponentialRampToValueAtTime(75, t + 0.06);
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.08);
    });
  } catch {
    // Silent fallback
  }
}

export function playPartyVictoryFanfare(): void {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  } catch {
    // Silent fallback
  }
}
