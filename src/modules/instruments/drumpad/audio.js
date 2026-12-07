// ------------------------------------------------------------------------------------------------
// Drumpad audio: effect chain (filter, drive, echo, reverb), pad voices, triggerPad and stop.
// ------------------------------------------------------------------------------------------------

import { audioCtx, comp, holdParamAt, initAudio } from "../../audio/engine.js";
import { generateDemoSounds } from "./demo-sounds.js";
import { flash, setOn } from "./pads.js";
import { curProg, drumPrograms, padBus, setPadBus } from "./programs.js";
import { getPadBuffer, loadProgramBuffers } from "./samples.js";
import { fadeCancel, sceneFadeTimer } from "./scenes.js";

export const padFx = {};

export let lastDrive = -1;

export let impulseResponseTimer;

/**
 * Builds the drumpad audio chain: pad bus, filter, drive, echo and reverb, with the bypass when the
 * effects are off.
 */
export function padAudioInit() {
  setPadBus(audioCtx.createGain());
  padBus.gain.value = drumPrograms.vol;
  padFx.out = audioCtx.createGain();
  padFx.out.connect(comp);
  padFx.byp = audioCtx.createGain();
  padFx.inG = audioCtx.createGain();
  padBus.connect(padFx.byp);
  padFx.byp.connect(padFx.out);
  padBus.connect(padFx.inG);
  padFx.pre = audioCtx.createGain();
  padFx.shp = audioCtx.createWaveShaper();
  padFx.post = audioCtx.createGain();
  padFx.f = audioCtx.createBiquadFilter();
  padFx.inG.connect(padFx.pre);
  padFx.pre.connect(padFx.shp);
  padFx.shp.connect(padFx.post);
  padFx.post.connect(padFx.f);
  padFx.f.connect(padFx.out);
  padFx.pd = audioCtx.createDelay(1);
  padFx.conv = audioCtx.createConvolver();
  padFx.rw = audioCtx.createGain();
  padFx.f.connect(padFx.pd);
  padFx.pd.connect(padFx.conv);
  padFx.conv.connect(padFx.rw);
  padFx.rw.connect(padFx.out);
  padFx.d = audioCtx.createDelay(2);
  padFx.dl = audioCtx.createBiquadFilter();
  padFx.dl.type = "lowpass";
  padFx.dl.frequency.value = 3200;
  padFx.fb = audioCtx.createGain();
  padFx.ew = audioCtx.createGain();
  padFx.f.connect(padFx.d);
  padFx.d.connect(padFx.dl);
  padFx.dl.connect(padFx.fb);
  padFx.fb.connect(padFx.d);
  padFx.dl.connect(padFx.ew);
  padFx.ew.connect(padFx.out);
  padFx.ew.connect(padFx.pd);
  applyPadFx(true);
  generateDemoSounds();
  loadProgramBuffers(drumPrograms.cur);
}

/** Sends the drumpad effect settings (drumPrograms.fx) to the chain; ir rebuilds the reverb. */
export function applyPadFx(ir) {
  if (!audioCtx || !padFx.f) return;
  const F = drumPrograms.fx,
    t = audioCtx.currentTime,
    tc = applyPadFx.slow ? 0.12 : 0.015,
    s = (p, v) => p.setTargetAtTime(v, t, tc);
  applyPadFx.slow = false;
  s(padFx.inG.gain, F.on ? 1 : 0);
  s(padFx.byp.gain, F.on ? 0 : 1);
  if (padFx.f.type !== F.ftype) padFx.f.type = F.ftype;
  s(padFx.f.frequency, F.fcut);
  s(padFx.f.Q, F.fres);
  const k = F.drive * 60;
  if (F.drive !== lastDrive) {
    lastDrive = F.drive;
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    padFx.shp.curve = c;
  }
  s(padFx.post.gain, 1 / Math.sqrt(1 + k));
  s(padFx.rw.gain, F.rmix * 1.4);
  s(padFx.pd.delayTime, F.rpre);
  s(padFx.ew.gain, F.emix);
  s(padFx.d.delayTime, F.etime);
  s(padFx.fb.gain, F.efb);
  if (ir) {
    clearTimeout(impulseResponseTimer);
    impulseResponseTimer = setTimeout(makeImpulseResponse, ir === true ? 0 : 220);
  }
}

/** Renders the reverb impulse response from the reverb length and tone. */
export async function makeImpulseResponse() {
  const F = drumPrograms.fx,
    sr = audioCtx.sampleRate,
    len = Math.ceil(sr * F.rdec),
    C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    c = new C(2, len, sr),
    m = c.createChannelMerger(2);
  [0, 1].forEach((ch) => {
    const b = c.createBuffer(1, len, sr),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const sc = c.createBufferSource();
    sc.buffer = b;
    sc.connect(m, 0, ch);
    sc.start(0);
  });
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(F.rtone, 0);
  lp.frequency.exponentialRampToValueAtTime(Math.min(F.rtone, 450), F.rdec);
  const g = c.createGain();
  g.gain.setValueAtTime(1, 0);
  g.gain.setTargetAtTime(0, 0, F.rdec / 5);
  m.connect(lp);
  lp.connect(g);
  g.connect(c.destination);
  try {
    padFx.conv.buffer = await c.startRendering();
  } catch (e) {
    console.warn(e);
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
