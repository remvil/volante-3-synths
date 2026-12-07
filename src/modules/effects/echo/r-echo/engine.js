// ------------------------------------------------------------------------------------------------
// R-ECHO: three-head tape echo with a spring reverb. Audio engine only, no graphics.
//
// How it plugs into Volante (not wired yet, see src/modules/effects/echo/r-echo/NOTES.md):
//   const echo = createREcho(ac);                 one shared echo
//   instrument.send.connect(echo.input);          each instrument has its own ECHO knob
//   echo.output.connect(masterInput);             the return enters before compressor and limiter
//
// Parameters: all between 0 and 1, except `mode` (1–12), `ratio` ("reg" | "old") and `bypass`.
// The values are the ones saved in the program (bank): echo.toJSON() / echo.setAll(obj).
//
// Signal path:
//   input → level → drive (preamp saturation) → record point
//   → three heads (DelayNode at T, 2T, 3T, or "vintage" spacing)
//   → repeat loop: high-pass, low-pass, saturation → back to the record point
//   → echo output: wear (low-pass and dropouts), bass/treble, level, stereo width
//   → spring (ConvolverNode with a synthetic impulse response) → output level
// Wow, flutter and random drift move the delay time of each head in proportion to its delay.
// ------------------------------------------------------------------------------------------------

import { curve, slope } from "../../common/saturation.js";
import { noiseBuf } from "../../common/noise.js";
import { activityGate } from "../../common/gate.js";
import { t } from "../../../../i18n/index.js";

/** Active heads per mode: [T1, T2, T3, spring]. The order of modes 5–11 is a guess. */
export const MODES = [
  null,
  [1, 0, 0, 0],
  [0, 1, 0, 0],
  [0, 0, 1, 0],
  [0, 1, 1, 0],
  [1, 0, 0, 1],
  [0, 1, 0, 1],
  [0, 0, 1, 1],
  [1, 1, 0, 1],
  [0, 1, 1, 1],
  [1, 0, 1, 1],
  [1, 1, 1, 1],
  [0, 0, 0, 1],
];

/** Head spacing from the record head, in multiples of head 1. "old" is a guess. */
export const RATIOS = { reg: [1, 2, 3], old: [1, 1.86, 2.74] };

/** Initial values: also what a program gets when it has no saved echo. */
export const DEFAULTS = Object.freeze({
  mode: 4,
  ratio: "reg",
  bypass: false,
  inLvl: 0.5,
  outLvl: 0.8,
  drive: 0.3,
  sat: 0.4,
  width: 0.5,
  rate: 0.45,
  repeat: 0.45,
  echo: 0.7,
  spring: 0.35,
  bass: 0.5,
  treble: 0.5,
  wow: 0.3,
  wear: 0.25,
  hiss: 0.15,
});

const T_MAX = 0.35,
  T_MIN = 0.05; // head 1 time, from slow tape to fast tape

/** Head 1 time in seconds for a SPEED position (0 slow, 1 fast). */
export const headTime = (rate) => T_MAX * Math.pow(T_MIN / T_MAX, rate);
/** SPEED position that gives a given head 1 time (used by TAP). */
export const rateFor = (sec) =>
  Math.log(Math.min(T_MAX, Math.max(T_MIN, sec)) / T_MAX) / Math.log(T_MIN / T_MAX);

/** Gain of one repeat loop: gentle up to half, above 85% it feeds itself. */
export const loopGain = (repeat) =>
  repeat < 0.85 ? 0.92 * Math.pow(repeat / 0.85, 1.6) : 0.92 + ((repeat - 0.85) / 0.15) * 0.23;

/** Audible repeats (down to −30 dB), as text: "1×" … "∞". */
export function repeatsText(repeat) {
  const g = loopGain(repeat);
  if (g >= 0.92) return "∞";
  return Math.max(1, Math.min(99, Math.ceil(Math.log(0.03) / Math.log(Math.max(g, 0.001))))) + "×";
}

/** Short description of a mode, for example "T1+2+3 + spring", in the chosen language. */
export function describeMode(m) {
  const a = MODES[m],
    h = [1, 2, 3].filter((i) => a[i - 1]);
  return (
    (h.length ? "T" + h.join("+") : "") +
    (a[3] ? (h.length ? " + " + t("effects.rEcho.spring") : t("effects.rEcho.springOnly")) : "")
  );
}

const driveK = (p) => 0.8 + p.drive * 5;
const satK = (p) => 1 + p.sat * 4;

/** Spring impulse response: "boings" that drop in pitch every ~32 ms, plus a metallic tail. */
function springIR(ac) {
  const sr = ac.sampleRate,
    len = Math.floor(sr * 2.6),
    b = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let seed = ch ? 7 : 3;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let n = 0; n < 70; n++) {
      const t0 = Math.floor((n * 0.032 + rnd() * 0.004 + ch * 0.003) * sr);
      const amp = Math.exp(-n * 0.07) * (n % 2 ? -0.5 : 0.5),
        L = Math.floor(0.024 * sr);
      let ph = 0;
      for (let i = 0; i < L && t0 + i < len; i++) {
        const f = 3600 * Math.pow(300 / 3600, i / L);
        ph += (2 * Math.PI * f) / sr;
        d[t0 + i] += amp * Math.sin(ph) * Math.sin((Math.PI * i) / L);
      }
    }
    for (let i = 0; i < len; i++) d[i] += (rnd() * 2 - 1) * 0.05 * Math.exp(-i / (sr * 0.7));
  }
  return b;
}

/**
 * Creates an R-ECHO in the audio context `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] initial parameters (missing ones take DEFAULTS)
 * @returns the echo: { input, output, analyser, params, set, setAll, toJSON, tap, headTimes, dispose }
 */
export function createREcho(ac, initial) {
  const p = { ...DEFAULTS, ...(initial || {}) };
  const g = () => ac.createGain();
  const f = (type, fr, q) => {
    const x = ac.createBiquadFilter();
    x.type = type;
    x.frequency.value = fr;
    if (q != null) x.Q.value = q;
    return x;
  };
  const timers = [],
    sources = [];

  // input and preamp drive
  const input = g(),
    inLvl = g(),
    pre = ac.createWaveShaper(),
    preOut = g();
  pre.oversample = "2x";
  input.connect(inLvl);
  inLvl.connect(pre);
  pre.connect(preOut);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  preOut.connect(analyser);

  // tape: record point and three heads, spread across the stereo field
  const rec = g();
  preOut.connect(rec);
  const d = [0, 1, 2].map(() => ac.createDelay(4)),
    h = [0, 1, 2].map(() => g());
  const pan = [0, 1, 2].map(() => ac.createStereoPanner());
  const heads = g(),
    st = g();
  d.forEach((x, i) => {
    rec.connect(x);
    x.connect(h[i]);
    h[i].connect(heads);
    h[i].connect(pan[i]);
    pan[i].connect(st);
  });

  // repeat loop
  const fbHP = f("highpass", 110, 0.5),
    fbLP = f("lowpass", 5000, 0.4),
    fbSat = ac.createWaveShaper(),
    fb = g();
  heads.connect(fbHP);
  fbHP.connect(fbLP);
  fbLP.connect(fbSat);
  fbSat.connect(fb);
  fb.connect(rec);

  // echo output
  const wearLP = f("lowpass", 9000, 0.3),
    drop = g(),
    lo = f("lowshelf", 220),
    hi = f("highshelf", 3200),
    ev = g();
  st.connect(wearLP);
  wearLP.connect(drop);
  drop.connect(lo);
  lo.connect(hi);
  hi.connect(ev);
  const sp = ac.createChannelSplitter(2),
    mg = ac.createChannelMerger(2),
    haas = ac.createDelay(0.05);
  ev.connect(sp);
  sp.connect(mg, 0, 0);
  sp.connect(haas, 1);
  haas.connect(mg, 0, 1);
  const output = g();
  mg.connect(output);

  // hiss: only while there is sound in the echo (input or tail), silent otherwise
  const nz = ac.createBufferSource();
  nz.buffer = noiseBuf(ac, 3);
  nz.loop = true;
  const hiss = g(),
    hhp = f("highpass", 2500),
    hissGate = activityGate(ac, [preOut, heads]);
  nz.connect(hhp);
  hhp.connect(hiss);
  hiss.connect(hissGate);
  hissGate.connect(drop);
  sources.push(nz);

  // spring: receives the direct signal and the repeats
  const sIn = g();
  sIn.gain.value = 0.6;
  preOut.connect(sIn);
  heads.connect(sIn);
  const conv = ac.createConvolver();
  conv.buffer = springIR(ac);
  const sv = g();
  sIn.connect(conv);
  conv.connect(sv);
  sv.connect(output);

  // wow, flutter and drift
  const wowO = ac.createOscillator();
  wowO.frequency.value = 0.7;
  const flO = ac.createOscillator();
  flO.frequency.value = 6.8;
  const dr = ac.createBufferSource();
  dr.buffer = noiseBuf(ac, 4);
  dr.loop = true;
  const drLP = f("lowpass", 1.2, 0.5);
  dr.connect(drLP);
  const mw = [0, 1, 2].map(() => g()),
    mf = [0, 1, 2].map(() => g()),
    md = [0, 1, 2].map(() => g());
  d.forEach((x, i) => {
    wowO.connect(mw[i]);
    mw[i].connect(x.delayTime);
    flO.connect(mf[i]);
    mf[i].connect(x.delayTime);
    drLP.connect(md[i]);
    md[i].connect(x.delayTime);
  });
  sources.push(wowO, flO, dr);
  sources.forEach((s) => s.start());

  // dropouts from worn tape (real-time context only)
  if (
    typeof setInterval === "function" &&
    !(typeof OfflineAudioContext !== "undefined" && ac instanceof OfflineAudioContext)
  )
    timers.push(
      setInterval(() => {
        if (Math.random() > p.wear * 0.25) return;
        const t = ac.currentTime;
        drop.gain.setTargetAtTime(1 - 0.6 * p.wear, t, 0.01);
        drop.gain.setTargetAtTime(1, t + 0.05 + Math.random() * 0.12, 0.03);
      }, 250),
    );

  let lastDrive = null,
    lastSat = null;
  function apply(first) {
    const t = ac.currentTime,
      T = headTime(p.rate),
      r = RATIOS[p.ratio] || RATIOS.reg,
      m = MODES[p.mode];
    const tc = first ? 0 : 0.3; // 0.3 s of inertia: when the speed changes, the pitch glides
    // the first time values are set immediately, later they move with a little smoothing
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    const nh = m[0] + m[1] + m[2],
      norm = nh ? 1 / Math.sqrt(nh) : 0;
    if (lastDrive !== p.drive) {
      lastDrive = p.drive;
      pre.curve = curve(driveK(p));
    }
    if (lastSat !== p.sat) {
      lastSat = p.sat;
      fbSat.curve = curve(satK(p));
    }
    to(preOut.gain, 1 / Math.sqrt(slope(driveK(p))), 0.02);
    to(inLvl.gain, p.bypass ? 0 : p.inLvl * 2.4, 0.02); // in bypass nothing enters, the tails keep ringing
    d.forEach((x, i) => {
      const dt = T * r[i];
      if (tc) x.delayTime.setTargetAtTime(dt, t, tc);
      else x.delayTime.setValueAtTime(dt, t);
      to(h[i].gain, m[i] * norm, 0.03);
      to(pan[i].pan, (i - 1) * 0.8 * p.width, 0.05);
      const w = p.wow * (1 + p.wear * 1.5);
      to(mw[i].gain, dt * 0.006 * w, 0.05);
      to(mf[i].gain, dt * 0.0012 * w, 0.05);
      to(md[i].gain, dt * 0.02 * w, 0.05);
    });
    to(haas.delayTime, p.width * 0.014, 0.05);
    to(fb.gain, nh ? loopGain(p.repeat) / (slope(satK(p)) * Math.sqrt(nh)) : 0, 0.03);
    to(fbLP.frequency, 5200 - 2800 * p.wear, 0.05);
    to(wearLP.frequency, 9500 - 6000 * p.wear, 0.05);
    to(lo.gain, (p.bass - 0.5) * 24, 0.03);
    to(hi.gain, (p.treble - 0.5) * 24, 0.03);
    to(ev.gain, nh ? p.echo * 1.1 : 0, 0.03);
    to(hiss.gain, nh ? p.hiss * 0.03 * (1 + p.wear) : 0, 0.05);
    to(sv.gain, m[3] ? p.spring * 0.9 : 0, 0.03);
    to(output.gain, p.outLvl * 1.25, 0.03);
  }

  const clean = (k, v) => {
    if (k === "mode") return Math.min(12, Math.max(1, Math.round(v)));
    if (k === "ratio") return v === "old" ? "old" : "reg";
    if (k === "bypass") return !!v;
    return Math.min(1, Math.max(0, +v));
  };

  apply(true);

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
    /** Head times in seconds for the chosen spacing. */
    headTimes() {
      const T = headTime(p.rate);
      return (RATIOS[p.ratio] || RATIOS.reg).map((k) => T * k);
    },
    /** One TAP hit: from the second hit on, sets SPEED. Returns the head 1 time, or null. */
    tap(now = performance.now() / 1000) {
      taps = taps.filter((x) => now - x < 2);
      taps.push(now);
      if (taps.length < 2) return null;
      let dt = taps[taps.length - 1] - taps[taps.length - 2];
      while (dt > T_MAX) dt /= 2;
      dt = Math.max(T_MIN, dt);
      p.rate = rateFor(dt);
      apply();
      return dt;
    },
    /** Stops everything and detaches the nodes. */
    dispose() {
      timers.forEach(clearInterval);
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
