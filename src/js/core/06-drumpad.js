// =============== DRUMPAD ===============
// ------------------------------------------------------------------------------------------------
// Drumpad: 10 programmi da 8 pad, campioni salvati in IndexedDB, suoni dimostrativi sintetizzati,
// esecuzione dei pad (triggerPad), schermate PLAY, EDIT e PROGRAMMI. Qui c'è anche setScreen, che
// passa da uno strumento all'altro (0 Synth, 1 Pad, 2 Poli 8, 3 Basso).
//
// Definisce: PAD_COLORS, DEMO_PADS, PAD_MODE_ICONS, TRIVELLA_PAD, newPad, newProg,
//   defaultDrumPrograms, drumPrograms, PAD_FX_DEFAULTS, PAD_SCENE_DEFAULTS, saveDrumProgramsTimer,
//   saveDrumPrograms, selectedPad, view, progSel, renaming, currentScreen, lcdHold, padBus,
//   curProg, curPad, hasSound, sampleDb, openSampleDb, sampleDbOp, sampleDbPut, sampleDbGet,
//   sampleDbDelete, padBuffers, demoBufs, revCache, padBufferKey, getPadBuffer, embeddedSamples,
//   embeddedBuffers, loadEmbeddedSample, loadProgramBuffers, renderOffline, noiseSource,
//   envelopeGain, biquad, chain, DEMO_GENERATORS, generateDemoSounds, padFx, lastDrive,
//   impulseResponseTimer, padAudioInit, applyPadFx, makeImpulseResponse, padVoices, triggerPad,
//   padStop, padRelease, padStopAll, padEl, padEls, dragFrom, dragSX, dragSY, dragOn, dragTo,
//   swapPads, flash, setOn, lcdMsg, PAD_FOOTER_HINTS, renderPad, setView, setProg, padKnobRenders,
//   addPadKnob, renderEdit, drawWave, sampleFileInput, removeArmedAt, progInfo, renderProgs,
//   clearArmedAt, polyEl, SCREEN_OVERLAYS, placeScreenOverlay, setScreen, swipeEat, swipeZone.
//
// Usa da altri file:
//   ../moduli/componenti/manopola.js: knob.
//   core/01-stato.js: clone.
//   core/02-audio.js: audioCtx, clamp, comp, holdParamAt, initAudio, now.
//   core/05-interfaccia.js: $, formatPercent, formatTime, seg.
//   core/07-drumpad-effetti.js: applyScene, fadeCancel, sceneFadeTimer.
//   core/08-midi.js: padLearn.
//   core/09-poli8.js: polyInit, renderPolyLcd.
//   core/10-display-sl-mk2.js: refreshSlDisplay, slDisplayOn, slTempValues.
//   core/11-display-sl-mk3.js: slMk3Active, slMk3NoteLight.
//   core/12-basso.js: bassInit, renderBassLcd.
//
// Cambia variabili o sostituisce funzioni di altri file: padLearn, slTempValues.
// ------------------------------------------------------------------------------------------------
const PAD_COLORS = [
  ["rosso", "#ff4a3a"],
  ["arancio", "#ff8a2a"],
  ["giallo", "#ffd24a"],
  ["verde acqua", "#3ad6c8"],
  ["blu", "#4a9cff"],
  ["crema", "#ece0c2"],
];
const DEMO_PADS = [
  ["SPARO", "#ff4a3a", "one"],
  ["SIRENA", "#4a9cff", "loop"],
  ["FRENATA", "#ffd24a", "one"],
  ["PORTIERA", "#ff8a2a", "one"],
  ["RADIO", "#3ad6c8", "gate"],
  ["PASSI", "#ece0c2", "one"],
  ["VETRI", "#4a9cff", "one"],
  ["MOTORE", "#ff8a2a", "loop"],
];
const PAD_MODE_ICONS = { one: "1×", gate: "▮", loop: "⟳" };
const TRIVELLA_PAD = {
  name: "TRIVELLA",
  emb: "trivella",
  demo: false,
  file: "",
  mode: "gate",
  rel: 0.3,
  vol: 0.9,
};
const newPad = (i) => ({
  name: "",
  color: PAD_COLORS[[0, 4, 2, 1, 3, 5, 4, 1][i]][1],
  vol: 0.8,
  tune: 0,
  att: 0,
  rel: 0.15,
  pan: 0,
  mode: "one",
  choke: 0,
  rev: false,
  file: "",
  dur: 0,
  demo: false,
});
const newProg = (p) => ({
  name: "PROG " + String(p + 1).padStart(2, "0"),
  pads: [...Array(8)].map((_, i) => newPad(i)),
});
function defaultDrumPrograms() {
  const progs = [...Array(10)].map((_, p) => newProg(p));
  progs[0].name = "POLIZIA";
  DEMO_PADS.forEach(([n, c, m], i) =>
    Object.assign(progs[0].pads[i], { name: n, color: c, mode: m, demo: true }),
  );
  Object.assign(progs[0].pads[0], TRIVELLA_PAD);
  return { cur: 0, vol: 0.85, progs };
}
let drumPrograms = defaultDrumPrograms();
try {
  const s = JSON.parse(localStorage.getItem("v3pads") || "null");
  if (s && s.progs && s.progs.length === 10) drumPrograms = s;
} catch (_) {}
const PAD_FX_DEFAULTS = {
  on: 1,
  ftype: "lowpass",
  fcut: 20000,
  fres: 1,
  drive: 0,
  rmix: 0.15,
  rdec: 2.2,
  rtone: 6000,
  rpre: 0.02,
  emix: 0,
  etime: 0.32,
  efb: 0.35,
};
drumPrograms.fx = Object.assign({}, PAD_FX_DEFAULTS, drumPrograms.fx || {});
const PAD_SCENE_DEFAULTS = {
  "NATURALE": {
    ftype: "lowpass",
    fcut: 20000,
    fres: 1,
    drive: 0,
    rmix: 0.15,
    rdec: 2.2,
    rtone: 6000,
    rpre: 0.02,
    emix: 0,
    etime: 0.32,
    efb: 0.35,
  },
  "RADIO": {
    ftype: "bandpass",
    fcut: 1600,
    fres: 1.4,
    drive: 0.35,
    rmix: 0.05,
    rdec: 1,
    rtone: 4000,
    rpre: 0.01,
    emix: 0,
    etime: 0.32,
    efb: 0.3,
  },
  "TELEFONO": {
    ftype: "bandpass",
    fcut: 1100,
    fres: 2.6,
    drive: 0.2,
    rmix: 0,
    rdec: 0.6,
    rtone: 4000,
    rpre: 0,
    emix: 0,
    etime: 0.32,
    efb: 0.3,
  },
  "SOTTOSUOLO": {
    ftype: "lowpass",
    fcut: 700,
    fres: 4,
    drive: 0,
    rmix: 0.55,
    rdec: 5.5,
    rtone: 2500,
    rpre: 0.06,
    emix: 0.3,
    etime: 0.45,
    efb: 0.55,
  },
  "VETRINA": {
    ftype: "lowpass",
    fcut: 20000,
    fres: 0.7,
    drive: 0,
    rmix: 0.03,
    rdec: 0.6,
    rtone: 9000,
    rpre: 0,
    emix: 0,
    etime: 0.32,
    efb: 0.3,
  },
};
drumPrograms.scenes = Object.assign(clone(PAD_SCENE_DEFAULTS), drumPrograms.scenes || {});
if (!Array.isArray(drumPrograms.padMidi)) drumPrograms.padMidi = Array(8).fill(null);
{
  const p0 = drumPrograms.progs[0].pads[0];
  if (p0.demo && p0.name === "SPARO") Object.assign(p0, TRIVELLA_PAD);
}
let saveDrumProgramsTimer;
let saveDrumPrograms = () => {
  clearTimeout(saveDrumProgramsTimer);
  saveDrumProgramsTimer = setTimeout(() => {
    try {
      localStorage.setItem("v3pads", JSON.stringify(drumPrograms));
    } catch (_) {}
  }, 250);
};
let selectedPad = 0,
  view = "play",
  progSel = 0,
  renaming = false,
  currentScreen = 0,
  lcdHold = false,
  padBus = null;
const curProg = () => drumPrograms.progs[drumPrograms.cur],
  curPad = () => curProg().pads[selectedPad];
const hasSound = (p) => !!(p.demo || p.file || p.emb);

// --- IndexedDB per i campioni ---
let sampleDb = null;
function openSampleDb() {
  return new Promise((res, rej) => {
    if (sampleDb) return res(sampleDb);
    if (!window.indexedDB) return rej("no-idb");
    const r = indexedDB.open("volante3", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("s");
    r.onsuccess = () => {
      sampleDb = r.result;
      res(sampleDb);
    };
    r.onerror = () => rej(r.error);
  });
}
const sampleDbOp = (mode, fn) =>
  openSampleDb()
    .then(
      (d) =>
        new Promise((res, rej) => {
          const tx = d.transaction("s", mode),
            rq = fn(tx.objectStore("s"));
          tx.oncomplete = () => res(rq && rq.result);
          tx.onerror = () => rej(tx.error);
        }),
    )
    .catch((e) => {
      console.warn(e);
      return null;
    });
const sampleDbPut = (k, v) => sampleDbOp("readwrite", (s) => s.put(v, k));
const sampleDbGet = (k) => sampleDbOp("readonly", (s) => s.get(k));
const sampleDbDelete = (k) => sampleDbOp("readwrite", (s) => s.delete(k));

// --- buffer ---
const padBuffers = {},
  demoBufs = [],
  revCache = new WeakMap();
const padBufferKey = (p, i) => p + "-" + i;
function getPadBuffer(pi, i, rev) {
  const p = drumPrograms.progs[pi].pads[i],
    b = p.emb
      ? embeddedBuffers[p.emb]
      : p.demo
        ? demoBufs[p.demoIdx != null ? p.demoIdx : i]
        : padBuffers[padBufferKey(pi, i)];
  if (!b || !rev) return b || null;
  let r = revCache.get(b);
  if (!r) {
    r = audioCtx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const s = b.getChannelData(c),
        d = r.getChannelData(c);
      for (let k = 0, n = s.length; k < n; k++) d[k] = s[n - 1 - k];
    }
    revCache.set(b, r);
  }
  return r;
}
let embeddedSamples = null;
const embeddedBuffers = {};
async function loadEmbeddedSample(k) {
  if (embeddedBuffers[k] || !audioCtx) return;
  try {
    if (!embeddedSamples) embeddedSamples = JSON.parse(document.getElementById("embSamples").textContent);
    const e = embeddedSamples[k];
    if (!e) return;
    const bin = atob(e.b64),
      u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    embeddedBuffers[k] = await audioCtx.decodeAudioData(u.buffer);
  } catch (err) {
    console.warn(err);
  }
}
async function loadProgramBuffers(pi) {
  if (!audioCtx) return;
  const pads = drumPrograms.progs[pi].pads;
  for (const p of pads) if (p.emb) await loadEmbeddedSample(p.emb);
  for (let i = 0; i < 8; i++) {
    const p = pads[i],
      k = padBufferKey(pi, i);
    if (!p.demo && p.file && !padBuffers[k]) {
      const d = await sampleDbGet(k);
      if (d) {
        try {
          padBuffers[k] = await audioCtx.decodeAudioData(d.slice(0));
        } catch (e) {
          console.warn(e);
        }
      }
    }
  }
  renderPad();
}

// --- suoni di prova (sintetizzati) ---
function renderOffline(dur, fn) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    c = new C(1, Math.ceil(44100 * dur), 44100);
  fn(c);
  return c.startRendering();
}
function noiseSource(c, dur) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  s.buffer = b;
  s.start(0);
  return s;
}
function envelopeGain(c, t0, peak, dec) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.003);
  g.gain.setTargetAtTime(0, t0 + 0.003, dec);
  return g;
}
function biquad(c, type, f, q) {
  const b = c.createBiquadFilter();
  b.type = type;
  b.frequency.value = f;
  if (q) b.Q.value = q;
  return b;
}
const chain = (...n) => {
  for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]);
  return n[n.length - 1];
};
const DEMO_GENERATORS = [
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
async function generateDemoSounds() {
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
const padFx = {};
let lastDrive = -1,
  impulseResponseTimer;
function padAudioInit() {
  padBus = audioCtx.createGain();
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
function applyPadFx(ir) {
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
async function makeImpulseResponse() {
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
const padVoices = {};
function triggerPad(i, vel = 1) {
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
function padStop(i, rel) {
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
function padRelease(i) {
  if (curProg().pads[i].mode === "gate") padStop(i);
}
function padStopAll() {
  Object.keys(padVoices).forEach((k) => padStop(+k, 0.04));
}

// --- UI pad ---
const padEl = $("#padScreen"),
  padEls = [];
for (let i = 0; i < 8; i++) {
  const b = document.createElement("button");
  b.className = "pp";
  b.setAttribute("aria-label", "Pad " + (i + 1));
  b.innerHTML =
    '<span class="ptp"><span class="pn">' +
    (i + 1) +
    '</span><span class="pled"></span><span class="pm"></span></span><span class="plab"></span>';
  $("#pgrid").appendChild(b);
  padEls.push(b);
  b.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    selectedPad = i;
    triggerPad(i);
    renderPad();
  });
  const rel = () => padRelease(i);
  b.addEventListener("pointerup", rel);
  b.addEventListener("pointercancel", rel);
}
// --- trascinare i pad per scambiarli (solo in EDIT) ---
let dragFrom = -1,
  dragSX = 0,
  dragSY = 0,
  dragOn = false,
  dragTo = -1;
padEls.forEach((b, i) =>
  b.addEventListener("pointerdown", (e) => {
    if (view !== "edit") return;
    dragFrom = i;
    dragSX = e.clientX;
    dragSY = e.clientY;
    dragOn = false;
    dragTo = -1;
  }),
);
document.addEventListener("pointermove", (e) => {
  if (dragFrom < 0) return;
  if (!dragOn && Math.hypot(e.clientX - dragSX, e.clientY - dragSY) > 12) {
    dragOn = true;
    padEls[dragFrom].classList.add("drag");
    padStop(dragFrom, 0.05);
  }
  if (!dragOn) return;
  const t = document.elementFromPoint(e.clientX, e.clientY),
    k = t && t.closest && t.closest(".pp"),
    to = k ? padEls.indexOf(k) : -1;
  if (to !== dragTo) {
    padEls.forEach((x) => x.classList.remove("drop"));
    dragTo = to;
    if (to >= 0 && to !== dragFrom) padEls[to].classList.add("drop");
  }
});
document.addEventListener("pointerup", () => {
  if (dragFrom < 0) return;
  const a = dragFrom,
    b = dragTo,
    go = dragOn && b >= 0 && b !== a;
  padEls.forEach((x) => x.classList.remove("drag", "drop"));
  dragFrom = -1;
  dragOn = false;
  dragTo = -1;
  if (go) swapPads(a, b);
});
async function swapPads(a, b) {
  const pr = curProg(),
    pi = drumPrograms.cur;
  if (pr.pads[a].demo && pr.pads[a].demoIdx == null) pr.pads[a].demoIdx = a;
  if (pr.pads[b].demo && pr.pads[b].demoIdx == null) pr.pads[b].demoIdx = b;
  padStop(a, 0.02);
  padStop(b, 0.02);
  [pr.pads[a], pr.pads[b]] = [pr.pads[b], pr.pads[a]];
  const ka = padBufferKey(pi, a),
    kb = padBufferKey(pi, b),
    ba = padBuffers[ka],
    bb = padBuffers[kb];
  if (bb) padBuffers[ka] = bb;
  else delete padBuffers[ka];
  if (ba) padBuffers[kb] = ba;
  else delete padBuffers[kb];
  selectedPad = b;
  saveDrumPrograms();
  renderPad();
  lcdMsg("PAD " + (a + 1) + " ⇄ PAD " + (b + 1));
  const da = await sampleDbGet(ka),
    dbb = await sampleDbGet(kb);
  if (dbb) await sampleDbPut(ka, dbb);
  else await sampleDbDelete(ka);
  if (da) await sampleDbPut(kb, da);
  else await sampleDbDelete(kb);
}
function flash(i) {
  const b = padEls[i];
  b.classList.add("hit");
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove("hit"), 110);
}
function setOn(i, on) {
  padEls[i].classList.toggle("on", on);
}
function lcdMsg(t) {
  lcdHold = true;
  $("#lcdC").textContent = t;
  clearTimeout(lcdMsg.t);
  lcdMsg.t = setTimeout(() => {
    lcdHold = false;
    renderPad();
  }, 1800);
}
const PAD_FOOTER_HINTS = {
  play: "TOCCA IL DISPLAY PER I PROGRAMMI · SCORRI SULLA BARRA IN ALTO PER IL SYNTH",
  edit: "TOCCA UN PAD PER MODIFICARLO · TRASCINALO SU UN ALTRO PER SCAMBIARLI",
  progs: "SCEGLI UN PROGRAMMA E TOCCA CARICA",
  fx: "I PAD A SINISTRA SUONANO · EFFETTI SU TUTTO IL DRUMPAD",
};
function renderPad() {
  const pr = curProg();
  $("#lcdA").textContent = "P" + String(drumPrograms.cur + 1).padStart(2, "0");
  $("#lcdB").textContent = pr.name;
  if (!lcdHold)
    $("#lcdC").textContent =
      view === "fx"
        ? "EFFETTI"
        : view === "edit"
          ? "EDIT · PAD " + (selectedPad + 1)
          : "PAD " + (selectedPad + 1) + " · " + (curPad().name || "VUOTO");
  padEls.forEach((b, i) => {
    const p = pr.pads[i],
      h = hasSound(p);
    b.style.setProperty("--c", p.color);
    b.querySelector(".plab").textContent = p.name || "VUOTO";
    b.classList.toggle("empty", !h);
    b.classList.toggle("sel", i === selectedPad);
    b.querySelector(".pm").textContent = h ? PAD_MODE_ICONS[p.mode] : "";
    b.setAttribute("aria-label", "Pad " + (i + 1) + ": " + (p.name || "vuoto"));
  });
  $("#pfootTxt").textContent = PAD_FOOTER_HINTS[view];
  try {
    refreshSlDisplay();
  } catch (_) {}
  if (view === "edit") renderEdit();
  if (view === "progs") renderProgs();
}
function setView(v) {
  view = v;
  renaming = false;
  padLearn = false;
  padEl.classList.toggle("compact", v === "edit" || v === "fx");
  padEl.classList.toggle("fxv", v === "fx");
  padEl.classList.toggle("editing", v === "edit");
  padEl.classList.toggle("progs", v === "progs");
  if (v === "progs") progSel = drumPrograms.cur;
  renderPad();
}
function setProg(n) {
  padStopAll();
  drumPrograms.cur = n;
  selectedPad = 0;
  const sc = drumPrograms.progs[n].scene;
  if (sc && drumPrograms.scenes[sc]) applyScene(sc, true);
  saveDrumPrograms();
  renderPad();
  loadProgramBuffers(n);
}

// edit
const padKnobRenders = [];
knob($("#pvolK"), {
  label: "Volume",
  min: 0,
  max: 1,
  def: 0.85,
  get: () => drumPrograms.vol,
  set: (v) => (drumPrograms.vol = v),
  fmt: formatPercent,
  after: () => {
    if (padBus) padBus.gain.setTargetAtTime(drumPrograms.vol, now(), 0.02);
    saveDrumPrograms();
  },
});
const addPadKnob = (label, key, o) =>
  padKnobRenders.push(
    knob(
      $("#pknobs"),
      Object.assign(
        {
          label,
          get: () => curPad()[key],
          set: (v) => {
            curPad()[key] = v;
          },
          after: saveDrumPrograms,
        },
        o,
      ),
    ),
  );
addPadKnob("Volume", "vol", { min: 0, max: 1.5, def: 0.8, fmt: formatPercent });
addPadKnob("Intonaz.", "tune", {
  min: -24,
  max: 24,
  step: 1,
  def: 0,
  fmt: (v) => (v > 0 ? "+" : "") + v + " st",
});
addPadKnob("Attacco", "att", { min: 0, max: 2, pow: 3, def: 0, fmt: formatTime });
addPadKnob("Rilascio", "rel", { min: 0.005, max: 4, pow: 3, def: 0.15, fmt: formatTime });
addPadKnob("Pan", "pan", {
  min: -1,
  max: 1,
  def: 0,
  fmt: (v) => (Math.abs(v) < 0.05 ? "C" : (v < 0 ? "S " : "D ") + Math.round(Math.abs(v) * 100)),
});
padKnobRenders.push(
  seg(
    $("#pmodeSeg"),
    [
      ["one", "ONE-SHOT"],
      ["gate", "GATE"],
      ["loop", "LOOP"],
    ],
    () => curPad().mode,
    (v) => {
      if (padVoices[selectedPad]) padStop(selectedPad, 0.03);
      curPad().mode = v;
      saveDrumPrograms();
      renderPad();
    },
  ),
);
padKnobRenders.push(
  seg(
    $("#pchokeSeg"),
    [
      [0, "—"],
      [1, "A"],
      [2, "B"],
      [3, "C"],
    ],
    () => curPad().choke,
    (v) => {
      curPad().choke = +v;
      saveDrumPrograms();
    },
  ),
);
PAD_COLORS.forEach(([n, hex]) => {
  const b = document.createElement("button");
  b.style.background = hex;
  b.dataset.c = hex;
  b.setAttribute("aria-label", "Colore " + n);
  b.onclick = () => {
    curPad().color = hex;
    saveDrumPrograms();
    renderPad();
  };
  $("#psw").appendChild(b);
});
$("#ptitle").addEventListener("input", (e) => {
  curPad().name = e.target.value.toUpperCase().slice(0, 10);
  saveDrumPrograms();
  renderPad();
});
$("#pRev").onclick = () => {
  curPad().rev = !curPad().rev;
  saveDrumPrograms();
  renderPad();
};
function renderEdit() {
  const p = curPad(),
    ti = $("#ptitle");
  if (document.activeElement !== ti) ti.value = p.name;
  $("#psw")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("on", b.dataset.c === p.color));
  const b = audioCtx ? getPadBuffer(drumPrograms.cur, selectedPad, false) : null;
  $("#pfile").textContent = p.emb
    ? "trivella (registrazione)" + (b ? " · " + b.duration.toFixed(1) + " s" : "")
    : p.demo
      ? "suono di prova (sintetizzato)" + (b ? " · " + b.duration.toFixed(1) + " s" : "")
      : p.file
        ? p.file + (b ? " · " + b.duration.toFixed(1) + " s" : " · caricamento…")
        : "nessun campione: tocca CARICA";
  $("#pRev").classList.toggle("on", !!p.rev);
  {
    const m = drumPrograms.padMidi[selectedPad];
    $("#pMidiN").textContent = "MIDI ♪ " + (m ? m.note + (m.ch !== 10 ? " c" + m.ch : "") : 36 + selectedPad);
    $("#pUnlink").hidden = !m;
  }
  $("#pRemove").textContent = "✕";
  padKnobRenders.forEach((f) => f());
  drawWave(b, p.rev);
}
function drawWave(b, rev) {
  const c = $("#pwave"),
    w = (c.width = c.clientWidth * devicePixelRatio),
    h = (c.height = c.clientHeight * devicePixelRatio),
    g = c.getContext("2d");
  g.clearRect(0, 0, w, h);
  g.fillStyle = "#5dff9a";
  g.globalAlpha = 0.85;
  if (!b) {
    g.fillRect(0, h / 2 - 1, w, 2);
    return;
  }
  const d = b.getChannelData(0),
    step = Math.max(1, Math.floor(d.length / w));
  for (let x = 0; x < w; x++) {
    let mn = 0,
      mx = 0;
    const s = (rev ? w - 1 - x : x) * step;
    for (let k = 0; k < step; k += 4) {
      const v = d[s + k] || 0;
      if (v > mx) mx = v;
      if (v < mn) mn = v;
    }
    g.fillRect(x, h / 2 - mx * h * 0.42, 1, Math.max(1, (mx - mn) * h * 0.42));
  }
}
// caricamento file
const sampleFileInput = document.createElement("input");
sampleFileInput.type = "file";
sampleFileInput.accept = "audio/*,.wav,.mp3,.aif,.aiff,.m4a,.ogg,.flac";
sampleFileInput.style.display = "none";
document.body.appendChild(sampleFileInput);
$("#pLoad").onclick = () => {
  initAudio();
  sampleFileInput.click();
};
sampleFileInput.onchange = async () => {
  const f = sampleFileInput.files[0];
  sampleFileInput.value = "";
  if (!f) return;
  initAudio();
  const pi = drumPrograms.cur,
    i = selectedPad;
  lcdMsg("CARICO…");
  try {
    const ab = await f.arrayBuffer(),
      buf = await audioCtx.decodeAudioData(ab.slice(0)),
      k = padBufferKey(pi, i);
    padBuffers[k] = buf;
    await sampleDbPut(k, ab);
    const p = drumPrograms.progs[pi].pads[i];
    p.file = f.name;
    p.demo = false;
    p.emb = "";
    p.dur = buf.duration;
    if (!p.name)
      p.name = f.name
        .replace(/\.[^.]+$/, "")
        .toUpperCase()
        .slice(0, 10);
    saveDrumPrograms();
    lcdMsg("CARICATO ✓");
    renderPad();
  } catch (e) {
    console.warn(e);
    lcdMsg("FILE NON LEGGIBILE");
  }
};
$("#pListen").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  triggerPad(selectedPad);
});
["pointerup", "pointercancel"].forEach((ev) =>
  $("#pListen").addEventListener(ev, () => padRelease(selectedPad)),
);
let removeArmedAt = 0;
$("#pRemove").onclick = () => {
  const p = curPad();
  if (!hasSound(p)) return;
  if (Date.now() - removeArmedAt > 2500) {
    removeArmedAt = Date.now();
    $("#pRemove").textContent = "OK?";
    lcdMsg("TOCCA ANCORA PER TOGLIERE");
    return;
  }
  removeArmedAt = 0;
  padStop(selectedPad, 0.03);
  const k = padBufferKey(drumPrograms.cur, selectedPad);
  delete padBuffers[k];
  sampleDbDelete(k);
  p.file = "";
  p.demo = false;
  p.emb = "";
  p.dur = 0;
  saveDrumPrograms();
  renderPad();
};

// programmi
function progInfo(pr) {
  const n = pr.pads.filter(hasSound).length;
  return n ? n + " PAD" : "VUOTO";
}
function renderProgs() {
  const L = $("#plist");
  L.innerHTML = "";
  drumPrograms.progs.forEach((pr, i) => {
    const b = document.createElement("button");
    b.className = "prow" + (i === progSel ? " sel" : "");
    b.innerHTML =
      '<span class="n">' +
      String(i + 1).padStart(2, "0") +
      '</span><span class="nm"></span><span class="inf"></span>';
    b.querySelector(".inf").textContent = (i === drumPrograms.cur ? "▶ " : "") + progInfo(pr);
    if (renaming && i === progSel) {
      const inp = document.createElement("input");
      inp.maxLength = 12;
      inp.value = pr.name;
      b.querySelector(".nm").replaceWith(inp);
      const done = () => {
        if (!renaming) return;
        renaming = false;
        pr.name = (inp.value.trim() || pr.name).toUpperCase().slice(0, 12);
        saveDrumPrograms();
        renderPad();
      };
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") done();
        e.stopPropagation();
      });
      inp.addEventListener("blur", done);
      setTimeout(() => inp.focus(), 0);
    } else b.querySelector(".nm").textContent = pr.name;
    b.onclick = () => {
      if (renaming) return;
      progSel = i;
      renderProgs();
    };
    L.appendChild(b);
  });
}
$("#prLoad").onclick = () => {
  setProg(progSel);
  setView("play");
};
$("#prRen").onclick = () => {
  renaming = true;
  renderProgs();
};
$("#prDup").onclick = async () => {
  const dst = drumPrograms.progs.findIndex((pr, i) => i !== progSel && !pr.pads.some(hasSound));
  if (dst < 0) {
    lcdMsg("NESSUN PROGRAMMA LIBERO");
    return;
  }
  const src = drumPrograms.progs[progSel],
    cp = clone(src);
  cp.name = (src.name + " 2").slice(0, 12);
  drumPrograms.progs[dst] = cp;
  for (let i = 0; i < 8; i++) {
    if (src.pads[i].file && !src.pads[i].demo) {
      const d = await sampleDbGet(padBufferKey(progSel, i));
      if (d) await sampleDbPut(padBufferKey(dst, i), d);
      if (padBuffers[padBufferKey(progSel, i)])
        padBuffers[padBufferKey(dst, i)] = padBuffers[padBufferKey(progSel, i)];
    }
  }
  progSel = dst;
  saveDrumPrograms();
  lcdMsg("COPIATO IN P" + String(dst + 1).padStart(2, "0"));
  renderPad();
};
let clearArmedAt = 0;
$("#prClr").onclick = () => {
  if (Date.now() - clearArmedAt > 2500) {
    clearArmedAt = Date.now();
    $("#prClr").textContent = "CONFERMA?";
    setTimeout(() => ($("#prClr").textContent = "SVUOTA"), 2500);
    return;
  }
  clearArmedAt = 0;
  $("#prClr").textContent = "SVUOTA";
  if (progSel === drumPrograms.cur) padStopAll();
  for (let i = 0; i < 8; i++) {
    delete padBuffers[padBufferKey(progSel, i)];
    sampleDbDelete(padBufferKey(progSel, i));
  }
  drumPrograms.progs[progSel] = newProg(progSel);
  saveDrumPrograms();
  lcdMsg("P" + String(progSel + 1).padStart(2, "0") + " SVUOTATO");
  renderPad();
};

// pulsanti principali
$("#pPrev").onclick = () => setProg((drumPrograms.cur + 9) % 10);
$("#pNext").onclick = () => setProg((drumPrograms.cur + 1) % 10);
$("#pEdit").onclick = () => setView("edit");
$("#lcdBtn").onclick = () => {
  if (view === "progs") setView("play");
  else setView("progs");
};
$("#pDone").onclick = () => setView("play");
$("#pClose").onclick = () => setView("play");
$("#pStop").onclick = padStopAll;

// --- cambio schermata: synth (0), pad (1), polifonico (2) ---
const polyEl = $("#polyScreen"),
  SCREEN_OVERLAYS = [
    [padEl, 1],
    [polyEl, 2],
    [$("#bassScreen"), 3],
  ];
function placeScreenOverlay(dx, anim) {
  const W = innerWidth;
  SCREEN_OVERLAYS.forEach(([el, i]) => {
    const x = (i - currentScreen) * W + dx;
    el.style.transition = anim ? "transform .28s cubic-bezier(.2,.8,.2,1)" : "none";
    el.style.transform = "translateX(" + x + "px)";
    if (Math.abs(x) < W) el.style.visibility = "visible";
  });
}
function setScreen(s) {
  currentScreen = clamp(s, 0, 3);
  placeScreenOverlay(0, true);
  document.documentElement.style.overflow = currentScreen ? "hidden" : "";
  clearTimeout(setScreen.t);
  setScreen.t = setTimeout(
    () =>
      SCREEN_OVERLAYS.forEach(([el, i]) => {
        if (i !== currentScreen) el.style.visibility = "hidden";
      }),
    330,
  );
  if (currentScreen) initAudio();
  if (currentScreen === 1) renderPad();
  if (currentScreen === 2) {
    polyInit();
    renderPolyLcd();
  }
  if (currentScreen === 3) {
    bassInit();
    renderBassLcd();
  }
  try {
    slTempValues = {};
    refreshSlDisplay();
    if (slMk3Active && slDisplayOn)
      slMk3NoteLight("VOLANTE", ["SYNTH", "DRUMPAD", "POLIFONICO", "BASSO"][currentScreen]);
  } catch (_) {}
}
let swipeEat = false;
function swipeZone(el) {
  let sx = 0,
    sy = 0,
    id = null,
    drag = false;
  el.addEventListener("pointerdown", (e) => {
    id = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    drag = false;
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (!drag && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      drag = true;
      try {
        el.setPointerCapture(id);
      } catch (_) {}
    }
    if (drag) {
      const W = innerWidth;
      placeScreenOverlay(clamp(dx, currentScreen === 3 ? 0 : -W, currentScreen === 0 ? 0 : W), false);
    }
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!drag) return;
    drag = false;
    const dx = e.clientX - sx;
    setScreen(
      dx < -60 && currentScreen < 3
        ? currentScreen + 1
        : dx > 60 && currentScreen > 0
          ? currentScreen - 1
          : currentScreen,
    );
    swipeEat = true;
    setTimeout(() => (swipeEat = false), 60);
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener(
    "click",
    (e) => {
      if (swipeEat) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}
[$("header"), $("#tabs"), $("#ptop"), $("#ytop"), $("#btop")].forEach(swipeZone);
$("#hToBass").onclick = () => setScreen(3);
$("#padToBass").onclick = () => setScreen(3);
$("#yToBass").onclick = () => setScreen(3);
$("#bToSynth").onclick = () => setScreen(0);
$("#bToPad").onclick = () => setScreen(1);
$("#bToPoly").onclick = () => setScreen(2);
$("#hToPad").onclick = () => setScreen(1);
$("#hToPoly").onclick = () => setScreen(2);
$("#toSynth").onclick = () => setScreen(0);
$("#padToPoly").onclick = () => setScreen(2);
$("#yToSynth").onclick = () => setScreen(0);
$("#yToPad").onclick = () => setScreen(1);
addEventListener("resize", () => placeScreenOverlay(0, false));

// tastiera del computer: 1–8 sui pad
document.addEventListener("keydown", (e) => {
  if (!currentScreen || e.repeat || e.target.tagName === "INPUT") return;
  const n = +e.key;
  if (n >= 1 && n <= 8) {
    selectedPad = n - 1;
    triggerPad(n - 1);
    renderPad();
  }
});
document.addEventListener("keyup", (e) => {
  if (!currentScreen) return;
  const n = +e.key;
  if (n >= 1 && n <= 8) padRelease(n - 1);
});
renderPad();
