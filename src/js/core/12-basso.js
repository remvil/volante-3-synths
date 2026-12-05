// =============== SYNTH BASSO (Volante-B) ===============
const BDEF = {
  w1: "sawtooth",
  w2: "square",
  o2: -12,
  mix2: 0.5,
  det: 0,
  cut: 300,
  res: 6,
  env: 2.5,
  dec: 0.35,
  fs: 0.15,
  a: 0.003,
  s: 0.6,
  r: 0.12,
  drive: 0.25,
  glide: 0.04,
  vol: 0.8,
};
const BPRE = [
  [
    "MOOG ROTONDO",
    { mix2: 0.6, cut: 220, res: 5, env: 2.2, dec: 0.4, fs: 0.2, s: 0.8, drive: 0.2, glide: 0.03 },
  ],
  ["MOOG MORDENTE", { cut: 380, res: 10, env: 3, dec: 0.25, fs: 0.1, s: 0.7, drive: 0.45 }],
  [
    "SUB PROFONDO",
    {
      w1: "sine",
      w2: "triangle",
      o2: 0,
      mix2: 0.4,
      cut: 500,
      res: 0,
      env: 0.3,
      dec: 0.6,
      s: 1,
      r: 0.15,
      drive: 0.1,
    },
  ],
  ["ACIDO", { mix2: 0, cut: 250, res: 18, env: 3.5, dec: 0.2, fs: 0, s: 0.8, drive: 0.5, glide: 0.08 }],
  [
    "FUNK PIZZICATO",
    {
      w1: "square",
      w2: "sawtooth",
      o2: 0,
      det: 8,
      mix2: 0.5,
      cut: 450,
      res: 8,
      env: 3,
      dec: 0.12,
      fs: 0,
      s: 0.4,
      r: 0.08,
      drive: 0.3,
      glide: 0,
    },
  ],
  [
    "SINTETICO 80",
    {
      w1: "square",
      w2: "square",
      mix2: 0.5,
      cut: 600,
      res: 3,
      env: 1.5,
      dec: 0.3,
      fs: 0.3,
      s: 0.9,
      drive: 0.15,
    },
  ],
  [
    "ROMBO",
    {
      w1: "sawtooth",
      w2: "sawtooth",
      o2: 0,
      det: 14,
      mix2: 0.9,
      cut: 350,
      res: 4,
      env: 2,
      dec: 0.5,
      fs: 0.3,
      s: 0.9,
      drive: 0.35,
    },
  ],
  [
    "DITO",
    {
      w1: "triangle",
      w2: "sawtooth",
      o2: 0,
      mix2: 0.3,
      vol: 1,
      cut: 850,
      res: 1,
      env: 1.2,
      dec: 0.4,
      fs: 0.1,
      s: 0.5,
      r: 0.1,
      drive: 0.15,
      glide: 0,
    },
  ],
  [
    "PLETTRO",
    {
      w1: "sawtooth",
      w2: "triangle",
      o2: 0,
      mix2: 0.4,
      cut: 900,
      res: 2,
      env: 2,
      dec: 0.18,
      fs: 0.05,
      s: 0.45,
      r: 0.08,
      drive: 0.2,
      glide: 0,
    },
  ],
  [
    "FRETLESS",
    {
      w1: "triangle",
      w2: "sine",
      o2: 12,
      mix2: 0.2,
      cut: 900,
      res: 3,
      env: 0.8,
      dec: 0.6,
      fs: 0.4,
      a: 0.02,
      s: 0.9,
      r: 0.2,
      drive: 0.1,
      glide: 0.12,
    },
  ],
  [
    "GOMMA",
    {
      w1: "pulse",
      w2: "sine",
      mix2: 0.6,
      cut: 260,
      res: 12,
      env: 2.8,
      dec: 0.22,
      fs: 0.05,
      s: 0.7,
      drive: 0.3,
      glide: 0.06,
    },
  ],
  [
    "DISCO OTTAVE",
    {
      w1: "sawtooth",
      w2: "sawtooth",
      o2: 12,
      mix2: 0.5,
      cut: 700,
      res: 5,
      env: 2,
      dec: 0.15,
      fs: 0,
      s: 0.5,
      r: 0.06,
      drive: 0.2,
      glide: 0,
    },
  ],
  [
    "REESE",
    {
      w1: "sawtooth",
      w2: "sawtooth",
      o2: 0,
      det: 22,
      mix2: 1,
      cut: 420,
      res: 2,
      env: 0.8,
      dec: 0.8,
      fs: 0.6,
      s: 1,
      r: 0.2,
      drive: 0.4,
      glide: 0.05,
    },
  ],
  [
    "QUADRA",
    {
      w1: "square",
      w2: "pulse",
      o2: 0,
      det: 5,
      mix2: 0.5,
      cut: 480,
      res: 6,
      env: 2.2,
      dec: 0.28,
      fs: 0.15,
      s: 0.75,
      drive: 0.25,
    },
  ],
  [
    "SORDINA",
    { mix2: 0.3, cut: 160, res: 2, env: 1, dec: 0.2, fs: 0, s: 0.5, r: 0.06, drive: 0.1, glide: 0 },
  ],
  [
    "POLIZIESCO",
    { mix2: 0.5, cut: 300, res: 12, env: 3.2, dec: 0.22, fs: 0.08, s: 0.6, drive: 0.6, glide: 0.05 },
  ],
  [
    "INSEGUIMENTO",
    {
      w2: "sawtooth",
      det: 6,
      mix2: 0.7,
      cut: 340,
      res: 14,
      env: 3.6,
      dec: 0.15,
      fs: 0.05,
      s: 0.55,
      r: 0.08,
      drive: 0.7,
      glide: 0.03,
    },
  ],
  [
    "NOTTURNO",
    {
      w1: "sine",
      w2: "sawtooth",
      o2: 0,
      mix2: 0.15,
      cut: 400,
      res: 2,
      env: 0.6,
      dec: 0.9,
      fs: 0.4,
      a: 0.01,
      s: 0.9,
      r: 0.4,
      drive: 0.15,
      glide: 0.08,
    },
  ],
  [
    "SLAP SINTETICO",
    {
      w1: "square",
      w2: "sawtooth",
      o2: 12,
      mix2: 0.35,
      cut: 300,
      res: 16,
      env: 4,
      dec: 0.08,
      fs: 0,
      s: 0.5,
      r: 0.08,
      drive: 0.35,
      glide: 0,
    },
  ],
  [
    "TUBA",
    {
      w2: "square",
      o2: 0,
      det: 4,
      mix2: 0.5,
      cut: 250,
      res: 3,
      env: 1.6,
      dec: 0.5,
      fs: 0.5,
      a: 0.04,
      s: 0.9,
      r: 0.15,
      drive: 0.25,
      glide: 0.02,
    },
  ],
];
let bassState = { cur: 0 };
try {
  const s = JSON.parse(localStorage.getItem("v3bass") || "null");
  if (s && typeof s.cur === "number") bassState = s;
} catch (_) {}
let BP = Object.assign({}, BDEF, BPRE[bassState.cur][1], bassState.edit || {}),
  bEdited = !!bassState.edit;
let bSaveT;
const bSave = () => {
  clearTimeout(bSaveT);
  bSaveT = setTimeout(() => {
    try {
      localStorage.setItem("v3bass", JSON.stringify(bassState));
    } catch (_) {}
  }, 300);
};
let bE = null,
  bMW = 0,
  bLastDrive = -1;
const bDown = [];
function bassInit() {
  if (bE) return;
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
  out.connect(comp);
  bend.offset.value = 0;
  bend.connect(o1.detune);
  bend.connect(o2.detune);
  [o1, o2, bend].forEach((n) => n.start(t));
  bE = { o1, o2, g1, g2, pre, sh, f1, f2, vca, out, bend, note: 36 };
  o1.frequency.value = o2.frequency.value = midiNoteToHz(36);
  bassApply();
}
function bFilt(n) {
  return clamp(BP.cut * Math.pow(midiNoteToHz(n) / 65.4, 0.5) * Math.pow(2, bMW * 2.5), 25, 16000);
}
function bassApply() {
  if (!bE) return;
  const t = audioCtx.currentTime;
  setWave(bE.o1, BP.w1);
  setWave(bE.o2, BP.w2);
  bE.o2.detune.setTargetAtTime(BP.o2 * 100 + BP.det, t, 0.01);
  bE.g1.gain.setTargetAtTime(0.6, t, 0.01);
  bE.g2.gain.setTargetAtTime(BP.mix2 * 0.6, t, 0.01);
  if (BP.drive !== bLastDrive) {
    bLastDrive = BP.drive;
    const k = 1 + BP.drive * 10,
      c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = Math.tanh(k * x) / Math.tanh(k);
    }
    bE.sh.curve = c;
  }
  bE.pre.gain.setTargetAtTime(0.45 / (1 + BP.drive * 0.5), t, 0.01);
  const ff = bFilt(bE.note);
  bE.f1.frequency.setTargetAtTime(ff, t, 0.01);
  bE.f2.frequency.setTargetAtTime(ff, t, 0.01);
  bE.f1.Q.setTargetAtTime(BP.res * 0.3, t, 0.01);
  bE.f2.Q.setTargetAtTime(BP.res, t, 0.01);
  bE.out.gain.setTargetAtTime(BP.vol / (1 + BP.res * 0.05), t, 0.02);
}
function bassNote(n, vel, legato) {
  const t = audioCtx.currentTime,
    f = midiNoteToHz(n),
    gl = legato && BP.glide > 0.005;
  bE.note = n;
  [bE.o1.frequency, bE.o2.frequency].forEach((p) => {
    if (gl) {
      holdParamAt(p, t);
      p.setTargetAtTime(f, t, BP.glide / 3);
    } else {
      p.cancelScheduledValues(t);
      p.setValueAtTime(f, t);
    }
  });
  const ff = bFilt(n);
  [bE.f1, bE.f2].forEach((fl) => {
    holdParamAt(fl.frequency, t);
    fl.frequency.setTargetAtTime(ff, t, gl ? BP.glide / 3 : 0.002);
  });
  if (legato) return;
  const pk = 0.55 + 0.45 * vel,
    g = bE.vca.gain;
  holdParamAt(g, t);
  g.linearRampToValueAtTime(pk, t + Math.max(0.002, BP.a));
  g.setTargetAtTime(BP.s * pk, t + BP.a, BP.dec / 3 + 0.001);
  const fp = BP.env * 1200 * (0.7 + 0.3 * vel);
  [bE.f1.detune, bE.f2.detune].forEach((d) => {
    holdParamAt(d, t);
    d.linearRampToValueAtTime(fp, t + 0.004);
    d.setTargetAtTime(fp * BP.fs, t + 0.004, BP.dec / 3 + 0.001);
  });
}
function bassRelease() {
  const t = audioCtx.currentTime;
  holdParamAt(bE.vca.gain, t);
  bE.vca.gain.setTargetAtTime(0, t, BP.r / 3 + 0.001);
  [bE.f1.detune, bE.f2.detune].forEach((d) => {
    holdParamAt(d, t);
    d.setTargetAtTime(0, t, BP.r / 3 + 0.001);
  });
}
function bKey(n, on, vel = 0.8) {
  initAudio();
  bassInit();
  if (on) {
    if (bDown.includes(n)) return;
    const leg = bDown.length > 0;
    bDown.push(n);
    bMark(n, true);
    bassNote(n, vel, leg);
  } else {
    const i = bDown.indexOf(n);
    if (i < 0) return;
    bDown.splice(i, 1);
    bMark(n, false);
    if (bDown.length) bassNote(bDown[bDown.length - 1], vel, true);
    else bassRelease();
  }
}
function bassMW(v) {
  bMW = v;
  bassApply();
}
function bChanged() {
  bassApply();
  bEdited = true;
  bassState.edit = Object.assign({}, BP);
  bSave();
  bLcd();
}
function bLoad(i) {
  bassState.cur = ((i % 20) + 20) % 20;
  BP = Object.assign({}, BDEF, BPRE[bassState.cur][1]);
  bEdited = false;
  delete bassState.edit;
  bSave();
  renders.forEach((f) => f());
  bassApply();
  bLcd();
  bPresR();
}
function bLcd() {
  $("#blA").textContent = String(bassState.cur + 1).padStart(2, "0");
  $("#blB").textContent = BPRE[bassState.cur][0];
  $("#blC").textContent = bEdited ? "MOD" : "";
}
// controlli
const BK = (label, key, o) =>
  knob(
    $("#bknobs"),
    Object.assign(
      {
        label,
        get: () => BP[key],
        set: (v) => {
          BP[key] = v;
        },
        def: BDEF[key],
        after: bChanged,
      },
      o,
    ),
  );
BK("Taglio", "cut", { min: 40, max: 4000, exp: 1, fmt: formatHz });
BK("Risonanza", "res", { min: 0, max: 20, fmt: (v) => v.toFixed(1) });
BK("Inviluppo", "env", { min: 0, max: 5, fmt: (v) => v.toFixed(1) + "ott" });
BK("Decad.", "dec", { min: 0.03, max: 2, pow: 2, fmt: formatTime });
BK("Glide", "glide", { min: 0, max: 0.5, pow: 2, fmt: formatTime });
BK("Drive", "drive", { min: 0, max: 1, fmt: formatPercent });
BK("Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
function bPresR() {
  const g = $("#bpresets");
  g.innerHTML = "";
  BPRE.forEach(([n], i) => {
    const b = document.createElement("button");
    b.className = "bp" + (i === bassState.cur ? " on" : "");
    b.innerHTML = "<i>" + String(i + 1).padStart(2, "0") + "</i>";
    b.appendChild(document.createTextNode(n));
    b.title = n;
    b.onclick = () => {
      initAudio();
      bLoad(i);
    };
    g.appendChild(b);
  });
}
bPresR();
bLcd();
$("#bPrev").onclick = () => bLoad(bassState.cur - 1);
$("#bNext").onclick = () => bLoad(bassState.cur + 1);
$("#bStop").onclick = () => {
  bDown.slice().forEach((n) => bMark(n, false));
  bDown.length = 0;
  if (bE) bassRelease();
};
// tastiera: 3 ottave in orizzontale sul telefono, 4 sul computer
const bkbd = $("#bkbd"),
  bPtrs = new Map();
let bKeys = {},
  bOct = 0;
const bNK = () => (innerWidth >= 1200 ? 49 : matchMedia("(orientation:landscape)").matches ? 37 : 25);
const bBase = () => 24 + bOct * 12;
function bBuild() {
  bkbd.innerHTML = "";
  bKeys = {};
  const blk = [1, 3, 6, 8, 10],
    wh = [],
    NK = bNK();
  for (let i = 0; i < NK; i++) if (!blk.includes(i % 12)) wh.push(i);
  const W = 100 / wh.length;
  wh.forEach((i) => {
    const d = document.createElement("div");
    d.className = "w";
    d.dataset.i = i;
    if (i % 12 === 0) d.textContent = "C" + (Math.floor((bBase() + i) / 12) - 1);
    bkbd.appendChild(d);
    bKeys[i] = d;
  });
  for (let i = 0; i < NK; i++)
    if (blk.includes(i % 12)) {
      const wi = wh.indexOf(i - 1),
        d = document.createElement("div");
      d.className = "b";
      d.dataset.i = i;
      d.style.left = (wi + 1) * W - W * 0.31 + "%";
      d.style.width = W * 0.62 + "%";
      bkbd.appendChild(d);
      bKeys[i] = d;
    }
  bDown.forEach((n) => bMark(n, true));
}
function bMark(n, on) {
  const k = bKeys[n - bBase()];
  if (k) k.classList.toggle("down", on);
}
function bTrack(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY),
    k = t && t.closest && t.closest(".w,.b"),
    n = k && bkbd.contains(k) ? bBase() + +k.dataset.i : null,
    prev = bPtrs.get(e.pointerId);
  if (prev === n) return;
  if (prev != null) bKey(prev, false);
  if (n != null) bKey(n, true);
  bPtrs.set(e.pointerId, n);
}
bkbd.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  try {
    bkbd.setPointerCapture(e.pointerId);
  } catch (_) {}
  bPtrs.set(e.pointerId, null);
  bTrack(e);
});
bkbd.addEventListener("pointermove", (e) => {
  if (bPtrs.has(e.pointerId)) bTrack(e);
});
const bUp = (e) => {
  const p = bPtrs.get(e.pointerId);
  if (p != null) bKey(p, false);
  bPtrs.delete(e.pointerId);
};
bkbd.addEventListener("pointerup", bUp);
bkbd.addEventListener("pointercancel", bUp);
bBuild();
let bLastNK = bNK();
addEventListener("resize", () => {
  const n = bNK();
  if (n !== bLastNK) {
    bLastNK = n;
    bBuild();
  }
});
const bOctR = () => {
  $("#bOctV").textContent = (bOct > 0 ? "+" : "") + bOct;
  bBuild();
};
$("#bOctDn").onclick = () => {
  if (bOct > -1) {
    bOct--;
    bOctR();
  }
};
$("#bOctUp").onclick = () => {
  if (bOct < 2) {
    bOct++;
    bOctR();
  }
};
const bWP = wheel($("#bPitchW"), true, (v) => {
  if (bE) bE.bend.offset.setTargetAtTime(v * 200, audioCtx.currentTime, 0.008);
});
regWheel("bknobs:Ruota pitch:0", "Ruota pitch", $("#bPitchW"), bWP);
// MIDI di base per il basso
const DEF_BASS = {
  21: "bknobs:Taglio:0",
  22: "bknobs:Risonanza:0",
  23: "bknobs:Inviluppo:0",
  24: "bknobs:Decad.:0",
  25: "bknobs:Glide:0",
  26: "bknobs:Drive:0",
  27: "bknobs:Volume:0",
  7: "bknobs:Volume:0",
};
