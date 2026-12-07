// ------------------------------------------------------------------------------------------------
// Demo sounds synthesized offline (kick, snare, hats...) for pads without a sample.
// ------------------------------------------------------------------------------------------------

import { renderPad } from "./edit.js";
import { demoBufs } from "./samples.js";

/** Renders dur seconds of sound offline; fn(context) builds the sound. */
export function renderOffline(dur, fn) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    c = new C(1, Math.ceil(44100 * dur), 44100);
  fn(c);
  return c.startRendering();
}

/** White noise source of dur seconds, started at 0. */
export function noiseSource(c, dur) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  s.buffer = b;
  s.start(0);
  return s;
}

/** Gain with a 3 ms attack at t0 up to peak, then an exponential decay dec. */
export function envelopeGain(c, t0, peak, dec) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.003);
  g.gain.setTargetAtTime(0, t0 + 0.003, dec);
  return g;
}

/** A biquad filter of the given type, frequency and Q. */
export function biquad(c, type, f, q) {
  const b = c.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  if (q) b.Q.value = q;
  return b;
}

/** Connects the nodes one after the other and returns the last one. */
export const chain = (...n) => {
  for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]);
  return n[n.length - 1];
};

export const DEMO_GENERATORS = [
  [
    1.3,
    (c) => {
      const f = biquad(c, "lowpass", 7000);
      f.frequency.setValueAtTime(7000, 0);
      f.frequency.exponentialRampToValueAtTime(220, 0.5);
      chain(noiseSource(c, 1.3), f, envelopeGain(c, 0, 1, 0.12), c.destination);
      const o = c.createOscillator();
      o.frequency.setValueAtTime(150, 0);
      o.frequency.exponentialRampToValueAtTime(40, 0.25);
      chain(o, envelopeGain(c, 0, 0.9, 0.08), c.destination);
      o.start(0);
      chain(noiseSource(c, 1.3), biquad(c, "lowpass", 900), envelopeGain(c, 0.08, 0.28, 0.35), c.destination);
    },
  ],
  [
    2.4,
    (c) => {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = 780;
      const l = c.createOscillator();
      l.type = "triangle";
      l.frequency.value = 1 / 1.2;
      const lg = c.createGain();
      lg.gain.value = 190;
      chain(l, lg, o.frequency);
      const g = c.createGain();
      g.gain.value = 0.4;
      chain(o, biquad(c, "lowpass", 2600), g, c.destination);
      o.start(0);
      l.start(0);
    },
  ],
  [
    1.8,
    (c) => {
      const bp = biquad(c, "bandpass", 3200, 6);
      bp.frequency.setValueAtTime(3200, 0);
      bp.frequency.linearRampToValueAtTime(2200, 1.6);
      const o = c.createOscillator();
      o.type = "square";
      o.frequency.setValueAtTime(1900, 0);
      o.frequency.linearRampToValueAtTime(1450, 1.5);
      const v = c.createOscillator();
      v.frequency.value = 23;
      const vg = c.createGain();
      vg.gain.value = 45;
      chain(v, vg, o.frequency);
      const og = c.createGain();
      og.gain.value = 0.12;
      const g = c.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.9, 0.08);
      g.gain.setValueAtTime(0.9, 1.2);
      g.gain.linearRampToValueAtTime(0, 1.75);
      chain(noiseSource(c, 1.8), bp, g);
      chain(o, og, g);
      g.connect(c.destination);
      o.start(0);
      v.start(0);
    },
  ],
  [
    0.8,
    (c) => {
      const o = c.createOscillator();
      o.frequency.setValueAtTime(110, 0);
      o.frequency.exponentialRampToValueAtTime(42, 0.3);
      chain(o, envelopeGain(c, 0, 1, 0.09), c.destination);
      o.start(0);
      chain(noiseSource(c, 0.8), biquad(c, "lowpass", 1200), envelopeGain(c, 0, 0.6, 0.03), c.destination);
      chain(
        noiseSource(c, 0.8),
        biquad(c, "bandpass", 3000, 3),
        envelopeGain(c, 0.13, 0.3, 0.02),
        c.destination,
      );
    },
  ],
  [
    1.6,
    (c) => {
      const am = c.createGain();
      am.gain.setValueAtTime(0, 0);
      for (let t = 0.2; t < 1.6; t += 0.04 + Math.random() * 0.06)
        am.gain.setValueAtTime(Math.random() * 0.55, t);
      chain(noiseSource(c, 1.6), biquad(c, "bandpass", 1700, 1.2), am, c.destination);
      const b = c.createOscillator();
      b.frequency.value = 1050;
      const bg = c.createGain();
      bg.gain.setValueAtTime(0, 0);
      bg.gain.setValueAtTime(0.3, 0.01);
      bg.gain.setValueAtTime(0, 0.16);
      chain(b, bg, c.destination);
      b.start(0);
    },
  ],
  [
    1.1,
    (c) => {
      [0, 0.48].forEach((t, k) => {
        chain(
          noiseSource(c, 1.1),
          biquad(c, "lowpass", k ? 520 : 420),
          envelopeGain(c, t, 0.9, 0.04),
          c.destination,
        );
        const o = c.createOscillator();
        o.frequency.setValueAtTime(130, 0);
        o.frequency.setValueAtTime(130, t);
        o.frequency.exponentialRampToValueAtTime(60, t + 0.1);
        chain(o, envelopeGain(c, t, 0.5, 0.04), c.destination);
        o.start(0);
        chain(
          noiseSource(c, 1.1),
          biquad(c, "highpass", 3000),
          envelopeGain(c, t + 0.05, 0.15, 0.03),
          c.destination,
        );
      });
    },
  ],
  [
    1.4,
    (c) => {
      chain(noiseSource(c, 1.4), biquad(c, "highpass", 2500), envelopeGain(c, 0, 0.9, 0.06), c.destination);
      for (let k = 0; k < 28; k++) {
        const t = Math.random() * Math.random() * 1.0,
          o = c.createOscillator();
        o.frequency.value = 2500 + Math.random() * 6000;
        chain(o, envelopeGain(c, t, 0.1 + Math.random() * 0.15, 0.03 + Math.random() * 0.08), c.destination);
        o.start(0);
      }
    },
  ],
  [
    2,
    (c) => {
      const g = c.createGain();
      g.gain.value = 0.5;
      const f = biquad(c, "lowpass", 320, 4);
      [45, 45.5].forEach((fr) => {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.value = fr;
        o.connect(f);
        o.start(0);
      });
      const l = c.createOscillator();
      l.frequency.value = 9;
      const lg = c.createGain();
      lg.gain.value = 0.3;
      chain(l, lg, g.gain);
      l.start(0);
      chain(noiseSource(c, 2), biquad(c, "lowpass", 200), f);
      f.connect(g);
      g.connect(c.destination);
    },
  ],
];

/** Synthesizes the 8 demo sounds and normalizes them; pads without a sample use them. */
export async function generateDemoSounds() {
  for (let i = 0; i < 8; i++) {
    try {
      const b = await renderOffline(DEMO_GENERATORS[i][0], DEMO_GENERATORS[i][1]);
      const d = b.getChannelData(0);
      let m = 0;
      for (let k = 0; k < d.length; k++) m = Math.max(m, Math.abs(d[k]));
      if (m > 0) for (let k = 0; k < d.length; k++) d[k] *= 0.9 / m;
      demoBufs[i] = b;
    } catch (e) {
      console.warn(e);
    }
  }
  renderPad();
}
