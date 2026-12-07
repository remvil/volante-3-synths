// ------------------------------------------------------------------------------------------------
// Audio chain shared by the whole app: AudioContext, master volume, compressor, limiter, tape
// delay, LFO and wheels. initAudio builds it at the first touch.
// ------------------------------------------------------------------------------------------------

import { readJSON } from "../core/storage.js";
import { volanteFx } from "../effects/index.js";
import { padAudioInit } from "../instruments/drumpad/audio.js";
import { synthParams } from "../instruments/synth/state.js";
import { drawScope } from "../ui/scope.js";

export let masterVolume = 1;

export let synthModWheelAmount = 0;

/** Mod wheel of the Synth (0–1): adds vibrato and filter LFO. */
export function setSynthModWheel(v) {
  synthModWheelAmount = v;
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  lfoToPitch.gain.setTargetAtTime(synthParams.lfoPitch + v * 60, t, 0.02);
  lfoToFilter.gain.setTargetAtTime(synthParams.lfoFilt + v * 2400, t, 0.02);
}

export let masterVolumeGain = null,
  limiter = null,
  makeupGain = null;

export let audioCtx,
  master,
  bus,
  comp,
  delay,
  delayFeedback,
  delayWet,
  lfo,
  lfoToPitch,
  lfoToFilter,
  pitchBendSource,
  filterWheelSource,
  noiseBuf,
  pulseWave,
  sharkWave,
  analyser,
  satCurve;

export const voices = [];

// midiNoteToHz e clamp sono in src/modules/core/util.js
export function holdParamAt(p, t) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    const v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
  }
}

// Effetti nuovi (src/modules/effects/rack.js): R-ECHO e Tamburo condivisi, e per ogni strumento una
// striscia con l'ensemble in serie e le due mandate. Le impostazioni condivise sono in v3fx.
export let fxRack = null;

/** Saved settings of the shared echoes ("v3fx"). */
export function fxSharedSettings() {
  try {
    return readJSON("v3fx", null) || {};
  } catch (_) {
    return {};
  }
}

/**
 * Builds the audio chain at the first touch (browsers start audio only after a gesture); later,
 * resumes it if paused.
 */
export function initAudio() {
  if (audioCtx) {
    if (audioCtx.state !== "running") audioCtx.resume();
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
  comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.2;
  master = audioCtx.createGain();
  bus = audioCtx.createGain();
  delay = audioCtx.createDelay(2);
  delayFeedback = audioCtx.createGain();
  delayWet = audioCtx.createGain();
  const tape = audioCtx.createBiquadFilter();
  tape.type = "lowpass";
  tape.frequency.value = 2600;
  const hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 180;
  bus.connect(master);
  bus.connect(delay);
  delay.connect(tape);
  tape.connect(hp);
  hp.connect(delayFeedback);
  delayFeedback.connect(delay);
  hp.connect(delayWet);
  delayWet.connect(master);
  const wow = audioCtx.createOscillator(),
    wowG = audioCtx.createGain();
  wow.frequency.value = 0.6;
  wowG.gain.value = 0.0025;
  wow.connect(wowG);
  wowG.connect(delay.delayTime);
  wow.start();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  // uscita più alta: guadagno fisso dopo il compressore (+4 dB) e limitatore finale a -1,5 dB che impedisce di saturare l'impianto
  makeupGain = audioCtx.createGain();
  makeupGain.gain.value = 1.6;
  limiter = audioCtx.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.12;
  masterVolumeGain = audioCtx.createGain();
  masterVolumeGain.gain.value = masterVolume;
  fxRack = volanteFx.createFxRack(audioCtx, comp, fxSharedSettings());
  master.connect(fxRack.strip("synth").input);
  comp.connect(makeupGain);
  makeupGain.connect(masterVolumeGain);
  masterVolumeGain.connect(limiter);
  limiter.connect(analyser);
  analyser.connect(audioCtx.destination);
  lfo = audioCtx.createOscillator();
  lfoToPitch = audioCtx.createGain();
  lfoToFilter = audioCtx.createGain();
  lfo.connect(lfoToPitch);
  lfo.connect(lfoToFilter);
  lfo.start();
  pitchBendSource = audioCtx.createConstantSource();
  pitchBendSource.offset.value = 0;
  pitchBendSource.start();
  filterWheelSource = audioCtx.createConstantSource();
  filterWheelSource.offset.value = 0;
  filterWheelSource.start();
  const len = audioCtx.sampleRate * 2;
  noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const N = 64;
  let re = new Float32Array(N),
    im = new Float32Array(N);
  for (let n = 1; n < N; n++) re[n] = Math.sin(n * Math.PI * 0.16) / n;
  pulseWave = audioCtx.createPeriodicWave(re, im);
  re = new Float32Array(N);
  im = new Float32Array(N);
  for (let n = 1; n < N; n++) {
    const saw = (n % 2 ? 1 : -1) / n,
      tri = n % 2 ? ((((n - 1) / 2) % 2 ? -1 : 1) * 1.6) / (n * n) : 0;
    im[n] = 0.55 * saw + 0.45 * tri;
  }
  sharkWave = audioCtx.createPeriodicWave(re, im);
  satCurve = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) {
    const x = i / 1023.5 - 1;
    satCurve[i] = Math.tanh(2.5 * x) / Math.tanh(2.5);
  }
  padAudioInit();
  applyGlobals();
  drawScope();
}

/** Sends the Synth parameters that are not per note (volume, LFO, glide…) to the audio chain. */
export function applyGlobals() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  master.gain.setTargetAtTime(synthParams.vol, t, 0.02);
  delay.delayTime.setTargetAtTime(synthParams.dTime, t, 0.08);
  delayFeedback.gain.setTargetAtTime(synthParams.dFb, t, 0.02);
  delayWet.gain.setTargetAtTime(0, t, 0.02); // old tape echo, deprecated (see the effects rack)
  lfo.frequency.setTargetAtTime(synthParams.lfoRate, t, 0.02);
  if (lfo.type !== synthParams.lfoWave) lfo.type = synthParams.lfoWave;
  lfoToPitch.gain.setTargetAtTime(synthParams.lfoPitch + synthModWheelAmount * 60, t, 0.02);
  lfoToFilter.gain.setTargetAtTime(synthParams.lfoFilt + synthModWheelAmount * 2400, t, 0.02);
  voices.forEach((v) => v.update());
  if (fxRack) fxRack.strip("synth").apply(synthParams);
}

/** Sets masterVolume from another module. */
export function assignMasterVolume(value) {
  return (masterVolume = value);
}

/** At start: loads the saved master volume ("v3mv"). */
export function init() {
  try {
    const m = parseFloat(localStorage.getItem("v3mv"));
    if (m >= 0 && m <= 1.2) masterVolume = m;
  } catch (_) {}
}
