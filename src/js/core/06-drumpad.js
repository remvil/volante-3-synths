// =============== DRUMPAD ===============
const PCOL = [
  ["rosso", "#ff4a3a"],
  ["arancio", "#ff8a2a"],
  ["giallo", "#ffd24a"],
  ["verde acqua", "#3ad6c8"],
  ["blu", "#4a9cff"],
  ["crema", "#ece0c2"],
];
const DEMO = [
  ["SPARO", "#ff4a3a", "one"],
  ["SIRENA", "#4a9cff", "loop"],
  ["FRENATA", "#ffd24a", "one"],
  ["PORTIERA", "#ff8a2a", "one"],
  ["RADIO", "#3ad6c8", "gate"],
  ["PASSI", "#ece0c2", "one"],
  ["VETRI", "#4a9cff", "one"],
  ["MOTORE", "#ff8a2a", "loop"],
];
const MI = { one: "1×", gate: "▮", loop: "⟳" };
const TRIV = { name: "TRIVELLA", emb: "trivella", demo: false, file: "", mode: "gate", rel: 0.3, vol: 0.9 };
const newPad = (i) => ({
  name: "",
  color: PCOL[[0, 4, 2, 1, 3, 5, 4, 1][i]][1],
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
function defaultPD() {
  const progs = [...Array(10)].map((_, p) => newProg(p));
  progs[0].name = "POLIZIA";
  DEMO.forEach(([n, c, m], i) => Object.assign(progs[0].pads[i], { name: n, color: c, mode: m, demo: true }));
  Object.assign(progs[0].pads[0], TRIV);
  return { cur: 0, vol: 0.85, progs };
}
let drumPrograms = defaultPD();
try {
  const s = JSON.parse(localStorage.getItem("v3pads") || "null");
  if (s && s.progs && s.progs.length === 10) drumPrograms = s;
} catch (_) {}
const FXDEF = {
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
drumPrograms.fx = Object.assign({}, FXDEF, drumPrograms.fx || {});
const SCDEF = {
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
drumPrograms.scenes = Object.assign(clone(SCDEF), drumPrograms.scenes || {});
if (!Array.isArray(drumPrograms.padMidi)) drumPrograms.padMidi = Array(8).fill(null);
{
  const p0 = drumPrograms.progs[0].pads[0];
  if (p0.demo && p0.name === "SPARO") Object.assign(p0, TRIV);
}
let savePDt;
let savePD = () => {
  clearTimeout(savePDt);
  savePDt = setTimeout(() => {
    try {
      localStorage.setItem("v3pads", JSON.stringify(drumPrograms));
    } catch (_) {}
  }, 250);
};
let psel = 0,
  view = "play",
  progSel = 0,
  renaming = false,
  screen = 0,
  lcdHold = false,
  padBus = null;
const curProg = () => drumPrograms.progs[drumPrograms.cur],
  curPad = () => curProg().pads[psel];
const hasSound = (p) => !!(p.demo || p.file || p.emb);

// --- IndexedDB per i campioni ---
let idb = null;
function db() {
  return new Promise((res, rej) => {
    if (idb) return res(idb);
    if (!window.indexedDB) return rej("no-idb");
    const r = indexedDB.open("volante3", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("s");
    r.onsuccess = () => {
      idb = r.result;
      res(idb);
    };
    r.onerror = () => rej(r.error);
  });
}
const idbOp = (mode, fn) =>
  db()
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
const idbPut = (k, v) => idbOp("readwrite", (s) => s.put(v, k));
const idbGet = (k) => idbOp("readonly", (s) => s.get(k));
const idbDel = (k) => idbOp("readwrite", (s) => s.delete(k));

// --- buffer ---
const bufs = {},
  demoBufs = [],
  revCache = new WeakMap();
const bkey = (p, i) => p + "-" + i;
function getBuf(pi, i, rev) {
  const p = drumPrograms.progs[pi].pads[i],
    b = p.emb ? embBufs[p.emb] : p.demo ? demoBufs[p.demoIdx != null ? p.demoIdx : i] : bufs[bkey(pi, i)];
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
let EMB = null;
const embBufs = {};
async function loadEmb(k) {
  if (embBufs[k] || !audioCtx) return;
  try {
    if (!EMB) EMB = JSON.parse(document.getElementById("embSamples").textContent);
    const e = EMB[k];
    if (!e) return;
    const bin = atob(e.b64),
      u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    embBufs[k] = await audioCtx.decodeAudioData(u.buffer);
  } catch (err) {
    console.warn(err);
  }
}
async function loadProgBufs(pi) {
  if (!audioCtx) return;
  const pads = drumPrograms.progs[pi].pads;
  for (const p of pads) if (p.emb) await loadEmb(p.emb);
  for (let i = 0; i < 8; i++) {
    const p = pads[i],
      k = bkey(pi, i);
    if (!p.demo && p.file && !bufs[k]) {
      const d = await idbGet(k);
      if (d) {
        try {
          bufs[k] = await audioCtx.decodeAudioData(d.slice(0));
        } catch (e) {
          console.warn(e);
        }
      }
    }
  }
  renderPad();
}

// --- suoni di prova (sintetizzati) ---
function offR(dur, fn) {
  const C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    c = new C(1, Math.ceil(44100 * dur), 44100);
  fn(c);
  return c.startRendering();
}
function nzS(c, dur) {
  const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource();
  s.buffer = b;
  s.start(0);
  return s;
}
function envG(c, t0, peak, dec) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, 0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(peak, t0 + 0.003);
  g.gain.setTargetAtTime(0, t0 + 0.003, dec);
  return g;
}
function bq(c, type, f, q) {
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
const GEN = [
  [
    1.3,
    (c) => {
      const f = bq(c, "lowpass", 7000);
      f.frequency.setValueAtTime(7000, 0);
      f.frequency.exponentialRampToValueAtTime(220, 0.5);
      chain(nzS(c, 1.3), f, envG(c, 0, 1, 0.12), c.destination);
      const o = c.createOscillator();
      o.frequency.setValueAtTime(150, 0);
      o.frequency.exponentialRampToValueAtTime(40, 0.25);
      chain(o, envG(c, 0, 0.9, 0.08), c.destination);
      o.start(0);
      chain(nzS(c, 1.3), bq(c, "lowpass", 900), envG(c, 0.08, 0.28, 0.35), c.destination);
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
      chain(o, bq(c, "lowpass", 2600), g, c.destination);
      o.start(0);
      l.start(0);
    },
  ],
  [
    1.8,
    (c) => {
      const bp = bq(c, "bandpass", 3200, 6);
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
      chain(nzS(c, 1.8), bp, g);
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
      chain(o, envG(c, 0, 1, 0.09), c.destination);
      o.start(0);
      chain(nzS(c, 0.8), bq(c, "lowpass", 1200), envG(c, 0, 0.6, 0.03), c.destination);
      chain(nzS(c, 0.8), bq(c, "bandpass", 3000, 3), envG(c, 0.13, 0.3, 0.02), c.destination);
    },
  ],
  [
    1.6,
    (c) => {
      const am = c.createGain();
      am.gain.setValueAtTime(0, 0);
      for (let t = 0.2; t < 1.6; t += 0.04 + Math.random() * 0.06)
        am.gain.setValueAtTime(Math.random() * 0.55, t);
      chain(nzS(c, 1.6), bq(c, "bandpass", 1700, 1.2), am, c.destination);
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
        chain(nzS(c, 1.1), bq(c, "lowpass", k ? 520 : 420), envG(c, t, 0.9, 0.04), c.destination);
        const o = c.createOscillator();
        o.frequency.setValueAtTime(130, 0);
        o.frequency.setValueAtTime(130, t);
        o.frequency.exponentialRampToValueAtTime(60, t + 0.1);
        chain(o, envG(c, t, 0.5, 0.04), c.destination);
        o.start(0);
        chain(nzS(c, 1.1), bq(c, "highpass", 3000), envG(c, t + 0.05, 0.15, 0.03), c.destination);
      });
    },
  ],
  [
    1.4,
    (c) => {
      chain(nzS(c, 1.4), bq(c, "highpass", 2500), envG(c, 0, 0.9, 0.06), c.destination);
      for (let k = 0; k < 28; k++) {
        const t = Math.random() * Math.random() * 1.0,
          o = c.createOscillator();
        o.frequency.value = 2500 + Math.random() * 6000;
        chain(o, envG(c, t, 0.1 + Math.random() * 0.15, 0.03 + Math.random() * 0.08), c.destination);
        o.start(0);
      }
    },
  ],
  [
    2,
    (c) => {
      const g = c.createGain();
      g.gain.value = 0.5;
      const f = bq(c, "lowpass", 320, 4);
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
      chain(nzS(c, 2), bq(c, "lowpass", 200), f);
      f.connect(g);
      g.connect(c.destination);
    },
  ],
];
async function genDemos() {
  for (let i = 0; i < 8; i++) {
    try {
      const b = await offR(GEN[i][0], GEN[i][1]);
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
const fx = {};
let lastDrive = -1,
  irT;
function padAudioInit() {
  padBus = audioCtx.createGain();
  padBus.gain.value = drumPrograms.vol;
  fx.out = audioCtx.createGain();
  fx.out.connect(comp);
  fx.byp = audioCtx.createGain();
  fx.inG = audioCtx.createGain();
  padBus.connect(fx.byp);
  fx.byp.connect(fx.out);
  padBus.connect(fx.inG);
  fx.pre = audioCtx.createGain();
  fx.shp = audioCtx.createWaveShaper();
  fx.post = audioCtx.createGain();
  fx.f = audioCtx.createBiquadFilter();
  fx.inG.connect(fx.pre);
  fx.pre.connect(fx.shp);
  fx.shp.connect(fx.post);
  fx.post.connect(fx.f);
  fx.f.connect(fx.out);
  fx.pd = audioCtx.createDelay(1);
  fx.conv = audioCtx.createConvolver();
  fx.rw = audioCtx.createGain();
  fx.f.connect(fx.pd);
  fx.pd.connect(fx.conv);
  fx.conv.connect(fx.rw);
  fx.rw.connect(fx.out);
  fx.d = audioCtx.createDelay(2);
  fx.dl = audioCtx.createBiquadFilter();
  fx.dl.type = "lowpass";
  fx.dl.frequency.value = 3200;
  fx.fb = audioCtx.createGain();
  fx.ew = audioCtx.createGain();
  fx.f.connect(fx.d);
  fx.d.connect(fx.dl);
  fx.dl.connect(fx.fb);
  fx.fb.connect(fx.d);
  fx.dl.connect(fx.ew);
  fx.ew.connect(fx.out);
  fx.ew.connect(fx.pd);
  applyFx(true);
  genDemos();
  loadProgBufs(drumPrograms.cur);
}
function applyFx(ir) {
  if (!audioCtx || !fx.f) return;
  const F = drumPrograms.fx,
    t = audioCtx.currentTime,
    tc = applyFx.slow ? 0.12 : 0.015,
    s = (p, v) => p.setTargetAtTime(v, t, tc);
  applyFx.slow = false;
  s(fx.inG.gain, F.on ? 1 : 0);
  s(fx.byp.gain, F.on ? 0 : 1);
  if (fx.f.type !== F.ftype) fx.f.type = F.ftype;
  s(fx.f.frequency, F.fcut);
  s(fx.f.Q, F.fres);
  const k = F.drive * 60;
  if (F.drive !== lastDrive) {
    lastDrive = F.drive;
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    fx.shp.curve = c;
  }
  s(fx.post.gain, 1 / Math.sqrt(1 + k));
  s(fx.rw.gain, F.rmix * 1.4);
  s(fx.pd.delayTime, F.rpre);
  s(fx.ew.gain, F.emix);
  s(fx.d.delayTime, F.etime);
  s(fx.fb.gain, F.efb);
  if (ir) {
    clearTimeout(irT);
    irT = setTimeout(makeIR, ir === true ? 0 : 220);
  }
}
async function makeIR() {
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
    fx.conv.buffer = await c.startRendering();
  } catch (e) {
    console.warn(e);
  }
}

// --- esecuzione ---
const pv = {};
function padTrig(i, vel = 1) {
  initAudio();
  if (fadeT) fadeCancel();
  const p = curProg().pads[i],
    buf = getBuf(drumPrograms.cur, i, p.rev);
  flash(i);
  if (!buf) return;
  if (p.mode === "loop" && pv[i]) {
    padStop(i, 0.05);
    return;
  }
  if (p.choke)
    curProg().pads.forEach((q, j) => {
      if (j !== i && q.choke === p.choke && pv[j]) padStop(j, 0.03);
    });
  if (pv[i]) padStop(i, 0.012);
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
  pv[i] = v;
  setOn(i, true);
  src.onended = () => {
    if (pv[i] === v) {
      delete pv[i];
      setOn(i, false);
    }
  };
}
function padStop(i, rel) {
  const v = pv[i];
  if (!v) return;
  delete pv[i];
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
  Object.keys(pv).forEach((k) => padStop(+k, 0.04));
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
    psel = i;
    padTrig(i);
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
  const ka = bkey(pi, a),
    kb = bkey(pi, b),
    ba = bufs[ka],
    bb = bufs[kb];
  if (bb) bufs[ka] = bb;
  else delete bufs[ka];
  if (ba) bufs[kb] = ba;
  else delete bufs[kb];
  psel = b;
  savePD();
  renderPad();
  lcdMsg("PAD " + (a + 1) + " ⇄ PAD " + (b + 1));
  const da = await idbGet(ka),
    dbb = await idbGet(kb);
  if (dbb) await idbPut(ka, dbb);
  else await idbDel(ka);
  if (da) await idbPut(kb, da);
  else await idbDel(kb);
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
const PFOOT = {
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
          ? "EDIT · PAD " + (psel + 1)
          : "PAD " + (psel + 1) + " · " + (curPad().name || "VUOTO");
  padEls.forEach((b, i) => {
    const p = pr.pads[i],
      h = hasSound(p);
    b.style.setProperty("--c", p.color);
    b.querySelector(".plab").textContent = p.name || "VUOTO";
    b.classList.toggle("empty", !h);
    b.classList.toggle("sel", i === psel);
    b.querySelector(".pm").textContent = h ? MI[p.mode] : "";
    b.setAttribute("aria-label", "Pad " + (i + 1) + ": " + (p.name || "vuoto"));
  });
  $("#pfootTxt").textContent = PFOOT[view];
  try {
    slRefresh();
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
  psel = 0;
  const sc = drumPrograms.progs[n].scene;
  if (sc && drumPrograms.scenes[sc]) applyScene(sc, true);
  savePD();
  renderPad();
  loadProgBufs(n);
}

// edit
const padKR = [];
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
    savePD();
  },
});
const PK = (label, key, o) =>
  padKR.push(
    knob(
      $("#pknobs"),
      Object.assign(
        {
          label,
          get: () => curPad()[key],
          set: (v) => {
            curPad()[key] = v;
          },
          after: savePD,
        },
        o,
      ),
    ),
  );
PK("Volume", "vol", { min: 0, max: 1.5, def: 0.8, fmt: formatPercent });
PK("Intonaz.", "tune", { min: -24, max: 24, step: 1, def: 0, fmt: (v) => (v > 0 ? "+" : "") + v + " st" });
PK("Attacco", "att", { min: 0, max: 2, pow: 3, def: 0, fmt: formatTime });
PK("Rilascio", "rel", { min: 0.005, max: 4, pow: 3, def: 0.15, fmt: formatTime });
PK("Pan", "pan", {
  min: -1,
  max: 1,
  def: 0,
  fmt: (v) => (Math.abs(v) < 0.05 ? "C" : (v < 0 ? "S " : "D ") + Math.round(Math.abs(v) * 100)),
});
padKR.push(
  seg(
    $("#pmodeSeg"),
    [
      ["one", "ONE-SHOT"],
      ["gate", "GATE"],
      ["loop", "LOOP"],
    ],
    () => curPad().mode,
    (v) => {
      if (pv[psel]) padStop(psel, 0.03);
      curPad().mode = v;
      savePD();
      renderPad();
    },
  ),
);
padKR.push(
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
      savePD();
    },
  ),
);
PCOL.forEach(([n, hex]) => {
  const b = document.createElement("button");
  b.style.background = hex;
  b.dataset.c = hex;
  b.setAttribute("aria-label", "Colore " + n);
  b.onclick = () => {
    curPad().color = hex;
    savePD();
    renderPad();
  };
  $("#psw").appendChild(b);
});
$("#ptitle").addEventListener("input", (e) => {
  curPad().name = e.target.value.toUpperCase().slice(0, 10);
  savePD();
  renderPad();
});
$("#pRev").onclick = () => {
  curPad().rev = !curPad().rev;
  savePD();
  renderPad();
};
function renderEdit() {
  const p = curPad(),
    ti = $("#ptitle");
  if (document.activeElement !== ti) ti.value = p.name;
  $("#psw")
    .querySelectorAll("button")
    .forEach((b) => b.classList.toggle("on", b.dataset.c === p.color));
  const b = audioCtx ? getBuf(drumPrograms.cur, psel, false) : null;
  $("#pfile").textContent = p.emb
    ? "trivella (registrazione)" + (b ? " · " + b.duration.toFixed(1) + " s" : "")
    : p.demo
      ? "suono di prova (sintetizzato)" + (b ? " · " + b.duration.toFixed(1) + " s" : "")
      : p.file
        ? p.file + (b ? " · " + b.duration.toFixed(1) + " s" : " · caricamento…")
        : "nessun campione: tocca CARICA";
  $("#pRev").classList.toggle("on", !!p.rev);
  {
    const m = drumPrograms.padMidi[psel];
    $("#pMidiN").textContent = "MIDI ♪ " + (m ? m.note + (m.ch !== 10 ? " c" + m.ch : "") : 36 + psel);
    $("#pUnlink").hidden = !m;
  }
  $("#pRemove").textContent = "✕";
  padKR.forEach((f) => f());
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
const fileIn = document.createElement("input");
fileIn.type = "file";
fileIn.accept = "audio/*,.wav,.mp3,.aif,.aiff,.m4a,.ogg,.flac";
fileIn.style.display = "none";
document.body.appendChild(fileIn);
$("#pLoad").onclick = () => {
  initAudio();
  fileIn.click();
};
fileIn.onchange = async () => {
  const f = fileIn.files[0];
  fileIn.value = "";
  if (!f) return;
  initAudio();
  const pi = drumPrograms.cur,
    i = psel;
  lcdMsg("CARICO…");
  try {
    const ab = await f.arrayBuffer(),
      buf = await audioCtx.decodeAudioData(ab.slice(0)),
      k = bkey(pi, i);
    bufs[k] = buf;
    await idbPut(k, ab);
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
    savePD();
    lcdMsg("CARICATO ✓");
    renderPad();
  } catch (e) {
    console.warn(e);
    lcdMsg("FILE NON LEGGIBILE");
  }
};
$("#pListen").addEventListener("pointerdown", (e) => {
  e.preventDefault();
  padTrig(psel);
});
["pointerup", "pointercancel"].forEach((ev) => $("#pListen").addEventListener(ev, () => padRelease(psel)));
let rmArm = 0;
$("#pRemove").onclick = () => {
  const p = curPad();
  if (!hasSound(p)) return;
  if (Date.now() - rmArm > 2500) {
    rmArm = Date.now();
    $("#pRemove").textContent = "OK?";
    lcdMsg("TOCCA ANCORA PER TOGLIERE");
    return;
  }
  rmArm = 0;
  padStop(psel, 0.03);
  const k = bkey(drumPrograms.cur, psel);
  delete bufs[k];
  idbDel(k);
  p.file = "";
  p.demo = false;
  p.emb = "";
  p.dur = 0;
  savePD();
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
        savePD();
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
      const d = await idbGet(bkey(progSel, i));
      if (d) await idbPut(bkey(dst, i), d);
      if (bufs[bkey(progSel, i)]) bufs[bkey(dst, i)] = bufs[bkey(progSel, i)];
    }
  }
  progSel = dst;
  savePD();
  lcdMsg("COPIATO IN P" + String(dst + 1).padStart(2, "0"));
  renderPad();
};
let clrArm = 0;
$("#prClr").onclick = () => {
  if (Date.now() - clrArm > 2500) {
    clrArm = Date.now();
    $("#prClr").textContent = "CONFERMA?";
    setTimeout(() => ($("#prClr").textContent = "SVUOTA"), 2500);
    return;
  }
  clrArm = 0;
  $("#prClr").textContent = "SVUOTA";
  if (progSel === drumPrograms.cur) padStopAll();
  for (let i = 0; i < 8; i++) {
    delete bufs[bkey(progSel, i)];
    idbDel(bkey(progSel, i));
  }
  drumPrograms.progs[progSel] = newProg(progSel);
  savePD();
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
  OVL = [
    [padEl, 1],
    [polyEl, 2],
    [$("#bassScreen"), 3],
  ];
function placeOvl(dx, anim) {
  const W = innerWidth;
  OVL.forEach(([el, i]) => {
    const x = (i - screen) * W + dx;
    el.style.transition = anim ? "transform .28s cubic-bezier(.2,.8,.2,1)" : "none";
    el.style.transform = "translateX(" + x + "px)";
    if (Math.abs(x) < W) el.style.visibility = "visible";
  });
}
function setScreen(s) {
  screen = clamp(s, 0, 3);
  placeOvl(0, true);
  document.documentElement.style.overflow = screen ? "hidden" : "";
  clearTimeout(setScreen.t);
  setScreen.t = setTimeout(
    () =>
      OVL.forEach(([el, i]) => {
        if (i !== screen) el.style.visibility = "hidden";
      }),
    330,
  );
  if (screen) initAudio();
  if (screen === 1) renderPad();
  if (screen === 2) {
    polyInit();
    yLcd();
  }
  if (screen === 3) {
    bassInit();
    bLcd();
  }
  try {
    slOvr = {};
    slRefresh();
    if (sl3 && slOn) sl3Note("VOLANTE", ["SYNTH", "DRUMPAD", "POLIFONICO", "BASSO"][screen]);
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
      placeOvl(clamp(dx, screen === 3 ? 0 : -W, screen === 0 ? 0 : W), false);
    }
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!drag) return;
    drag = false;
    const dx = e.clientX - sx;
    setScreen(dx < -60 && screen < 3 ? screen + 1 : dx > 60 && screen > 0 ? screen - 1 : screen);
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
addEventListener("resize", () => placeOvl(0, false));

// tastiera del computer: 1–8 sui pad
document.addEventListener("keydown", (e) => {
  if (!screen || e.repeat || e.target.tagName === "INPUT") return;
  const n = +e.key;
  if (n >= 1 && n <= 8) {
    psel = n - 1;
    padTrig(n - 1);
    renderPad();
  }
});
document.addEventListener("keyup", (e) => {
  if (!screen) return;
  const n = +e.key;
  if (n >= 1 && n <= 8) padRelease(n - 1);
});
renderPad();
