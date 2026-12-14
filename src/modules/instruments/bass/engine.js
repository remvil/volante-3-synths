// ------------------------------------------------------------------------------------------------
// Bass state ("v3bass") and engine: two oscillators with filters, notes, keys, presets, LCD.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { audioCtx, comp, fxRack, holdParamAt, initAudio } from "../../audio/engine.js";
import { readJSON, writeJSON } from "../../core/storage.js";
import { clamp, midiNoteToHz } from "../../core/util.js";
import { markBassKey, renderBassPresets } from "./panel.js";
import { BASS_DEFAULTS, BASS_PRESETS } from "./presets.js";
import { setWave } from "../synth/voice.js";
import { refreshSlDisplay } from "../../midi/sl-mk3.js";
import { $, renders } from "../../ui/dom.js";
import { tName } from "../../../i18n/index.js";

export let bassState = { cur: 0 };

export let bEdited = !!bassState.edit;

export let bassParams;

export let saveBassStateTimer;

/** Saves the bass state ("v3bass") 300 ms after the last change. */
export const saveBassState = () => {
  clearTimeout(saveBassStateTimer);
  saveBassStateTimer = setTimeout(() => {
    try {
      writeJSON("v3bass", bassState);
    } catch (_) {}
  }, 300);
};

export let bassEngine = null,
  bassModWheelAmount = 0,
  bLastDrive = -1;

export const bassNotesDown = [];

/**
 * Builds the bass engine the first time it is needed: two oscillators, drive, two filters in series
 * and VCA.
 */
export function bassInit() {
  if (bassEngine) return;
  initAudio();
  const t = audioCtx.currentTime;
  const o1 = audioCtx.createOscillator(),
    o2 = audioCtx.createOscillator(),
    g1 = audioCtx.createGain(),
    g2 = audioCtx.createGain(),
    pre = audioCtx.createGain(),
    sh = audioCtx.createWaveShaper(),
    f1 = audioCtx.createBiquadFilter(),
    f2 = audioCtx.createBiquadFilter(),
    vca = audioCtx.createGain(),
    out = audioCtx.createGain(),
    bend = audioCtx.createConstantSource();
  f1.type = f2.type = "lowpass";
  vca.gain.value = 0;
  pre.gain.value = 0.5;
  o1.connect(g1);
  o2.connect(g2);
  g1.connect(pre);
  g2.connect(pre);
  pre.connect(sh);
  sh.connect(f1);
  f1.connect(f2);
  f2.connect(vca);
  vca.connect(out);
  out.connect(fxRack ? fxRack.strip("bass").input : comp);
  bend.offset.value = 0;
  bend.connect(o1.detune);
  bend.connect(o2.detune);
  [o1, o2, bend].forEach((n) => n.start(t));
  bassEngine = { o1, o2, g1, g2, pre, sh, f1, f2, vca, out, bend, note: 36 };
  o1.frequency.value = o2.frequency.value = midiNoteToHz(36);
  bassApply();
}

/** Cutoff of the bass filter for note n: follows the keyboard and the mod wheel. */
export function bassFilterHz(n) {
  return clamp(
    bassParams.cut * Math.pow(midiNoteToHz(n) / 65.4, 0.5) * Math.pow(2, bassModWheelAmount * 2.5),
    25,
    16000,
  );
}

/** Sends the current bass parameters (bassParams) to the engine and to its effects strip. */
export function bassApply() {
  if (!bassEngine) return;
  if (fxRack) fxRack.strip("bass").apply(bassParams);
  const t = audioCtx.currentTime;
  setWave(bassEngine.o1, bassParams.w1);
  setWave(bassEngine.o2, bassParams.w2);
  bassEngine.o2.detune.setTargetAtTime(bassParams.o2 * 100 + bassParams.det, t, 0.01);
  bassEngine.g1.gain.setTargetAtTime(0.6, t, 0.01);
  bassEngine.g2.gain.setTargetAtTime(bassParams.mix2 * 0.6, t, 0.01);
  if (bassParams.drive !== bLastDrive) {
    bLastDrive = bassParams.drive;
    const k = 1 + bassParams.drive * 10,
      c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    bassEngine.sh.curve = c;
  }
  bassEngine.pre.gain.setTargetAtTime(0.45 / (1 + bassParams.drive * 0.5), t, 0.01);
  const ff = bassFilterHz(bassEngine.note);
  bassEngine.f1.frequency.setTargetAtTime(ff, t, 0.01);
  bassEngine.f2.frequency.setTargetAtTime(ff, t, 0.01);
  bassEngine.f1.Q.setTargetAtTime(bassParams.res * 0.3, t, 0.01);
  bassEngine.f2.Q.setTargetAtTime(bassParams.res, t, 0.01);
  bassEngine.out.gain.setTargetAtTime(bassParams.vol / (1 + bassParams.res * 0.05), t, 0.02);
}

/** Plays note n on the bass engine; with legato and glide on, slides from the previous note. */
export function bassNote(n, vel, legato) {
  const t = audioCtx.currentTime,
    f = midiNoteToHz(n),
    gl = legato && bassParams.glide > 0.005;
  bassEngine.note = n;
  [bassEngine.o1.frequency, bassEngine.o2.frequency].forEach((p) => {
    if (gl) {
      holdParamAt(p, t);
      p.setTargetAtTime(f, t, bassParams.glide / 3);
    } else {
      p.cancelScheduledValues(t);
      p.setValueAtTime(f, t);
    }
  });
  const ff = bassFilterHz(n);
  [bassEngine.f1, bassEngine.f2].forEach((fl) => {
    holdParamAt(fl.frequency, t);
    fl.frequency.setTargetAtTime(ff, t, gl ? bassParams.glide / 3 : 0.002);
  });
  if (legato) return;
  const pk = 0.55 + 0.45 * vel,
    g = bassEngine.vca.gain;
  holdParamAt(g, t);
  g.linearRampToValueAtTime(pk, t + Math.max(0.002, bassParams.a));
  g.setTargetAtTime(bassParams.s * pk, t + bassParams.a, bassParams.dec / 3 + 0.001);
  const fp = bassParams.env * 1200 * (0.7 + 0.3 * vel);
  [bassEngine.f1.detune, bassEngine.f2.detune].forEach((d) => {
    holdParamAt(d, t);
    d.linearRampToValueAtTime(fp, t + 0.004);
    d.setTargetAtTime(fp * bassParams.fs, t + 0.004, bassParams.dec / 3 + 0.001);
  });
}

/** Releases the bass note: the VCA and the filter envelope go back to rest. */
export function bassRelease() {
  const t = audioCtx.currentTime;
  holdParamAt(bassEngine.vca.gain, t);
  bassEngine.vca.gain.setTargetAtTime(0, t, bassParams.r / 3 + 0.001);
  [bassEngine.f1.detune, bassEngine.f2.detune].forEach((d) => {
    holdParamAt(d, t);
    d.setTargetAtTime(0, t, bassParams.r / 3 + 0.001);
  });
}

const bassKeyHook = createHook(),
  presetLoaded = createHook();

/** Calls fn() after a preset is loaded. */
export const afterBassPreset = (fn) => presetLoaded.add(fn);

/** Bass key n pressed (on) or released; then the after-hooks (ui/wide-view.js shows string and fret). */
export function bassKey(n, on, vel = 0.8) {
  playBassKey(n, on, vel);
  bassKeyHook.run(n, on, vel);
}

/**
 * Bass key n pressed (on) or released: monophonic with the last note priority, legato when keys
 * overlap.
 */
function playBassKey(n, on, vel) {
  initAudio();
  bassInit();
  if (on) {
    if (bassNotesDown.includes(n)) return;
    const leg = bassNotesDown.length > 0;
    bassNotesDown.push(n);
    markBassKey(n, true);
    bassNote(n, vel, leg);
  } else {
    const i = bassNotesDown.indexOf(n);
    if (i < 0) return;
    bassNotesDown.splice(i, 1);
    markBassKey(n, false);
    if (bassNotesDown.length) bassNote(bassNotesDown[bassNotesDown.length - 1], vel, true);
    else bassRelease();
  }
}

/** Mod wheel of the bass (0–1): opens the filter. */
export function setBassModWheel(v) {
  bassModWheelAmount = v;
  bassApply();
}

/** After a bass knob moves: applies, marks the preset as edited (MOD) and saves. */
export function onBassParamsChanged() {
  bassApply();
  bEdited = true;
  bassState.edit = Object.assign({}, bassParams);
  saveBassState();
  renderBassLcd();
}

/** Loads bass preset i (0–19, wraps around) and redraws knobs, LCD, list and SL display. */
export function loadBassPreset(i) {
  bassState.cur = ((i % 20) + 20) % 20;
  bassParams = Object.assign({}, BASS_DEFAULTS, BASS_PRESETS[bassState.cur][1]);
  bEdited = false;
  delete bassState.edit;
  saveBassState();
  renders.forEach((f) => f());
  bassApply();
  renderBassLcd();
  renderBassPresets();
  refreshSlDisplay(true);
  presetLoaded.run();
}

/** Writes number, name and MOD of the current preset on the bass LCD. */
export function renderBassLcd() {
  $("#blA").textContent = String(bassState.cur + 1).padStart(2, "0");
  $("#blB").textContent = tName(BASS_PRESETS[bassState.cur][0]);
  $("#blC").textContent = bEdited ? "MOD" : "";
}

/** Calls fn(n, on, vel) after every bass key (ui/wide-view.js: string and fret being played). */
export const afterBassKey = (fn) => bassKeyHook.add(fn);

/** Sets bassParams from another module. */
export function setBassParams(value) {
  return (bassParams = value);
}

/** At start: loads the saved bass state. */
export function init() {
  try {
    const s = readJSON("v3bass", null);
    if (s && typeof s.cur === "number") bassState = s;
  } catch (_) {}
  bassParams = Object.assign({}, BASS_DEFAULTS, BASS_PRESETS[bassState.cur][1], bassState.edit || {});
}
