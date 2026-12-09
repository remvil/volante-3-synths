// ------------------------------------------------------------------------------------------------
// ENSEMBLE: triple chorus in the style of 1970s string machines. Audio engine only, no graphics.
//
// How it plugs into Volante (not wired yet, see src/modules/effects/modulation/ensemble/NOTES.md):
//   const ens = createEnsemble(ac);               one per instrument that uses it (e.g. strings)
//   voice.connect(ens.input);                     in series, after the instrument's voice
//   ens.output → mix with the dry signal → ECHO 1 / ECHO 2 sends and master
// The output is effect only: in series it has to be mixed with the dry signal (or replace it, to be decided by ear).
//
// Parameters: all between 0 and 1, except `mode` ("I" | "II" | "I+II").
// The values are the ones saved in the program (bank): ens.toJSON() / ens.setAll(obj).
//
// Signal path:
//   input (mono) → input low-pass (like the filters around the bucket-brigade chips)
//   → three delay lines of about 10 ms, each panned in the stereo field (left, centre, right)
//   → sum → light high-pass, TONE low-pass → output level
// Each line has its delay time moved by two LFOs: a slow one (~0.6 Hz, the wide chorus) and a fast
// one (~6 Hz, the tremolo). The three lines are phase-shifted by 120°: when one rises, the others
// fall, and the sound stays full without the whole thing wobbling together.
// Hiss enters before TONE, so it darkens like the rest.
// ------------------------------------------------------------------------------------------------

import { noiseBuf } from "../../common/noise.js";
import { activityGate } from "../../common/gate.js";
import { t } from "../../../../i18n/index.js";

/** Weight of the slow LFO and of the fast LFO for each mode: [slow, fast]. */
export const MODES = Object.freeze({ I: [1, 0], II: [0, 1], "I+II": [1, 1] });

/** Initial values: also what a program gets when it has no saved ensemble. */
export const DEFAULTS = Object.freeze({
  mode: "I+II",
  depth: 0.6,
  rate: 0.5,
  width: 0.7,
  tone: 0.45,
  noise: 0.1,
  level: 0.8,
});

const BASE = 0.01; // centre delay of each line, in seconds
const SLOW_HZ = 0.62,
  FAST_HZ = 6.0;
const SLOW_S = 0.004,
  FAST_S = 0.00035; // maximum delay excursion (at full depth)
export const PHASES = [0, 120, 240]; // phase offset of the three lines, in degrees

/** SPEED factor: 0 → 0.6×, 0.5 → 1×, 1 → 1.7×. */
const rateK = (rate) => Math.pow(2, (rate - 0.5) * 1.5);
/** Frequencies of the two LFOs in Hz for a SPEED position. */
export const lfoHz = (rate) => ({ slow: SLOW_HZ * rateK(rate), fast: FAST_HZ * rateK(rate) });
/** TONE frequency in Hz: 0 dark (2 kHz), 1 open (14 kHz). */
export const toneHz = (tone) => 2000 * Math.pow(7, tone);
/** Delay excursion in seconds for the slow and fast LFOs, given depth and mode. */
export function sweep(depth, mode) {
  const m = MODES[mode] || MODES[DEFAULTS.mode];
  return { slow: depth * SLOW_S * m[0], fast: depth * FAST_S * m[1] };
}
/** Short description of a mode, in the chosen language. */
export function describeMode(mode) {
  const key = { I: "modeSlow", II: "modeFast", "I+II": "modeBoth" }[mode];
  return key ? t("effects.ensemble." + key) : "";
}

/** Sine oscillator that starts already shifted by `deg` degrees (same frequency → stays shifted). */
function phasedSine(ac, deg) {
  const r = (deg * Math.PI) / 180;
  const o = ac.createOscillator();
  // sin(x + φ) = sin φ · cos x + cos φ · sin x
  o.setPeriodicWave(
    ac.createPeriodicWave(new Float32Array([0, Math.sin(r)]), new Float32Array([0, Math.cos(r)]), {
      disableNormalization: true,
    }),
  );
  return o;
}

/**
 * Creates an ENSEMBLE in the audio context `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] initial parameters (missing ones take DEFAULTS)
 * @returns the ensemble: { input, output, analyser, params, set, setAll, toJSON, lfoHz, dispose }
 */
export function createEnsemble(ac, initial) {
  const p = { ...DEFAULTS };
  const g = () => ac.createGain();
  const f = (type, fr, q) => {
    const x = ac.createBiquadFilter();
    x.type = type;
    x.frequency.value = fr;
    if (q != null) x.Q.value = q;
    return x;
  };
  const sources = [];

  // input: all mono, so with WIDTH at zero left and right are identical
  const input = g();
  input.channelCount = 1;
  input.channelCountMode = "explicit";
  input.channelInterpretation = "speakers";
  const preLP = f("lowpass", 9000, 0.5);
  input.connect(preLP);

  // three delay lines, spread across the stereo field
  const d = [0, 1, 2].map(() => ac.createDelay(0.03));
  const pan = [0, 1, 2].map(() => ac.createStereoPanner());
  const sum = g();
  sum.gain.value = 0.5; // the three lines are not in phase: 1/3 sounded too quiet
  d.forEach((x, i) => {
    preLP.connect(x);
    x.connect(pan[i]);
    pan[i].connect(sum);
  });

  // output: light high-pass (no boominess), TONE, level
  const hp = f("highpass", 90, 0.5),
    tone = f("lowpass", 6000, 0.6),
    output = g();
  sum.connect(hp);
  hp.connect(tone);
  tone.connect(output);
  const analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  output.connect(analyser);

  // chip hiss: mono, centred, before TONE; only while something is playing
  const nz = ac.createBufferSource();
  nz.buffer = noiseBuf(ac, 3);
  nz.loop = true;
  const nhp = f("highpass", 1800),
    hiss = g(),
    hissGate = activityGate(ac, [preLP]);
  nz.connect(nhp);
  nhp.connect(hiss);
  hiss.connect(hissGate);
  hissGate.connect(hp);
  sources.push(nz);

  // slow and fast LFOs, shifted by 120° between the lines
  const slow = PHASES.map((ph) => phasedSine(ac, ph)),
    fast = PHASES.map((ph) => phasedSine(ac, ph));
  const ms = [0, 1, 2].map(() => g()),
    mf = [0, 1, 2].map(() => g());
  d.forEach((x, i) => {
    slow[i].connect(ms[i]);
    ms[i].connect(x.delayTime);
    fast[i].connect(mf[i]);
    mf[i].connect(x.delayTime);
  });
  sources.push(...slow, ...fast);

  function apply(first) {
    const t = ac.currentTime,
      hz = lfoHz(p.rate),
      sw = sweep(p.depth, p.mode);
    // the first time values are set immediately, later they move with a little smoothing
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    d.forEach((x, i) => {
      x.delayTime.setValueAtTime(BASE, t);
      // same automation for the three LFOs of each speed: the 120° shift is not lost
      to(slow[i].frequency, hz.slow, 0.1);
      to(fast[i].frequency, hz.fast, 0.1);
      to(ms[i].gain, sw.slow, 0.05);
      to(mf[i].gain, sw.fast, 0.05);
      to(pan[i].pan, (i - 1) * p.width, 0.05);
    });
    const th = toneHz(p.tone);
    to(preLP.frequency, Math.min(16000, th * 1.4), 0.03);
    to(tone.frequency, th, 0.03);
    to(hiss.gain, p.noise * 0.012, 0.05);
    to(output.gain, p.level * 1.25, 0.03);
  }

  const clean = (k, v) => {
    if (k === "mode") return v in MODES ? v : DEFAULTS.mode;
    const n = +v;
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : DEFAULTS[k];
  };

  for (const k in DEFAULTS) if (initial && k in initial) p[k] = clean(k, initial[k]);
  apply(true);
  sources.forEach((s) => s.start());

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
    /** Current LFO frequencies in Hz: { slow, fast }. */
    lfoHz() {
      return lfoHz(p.rate);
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
