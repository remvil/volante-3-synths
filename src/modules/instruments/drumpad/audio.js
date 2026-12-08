// ------------------------------------------------------------------------------------------------
// Drumpad audio: pad bus and effects (the chain is in src/modules/effects/drumpad), pad voices,
// triggerPad and stop.
// ------------------------------------------------------------------------------------------------

import { audioCtx, comp, holdParamAt, initAudio } from "../../audio/engine.js";
import { applyPadFxSettings, createPadFx, renderPadReverb } from "../../effects/drumpad/engine.js";
import { generateDemoSounds } from "./demo-sounds.js";
import { flash, setOn } from "./pads.js";
import { curProg, drumPrograms, padBus, setPadBus } from "./programs.js";
import { getPadBuffer, loadProgramBuffers } from "./samples.js";
import { fadeCancel, sceneFadeTimer } from "./scenes.js";

export let padFx = null;

let impulseResponseTimer;

/**
 * Builds the drumpad audio: the pad bus into its effects (src/modules/effects/drumpad), then the
 * master compressor.
 */
export function padAudioInit() {
  setPadBus(audioCtx.createGain());
  padBus.gain.value = drumPrograms.vol;
  padFx = createPadFx(audioCtx);
  padBus.connect(padFx.input);
  padFx.output.connect(comp);
  applyPadFx(true);
  generateDemoSounds();
  loadProgramBuffers(drumPrograms.cur);
}

/** Sends the drumpad effect settings (drumPrograms.fx) to the chain; ir rebuilds the reverb. */
export function applyPadFx(ir) {
  if (!audioCtx || !padFx) return;
  const tc = applyPadFx.slow ? 0.12 : 0.015;
  applyPadFx.slow = false;
  applyPadFxSettings(padFx, drumPrograms.fx, tc);
  if (ir) {
    clearTimeout(impulseResponseTimer);
    impulseResponseTimer = setTimeout(() => renderPadReverb(padFx, drumPrograms.fx), ir === true ? 0 : 220);
  }
}

// --- esecuzione ---
export const padVoices = {};

/** Plays pad i with velocity vel (0–1): handles loop, choke groups and the pad already playing. */
export function triggerPad(i, vel = 1) {
  initAudio();
  if (sceneFadeTimer) fadeCancel();
  const p = curProg().pads[i],
    buf = getPadBuffer(drumPrograms.cur, i, p.rev);
  flash(i);
  if (!buf) return;
  if (p.mode === "loop" && padVoices[i]) {
    padStop(i, 0.05);
    return;
  }
  if (p.choke)
    curProg().pads.forEach((q, j) => {
      if (j !== i && q.choke === p.choke && padVoices[j]) padStop(j, 0.03);
    });
  if (padVoices[i]) padStop(i, 0.012);
  const t = audioCtx.currentTime,
    src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = Math.pow(2, p.tune / 12);
  src.loop = p.mode === "loop";
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(p.vol * vel, t + Math.max(0.002, p.att));
  src.connect(g);
  if (audioCtx.createStereoPanner) {
    const pn = audioCtx.createStereoPanner();
    pn.pan.value = p.pan;
    g.connect(pn);
    pn.connect(padBus);
  } else g.connect(padBus);
  src.start(t);
  const v = { src, g };
  padVoices[i] = v;
  setOn(i, true);
  src.onended = () => {
    if (padVoices[i] === v) {
      delete padVoices[i];
      setOn(i, false);
    }
  };
}

/** Stops pad i with release rel seconds (default: the pad release). */
export function padStop(i, rel) {
  const v = padVoices[i];
  if (!v) return;
  delete padVoices[i];
  setOn(i, false);
  const r = rel != null ? rel : curProg().pads[i].rel,
    t = audioCtx.currentTime;
  holdParamAt(v.g.gain, t);
  v.g.gain.setTargetAtTime(0, t, r / 4 + 0.001);
  try {
    v.src.stop(t + r * 1.5 + 0.05);
  } catch (e) {}
}

/** Pad i released: stops it only in GATE mode. */
export function padRelease(i) {
  if (curProg().pads[i].mode === "gate") padStop(i);
}

/** Stops every pad. */
export function padStopAll() {
  Object.keys(padVoices).forEach((k) => padStop(+k, 0.04));
}
