// ------------------------------------------------------------------------------------------------
// DRUM ECHO (TAMBURO): magnetic-drum echo, like the Italian drum units of the 1960s. Audio engine
// only, no graphics.
//
// A drum spins past one record head and four playback heads at equal distances from each other:
// the repeats arrive at T, 2T, 3T, 4T. Compared with tape the sound is darker and softer: no tape
// wow, only a slight motor wobble, very little hiss. The SWELL feeds the sum of all four heads back
// into the drum: the repeats stack on top of each other and the tail "blooms", growing before it dies.
//
// How it plugs into Volante (not wired yet, see src/modules/effects/echo/drum-echo/NOTES.md), like R-ECHO:
//   const drum = createDrumEcho(ac);               one shared drum
//   instrument.send.connect(drum.input);          each instrument has its own send knob
//   drum.output.connect(masterInput);             the return enters before compressor and limiter
//
// Parameters: all between 0 and 1, except the heads `h1`…`h4` (on / off).
// The values are the ones saved in the program (bank): drum.toJSON() / drum.setAll(obj).
//
// Signal path:
//   input → drive (preamp saturation) → record head
//   → four playback heads (DelayNode at T, 2T, 3T, 4T)
//   → REPEATS: the heads that are on → high-pass, low-pass (TONE), saturation → record head
//   → SWELL: all four heads → two low-passes → same saturation → record head
//   → output: low-pass (TONE), bass warmth, level, stereo width
// The motor wobble moves the time of all the heads together, in proportion to their delay.
// ------------------------------------------------------------------------------------------------

import { curve, slope } from "../../common/saturation.js";
import { noiseBuf } from "../../common/noise.js";
import { activityGate } from "../../common/gate.js";
import { t } from "../../../../i18n/index.js";

/** Initial values: also what a program gets when it has no saved drum. */
export const DEFAULTS = Object.freeze({
  h1: true,
  h2: false,
  h3: true,
  h4: false,
  speed: 0.5,
  repeat: 0.4,
  swell: 0,
  level: 0.7,
  drive: 0.3,
  tone: 0.4,
  wobble: 0.3,
  width: 0.5,
});

/** Keys of the four playback heads. */
export const HEADS = ["h1", "h2", "h3", "h4"];

const T_MAX = 0.3,
  T_MIN = 0.075; // head 1 time, from a slow drum to a fast drum

/** Head 1 time in seconds for a SPEED position (0 slow, 1 fast). */
export const headTime = (speed) => T_MAX * Math.pow(T_MIN / T_MAX, speed);
/** SPEED position that gives a given head 1 time (used by TAP). */
export const speedFor = (sec) =>
  Math.log(Math.min(T_MAX, Math.max(T_MIN, sec)) / T_MAX) / Math.log(T_MIN / T_MAX);

/** Gain of one repeat loop: gentle up to half, above 85% it feeds itself. */
export const loopGain = (repeat) =>
  repeat < 0.85 ? 0.92 * Math.pow(repeat / 0.85, 1.6) : 0.92 + ((repeat - 0.85) / 0.15) * 0.23;

/**
 * Gain of the SWELL loop: it fills the space that the REPEATS leave below 0.97, so with SWELL at
 * maximum the tail grows but does not start on its own (only the REPEATS can do that).
 */
export const swellGain = (swell, repeat) => swell * 0.9 * Math.max(0, 0.97 - loopGain(repeat));

/** Audible repeats (down to −30 dB), as text: "1×" … "∞". */
export function repeatsText(repeat) {
  const g = loopGain(repeat);
  if (g >= 0.92) return "∞";
  return Math.max(1, Math.min(99, Math.ceil(Math.log(0.03) / Math.log(Math.max(g, 0.001))))) + "×";
}

/** Short description of the heads that are on, for example "T1+3", in the chosen language. */
export function describeHeads(p) {
  const on = [1, 2, 3, 4].filter((i) => p["h" + i]);
  return on.length ? "T" + on.join("+") : t("effects.drumEcho.noHeads");
}

const driveK = (p) => 0.8 + p.drive * 5;
const SAT_K = 1.6; // fixed saturation of the loop: the drum saturates little and softly

/** Low-pass frequency for a TONE position (0 dark, 1 bright). */
const toneHz = (tone, lo, hi) => lo * Math.pow(hi / lo, tone);

/**
 * Creates a DRUM ECHO (TAMBURO) in the audio context `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] initial parameters (missing ones take DEFAULTS)
 * @returns the drum: { input, output, analyser, params, set, setAll, toJSON, headTimes, tap, dispose }
 */
export function createDrumEcho(ac, initial) {
  const clean = (k, v) => (HEADS.includes(k) ? !!v : Math.min(1, Math.max(0, +v || 0)));
  const p = {};
  for (const k in DEFAULTS) p[k] = clean(k, initial && k in initial ? initial[k] : DEFAULTS[k]);
  const g = () => ac.createGain();
  const f = (type, fr, q) => {
    const x = ac.createBiquadFilter();
    x.type = type;
    x.frequency.value = fr;
    if (q != null) x.Q.value = q;
    return x;
  };
  const sources = [];

  // input and preamp drive
  const input = g(),
    pre = ac.createWaveShaper(),
    preOut = g();
  pre.oversample = "2x";
  input.connect(pre);
  pre.connect(preOut);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  preOut.connect(analyser);

  // drum: record head and four playback heads, spread across the stereo field
  const rec = g();
  preOut.connect(rec);
  const d = [0, 1, 2, 3].map(() => ac.createDelay(2)),
    h = [0, 1, 2, 3].map(() => g());
  const pan = [0, 1, 2, 3].map(() => ac.createStereoPanner());
  const heads = g(),
    all = g(),
    st = g();
  d.forEach((x, i) => {
    rec.connect(x);
    x.connect(h[i]);
    x.connect(all);
    h[i].connect(heads);
    h[i].connect(pan[i]);
    pan[i].connect(st);
  });

  // repeat loop (only the heads that are on) and swell loop (all the heads)
  const loop = g(),
    sat = ac.createWaveShaper();
  sat.curve = curve(SAT_K);
  const fbHP = f("highpass", 90, 0.5),
    fbLP = f("lowpass", 3000, 0.5),
    fb = g();
  heads.connect(fbHP);
  fbHP.connect(fbLP);
  fbLP.connect(fb);
  fb.connect(loop);
  // the swell feeds back the sum of the four heads: each repeat adds to the previous ones and the
  // tail grows slowly (the slow attack) before it dies. Two gentle low-passes round it off, so the
  // hit comes back softer and the tail blooms instead of banging.
  const swLP = f("lowpass", 1800, 0.5),
    swLP2 = f("lowpass", 2600, 0.5),
    sw = g();
  all.connect(swLP);
  swLP.connect(swLP2);
  swLP2.connect(sw);
  sw.connect(loop);
  loop.connect(sat);
  sat.connect(rec);

  // drum output: darker than tape, a little bass warmth
  const outLP = f("lowpass", 5000, 0.4),
    warm = f("lowshelf", 250),
    ev = g();
  warm.gain.value = 2;
  st.connect(outLP);
  outLP.connect(warm);
  warm.connect(ev);
  const sp = ac.createChannelSplitter(2),
    mg = ac.createChannelMerger(2),
    haas = ac.createDelay(0.05);
  ev.connect(sp);
  sp.connect(mg, 0, 0);
  sp.connect(haas, 1);
  haas.connect(mg, 0, 1);
  const output = g();
  mg.connect(output);

  // very little hiss, dark, only while there is sound in the drum (input or tail)
  const nz = ac.createBufferSource();
  nz.buffer = noiseBuf(ac, 3);
  nz.loop = true;
  const hiss = g(),
    hbp = f("bandpass", 3000, 0.5),
    hissGate = activityGate(ac, [preOut, all]);
  nz.connect(hbp);
  hbp.connect(hiss);
  hiss.connect(hissGate);
  hissGate.connect(outLP);
  sources.push(nz);

  // motor wobble: a slow wave plus random drift, the same for all the heads
  const motO = ac.createOscillator();
  motO.frequency.value = 0.9;
  const dr = ac.createBufferSource();
  dr.buffer = noiseBuf(ac, 4);
  dr.loop = true;
  const drLP = f("lowpass", 0.8, 0.5);
  dr.connect(drLP);
  const mo = [0, 1, 2, 3].map(() => g()),
    md = [0, 1, 2, 3].map(() => g());
  d.forEach((x, i) => {
    motO.connect(mo[i]);
    mo[i].connect(x.delayTime);
    drLP.connect(md[i]);
    md[i].connect(x.delayTime);
  });
  sources.push(motO, dr);
  sources.forEach((s) => s.start());

  let lastDrive = null,
    started = false;
  function apply() {
    const first = !started;
    started = true;
    const t = ac.currentTime,
      T = headTime(p.speed);
    const tc = first ? 0 : 0.25; // 0.25 s of motor inertia: when the speed changes, the pitch glides
    // the first time values are set immediately, later they move with a little smoothing
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    const on = HEADS.map((k) => (p[k] ? 1 : 0)),
      nh = on[0] + on[1] + on[2] + on[3],
      norm = nh ? 1 / Math.sqrt(nh) : 0;
    if (lastDrive !== p.drive) {
      lastDrive = p.drive;
      pre.curve = curve(driveK(p));
    }
    to(preOut.gain, 1 / Math.sqrt(slope(driveK(p))), 0.02);
    d.forEach((x, i) => {
      const dt = T * (i + 1);
      if (tc) x.delayTime.setTargetAtTime(dt, t, tc);
      else x.delayTime.setValueAtTime(dt, t);
      to(h[i].gain, on[i] * norm, 0.03);
      to(pan[i].pan, (i - 1.5) * 0.5 * p.width, 0.05);
      to(mo[i].gain, dt * 0.004 * p.wobble, 0.05);
      to(md[i].gain, dt * 0.012 * p.wobble, 0.05);
    });
    to(haas.delayTime, p.width * 0.012, 0.05);
    // the gains account for the slope of the saturation and the number of heads on:
    // one full loop is worth loopGain(repeat) whatever the combination
    const ks = slope(SAT_K);
    to(fb.gain, nh ? loopGain(p.repeat) / (ks * Math.sqrt(nh)) : 0, 0.03);
    to(sw.gain, nh ? swellGain(p.swell, p.repeat) / (ks * 4) : 0, 0.08);
    to(fbLP.frequency, toneHz(p.tone, 1400, 6000), 0.05);
    to(swLP.frequency, toneHz(p.tone, 900, 3500), 0.05);
    to(swLP2.frequency, toneHz(p.tone, 1300, 5000), 0.05);
    to(outLP.frequency, toneHz(p.tone, 1800, 9000), 0.05);
    to(ev.gain, nh ? p.level * 1.2 : 0, 0.03);
    to(hiss.gain, nh ? 0.004 * p.level : 0, 0.05);
  }

  apply();

  let taps = [];
  return {
    input,
    output,
    analyser,
    /** Current parameters (read-only: use set / setAll to change them). */
    get params() {
      return { ...p };
    },
    /** Changes one parameter. */
    set(k, v) {
      if (!(k in DEFAULTS)) return;
      p[k] = clean(k, v);
      apply();
    },
    /** Loads a program's parameters; missing ones go back to their initial values. */
    setAll(obj) {
      for (const k in DEFAULTS) p[k] = clean(k, obj && k in obj ? obj[k] : DEFAULTS[k]);
      apply();
    },
    /** Parameters to save in the program. */
    toJSON() {
      return { ...p };
    },
    /** Head times in seconds for the four heads: T, 2T, 3T, 4T. */
    headTimes() {
      const T = headTime(p.speed);
      return [1, 2, 3, 4].map((k) => T * k);
    },
    /** One TAP hit: from the second hit on, sets SPEED. Returns the head 1 time, or null. */
    tap(now = performance.now() / 1000) {
      taps = taps.filter((x) => now - x < 2);
      taps.push(now);
      if (taps.length < 2) return null;
      let dt = taps[taps.length - 1] - taps[taps.length - 2];
      while (dt > T_MAX) dt /= 2;
      dt = Math.max(T_MIN, dt);
      p.speed = speedFor(dt);
      apply();
      return dt;
    },
    /** Stops everything and detaches the nodes. */
    dispose() {
      sources.forEach((s) => {
        try {
          s.stop();
        } catch (e) {}
      });
      input.disconnect();
      output.disconnect();
    },
  };
}
