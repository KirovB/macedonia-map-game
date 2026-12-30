// Original little tune in a Macedonian 7/8 beat (3+2+2), played with soft synth plucks. Respects the mute button.
import { sound } from '../../audio/soundEngine.js';

const N = (n) => 440 * 2 ** ((n - 69) / 12);
const LEAD = [
  [62, 0, 65, 67, 0, 69, 0], [70, 69, 67, 69, 0, 65, 0], [67, 0, 69, 67, 65, 64, 65], [62, 0, 0, 57, 0, 60, 0],
  [62, 0, 65, 67, 0, 69, 0], [72, 70, 69, 70, 0, 67, 0], [69, 67, 65, 64, 0, 65, 64], [62, 0, 0, 62, 0, 0, 0],
];
const BASS = [38, 43, 41, 45, 38, 46, 45, 38];

export function createMusic() {
  let timer = 0, next = 0, step = 0, lively = 0;
  function pluck(ctx, f, t, vol, len, type = 'triangle') {
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = f;
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(500, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(lp).connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + len + 0.02);
  }
  function tap(ctx, t, deep) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(deep ? 135 : 330, t); o.frequency.exponentialRampToValueAtTime(deep ? 55 : 190, t + 0.09);
    g.gain.setValueAtTime(deep ? 0.075 : 0.02, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.13);
  }
  function tick() {
    const ctx = sound.ensure();
    if (!ctx) { next = 0; return; }
    const beat = lively ? 0.135 : 0.158;
    if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.3) {
      const b = Math.floor(step / 7) % 8, i = step % 7, n = LEAD[b][i];
      if (n) pluck(ctx, N(n + 12), next, 0.026, 0.34);
      if (n && b >= 4 && i % 2 === 0) pluck(ctx, N(n + 7), next, 0.012, 0.3);
      if (i === 0 || i === 3 || i === 5) { pluck(ctx, N(BASS[b] + (i === 5 ? 7 : 0)), next, 0.05, 0.36, 'sine'); tap(ctx, next, i === 0); } else tap(ctx, next, false);
      next += beat; step++;
    }
  }
  return {
    start() { if (!timer) timer = setInterval(tick, 90); },
    lively(v) { lively = v; },
    stop() { clearInterval(timer); timer = 0; },
  };
}
