// =============== UI ===============
const $ = (s) => document.querySelector(s);
const renders = [];
const fmtT = (v) => (v < 1 ? Math.round(v * 1000) + "ms" : v.toFixed(2) + "s");
const fmtHz = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v) + "");
const pct = (v) => Math.round(v * 100) + "";
const NN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const nName = (n) => NN[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

const KREG = {};
function knob(parent, o) {
  const w = document.createElement("div");
  w.className = "knob";
  let ticks = "";
  for (let i = 0; i < 11; i++)
    ticks += '<i class="tk" style="transform:rotate(' + (-135 + 27 * i) + 'deg)"></i>';
  w.innerHTML =
    '<div class="kwrap">' +
    ticks +
    '<div class="dial"><div class="cap"></div><div class="ptr"></div></div></div><div class="kl">' +
    o.label +
    '</div><div class="kv"></div>';
  parent.appendChild(w);
  const wrap = w.firstChild,
    dial = wrap.querySelector(".dial"),
    kv = w.lastChild,
    { min, max } = o,
    pw = o.pow || 1;
  const toN = (v) =>
    o.exp ? Math.log(v / min) / Math.log(max / min) : Math.pow((v - min) / (max - min), 1 / pw);
  const fromN = (n) => {
    let v = o.exp ? min * Math.pow(max / min, n) : min + (max - min) * Math.pow(n, pw);
    return o.step ? Math.round(v / o.step) * o.step : v;
  };
  const render = () => {
    const n = clamp(toN(o.get()), 0, 1);
    dial.style.setProperty("--r", -135 + 270 * n + "deg");
    kv.textContent = o.fmt(o.get());
  };
  let sy,
    sn,
    lastTap = 0;
  wrap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    if (learnMode) {
      armKnob(w.dataset.kid);
      return;
    }
    wrap.setPointerCapture(e.pointerId);
    sy = e.clientY;
    sn = clamp(toN(o.get()), 0, 1);
    w.classList.add("act");
    const tm = performance.now();
    if (tm - lastTap < 300) {
      o.set(o.def);
      render();
      o.after && o.after();
    }
    lastTap = tm;
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!wrap.hasPointerCapture(e.pointerId)) return;
    const sens = e.pointerType === "mouse" ? 180 : 150;
    o.set(fromN(clamp(sn + (sy - e.clientY) / sens, 0, 1)));
    render();
    o.after && o.after();
  });
  const end = () => w.classList.remove("act");
  wrap.addEventListener("pointerup", end);
  wrap.addEventListener("pointercancel", end);
  const kb = ((parent.id ? parent : parent.closest("[id]")) || { id: "x" }).id + ":" + o.label;
  let kid = kb + ":0",
    kd = 0;
  while (KREG[kid]) kid = kb + ":" + ++kd;
  w.dataset.kid = kid;
  KREG[kid] = { o, toN, fromN, render, w };
  renders.push(render);
  render();
  return render;
}
const ICONS = {
  sine: "M1 6 Q6.5 -4 12 6 T23 6",
  triangle: "M1 6 L6.5 1 L17.5 11 L23 6",
  shark: "M1 11 Q8 10 12 1 L12 11 Q19 10 23 1",
  sawtooth: "M1 11 L12 1 V11 L23 1 V11",
  square: "M1 11 V1 H12 V11 H23 V1",
  pulse: "M1 11 V1 H4 V11 H12 V1 H15 V11 H23",
};
const WNAME = {
  sine: "Sinusoide",
  triangle: "Triangolo",
  shark: "Sharktooth",
  sawtooth: "Dente di sega",
  square: "Quadra",
  pulse: "Impulso stretto",
};
function seg(parent, items, get, set) {
  const s = document.createElement("div");
  s.className = "seg";
  items.forEach((it) => {
    const [val, label] = Array.isArray(it) ? it : [it, null];
    const b = document.createElement("button");
    b.dataset.v = val;
    if (label != null) b.textContent = label;
    else {
      b.title = WNAME[val] || val;
      b.innerHTML = '<svg viewBox="0 0 24 12"><path d="' + ICONS[val] + '"/></svg>';
    }
    b.onclick = () => {
      initAudio();
      set(val);
      render();
    };
    s.appendChild(b);
  });
  const render = () =>
    s.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v == String(get())));
  parent.appendChild(s);
  renders.push(render);
  render();
  return render;
}

// oscillatori
const FOOT = ["32′", "16′", "8′", "4′", "2′"];
P.osc.forEach((_, i) => {
  const row = document.createElement("div");
  row.className = "oscrow";
  $("#oscs").appendChild(row);
  const b = document.createElement("button");
  b.className = "rocker";
  b.innerHTML = "<i></i>OSC " + (i + 1);
  row.appendChild(b);
  const r = () => {
    b.classList.toggle("on", !!P.osc[i].on);
    row.classList.toggle("off", !P.osc[i].on);
  };
  b.onclick = () => {
    initAudio();
    P.osc[i].on = P.osc[i].on ? 0 : 1;
    r();
    applyGlobals();
  };
  renders.push(r);
  r();
  seg(
    row,
    ["sine", "triangle", "shark", "sawtooth", "square", "pulse"],
    () => P.osc[i].wave,
    (w) => {
      P.osc[i].wave = w;
      applyGlobals();
    },
  );
  knob(row, {
    label: "Piedi",
    min: 0,
    max: 4,
    step: 1,
    def: 2,
    get: () => P.osc[i].foot,
    set: (v) => {
      P.osc[i].foot = v;
    },
    fmt: (v) => FOOT[v],
    after: () => {
      if (ac) voices.forEach((v) => v.setNote(v.note, now(), 0));
    },
  });
  knob(row, {
    label: "Intonaz.",
    min: -12,
    max: 12,
    def: 0,
    get: () => P.osc[i].tune,
    set: (v) => {
      P.osc[i].tune = Math.abs(v) < 0.04 ? 0 : v;
    },
    fmt: (v) => (v > 0 ? "+" : "") + v.toFixed(2),
    after: applyGlobals,
  });
  knob(row, {
    label: "Livello",
    min: 0,
    max: 1,
    def: 0.6,
    get: () => P.osc[i].lvl,
    set: (v) => (P.osc[i].lvl = v),
    fmt: pct,
    after: applyGlobals,
  });
});
const K = (id, label, key, o, isR = false) =>
  knob(
    $(id),
    Object.assign(
      {
        label,
        get: () => (isR ? R : P)[key],
        set: (v) => {
          (isR ? R : P)[key] = v;
        },
        def: (isR ? RDEF : DEFAULT)[key],
        after: applyGlobals,
      },
      o,
    ),
  );
K("#mix", "Rumore", "noise", { min: 0, max: 1, fmt: pct });
K("#mix", "Volume", "vol", { min: 0, max: 1, fmt: pct });
knob(Object.assign(document.createElement("div"), { id: "mix" }), {
  label: "Master",
  min: 0,
  max: 1.2,
  def: 1,
  get: () => MV,
  set: (v) => {
    MV = v;
  },
  fmt: pct,
  after: () => {
    applyMV();
    mfadR();
  },
});
function applyMV() {
  if (mvol) mvol.gain.setTargetAtTime(MV, ac.currentTime, 0.02);
  try {
    localStorage.setItem("v3mv", MV);
  } catch (_) {}
}
function mfadR() {
  document.querySelectorAll(".mfad").forEach((f) => {
    const p = (MV / 1.2) * 100;
    f.querySelector(".mfill").style.width = p + "%";
    f.querySelector(".mthumb").style.left = p + "%";
    f.querySelector(".mval").textContent = Math.round(MV * 100);
    f.setAttribute("aria-valuenow", Math.round(MV * 100));
  });
}
function setMV(v) {
  MV = Math.round(clamp(v, 0, 1.2) * 100) / 100;
  if (Math.abs(MV - 1) < 0.03) MV = 1;
  applyMV();
  mfadR();
  const k = KREG["mix:Master:0"];
  if (k) k.render();
}
document.querySelectorAll(".mfad").forEach((f) => {
  const tr = f.querySelector(".mtrack"),
    at = (e) => {
      const r = tr.getBoundingClientRect();
      setMV(((e.clientX - r.left) / r.width) * 1.2);
    };
  let lastTap = 0;
  f.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (learnMode) {
      armKnob("mix:Master:0");
      document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
      return;
    }
    f.setPointerCapture(e.pointerId);
    f.classList.add("act");
    const t = performance.now();
    if (t - lastTap < 300) {
      setMV(1);
      lastTap = 0;
      return;
    }
    lastTap = t;
    at(e);
  });
  f.addEventListener("pointermove", (e) => {
    if (f.hasPointerCapture(e.pointerId)) {
      e.stopPropagation();
      at(e);
    }
  });
  const end = () => f.classList.remove("act");
  f.addEventListener("pointerup", end);
  f.addEventListener("pointercancel", end);
  f.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      setMV(MV + 0.05);
      e.preventDefault();
      e.stopPropagation();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      setMV(MV - 0.05);
      e.preventDefault();
      e.stopPropagation();
    }
  });
});
mfadR();
K("#filt", "Taglio", "cutoff", { min: 40, max: 16000, exp: 1, fmt: fmtHz });
K("#filt", "Enfasi", "res", { min: 0, max: 22, fmt: (v) => v.toFixed(1) });
K("#filt", "Drive", "drive", { min: 1, max: 8, pow: 1.6, fmt: (v) => v.toFixed(1) });
K("#filt", "Inviluppo", "famt", { min: 0, max: 5, fmt: (v) => v.toFixed(1) + "ott" });
K("#filt", "Tastiera", "kt", { min: 0, max: 1, fmt: pct });
const envAfter = () => {
  drawEnv("#envF", P.fa, P.fd, P.fs, P.fr);
  drawEnv("#envA", P.aa, P.ad, P.as, P.ar);
};
[
  ["fa", "Attacco"],
  ["fd", "Decad."],
  ["fs", "Sostegno"],
  ["fr", "Rilascio"],
].forEach(([k, l]) =>
  K(
    "#fenv",
    l,
    k,
    k === "fs"
      ? { min: 0, max: 1, fmt: pct, after: envAfter }
      : { min: 0.001, max: 5, pow: 3, fmt: fmtT, after: envAfter },
  ),
);
[
  ["aa", "Attacco"],
  ["ad", "Decad."],
  ["as", "Sostegno"],
  ["ar", "Rilascio"],
].forEach(([k, l]) =>
  K(
    "#aenv",
    l,
    k,
    k === "as"
      ? { min: 0, max: 1, fmt: pct, after: envAfter }
      : { min: 0.001, max: 6, pow: 3, fmt: fmtT, after: envAfter },
  ),
);
K("#lfo", "Velocità", "lfoRate", { min: 0.05, max: 25, exp: 1, fmt: (v) => v.toFixed(v < 1 ? 2 : 1) + "Hz" });
K("#lfo", "→ Pitch", "lfoPitch", { min: 0, max: 1200, pow: 2, fmt: (v) => Math.round(v) + "ct" });
K("#lfo", "→ Filtro", "lfoFilt", { min: 0, max: 4800, pow: 2, fmt: (v) => Math.round(v) + "ct" });
seg(
  $("#lfoWave"),
  ["sine", "triangle", "sawtooth", "square"],
  () => P.lfoWave,
  (w) => {
    P.lfoWave = w;
    applyGlobals();
  },
);
K("#perf", "Glide", "glide", { min: 0, max: 2, pow: 3, fmt: fmtT });
K("#perf", "Bend", "bendR", { min: 1, max: 24, step: 1, fmt: (v) => "±" + v + "st" });
K("#echo", "Tempo", "dTime", { min: 0.04, max: 1.2, fmt: fmtT });
K("#echo", "Ripetiz.", "dFb", { min: 0, max: 0.9, fmt: pct });
K("#echo", "Mix", "dMix", { min: 0, max: 1, fmt: pct });
const KR = (label, key, o) => K("#clk", label, key, Object.assign({ after: clkR }, o), true);
KR("Tempo", "bpm", { min: 40, max: 240, step: 1, fmt: (v) => v + " bpm" });
KR("Swing", "swing", { min: 0, max: 0.5, fmt: (v) => Math.round(50 + v * 50) + "%" });
KR("Gate", "gate", { min: 0.05, max: 1, fmt: pct });
KR("Divisione", "rate", { min: 0, max: 5, step: 1, fmt: (v) => RATES[v][0] });
KR("Passi", "len", {
  min: 1,
  max: 8,
  step: 1,
  fmt: (v) => v + "",
  after: () => {
    if (sel >= R.len) sel = 0;
    renderPads();
  },
});

function drawEnv(sel, a, d, s, r) {
  const W = 240,
    H = 40,
    sq = Math.sqrt,
    u = (W - 4) / (sq(a) + sq(d) + sq(r) + 0.9);
  let x = 2;
  const pts = [[x, H - 2]];
  x += sq(a) * u;
  pts.push([x, 3]);
  x += sq(d) * u;
  const sy = H - 2 - s * (H - 5);
  pts.push([x, sy]);
  x += 0.9 * u;
  pts.push([x, sy]);
  x += sq(r) * u;
  pts.push([x, H - 2]);
  $(sel + " polyline").setAttribute("points", pts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "));
}
envAfter();

// schede
const tabs = $("#tabs");
let curTab = "osc";
document.querySelectorAll(".mod[data-t]").forEach((m) => {
  const b = document.createElement("button");
  b.textContent = m.dataset.t.toUpperCase();
  b.dataset.p = m.dataset.p;
  b.onclick = () => setTab(m.dataset.p);
  tabs.appendChild(b);
});
function setTab(p) {
  curTab = p;
  document.querySelectorAll(".mod").forEach((m) => m.classList.toggle("show", m.dataset.p === p));
  tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.p === p));
}
setTab("osc");

// preset
Object.keys(PRESETS).forEach((name) => {
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = name;
  b.onclick = () => {
    initAudio();
    const wasPlaying = playing;
    voices.slice().forEach((v) => v.stop());
    P = merge(DEFAULT, PRESETS[name]);
    document.querySelectorAll("#presets .btn").forEach((x) => x.classList.toggle("on", x === b));
    renders.forEach((f) => f());
    envAfter();
    monoR();
    applyGlobals();
    if (wasPlaying) slidePrev = null;
  };
  $("#presets").appendChild(b);
});

// trasporto
seg(
  $("#modeSeg"),
  [
    ["keys", "TASTI"],
    ["arp", "ARP"],
    ["seq", "SEQ"],
  ],
  () => mode,
  (m) => {
    if (m === mode) return;
    panic();
    mode = m;
    modeR();
  },
);
function modeR() {
  $("#seqRow").classList.toggle("show", mode === "seq");
  $("#arpRow").classList.toggle("show", mode === "arp");
  $("#play").style.display = mode === "seq" ? "" : "none";
  padR();
}
const playR = () => {
  $("#play").textContent = playing ? "■" : "▶";
  $("#play").classList.toggle("on", playing);
};
$("#play").onclick = () => {
  playing ? stopClock() : startClock();
};
function clkR() {
  $("#bpmV").textContent = R.bpm;
}
const setBpm = (v) => {
  R.bpm = clamp(Math.round(v), 40, 240);
  clkR();
  renders.forEach((f) => f());
};
let rep;
const press = (el, fn) => {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fn();
    let d = 380;
    const go = () => {
      fn();
      d = Math.max(40, d * 0.8);
      rep = setTimeout(go, d);
    };
    rep = setTimeout(go, d);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
    el.addEventListener(ev, () => clearTimeout(rep)),
  );
};
press($("#bpmDn"), () => setBpm(R.bpm - 1));
press($("#bpmUp"), () => setBpm(R.bpm + 1));
let taps = [];
$("#tap").onclick = () => {
  const t = performance.now();
  taps = taps.filter((x) => t - x < 2500);
  taps.push(t);
  if (taps.length > 1) {
    const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1);
    setBpm(60000 / iv);
  }
};
const monoR = () => {
  $("#mono").textContent = P.mono ? "MONO" : "POLI";
  $("#mono").classList.toggle("on", P.mono);
};
$("#mono").onclick = () => {
  voices.slice().forEach((v) => v.stop());
  P.mono = !P.mono;
  monoR();
};
$("#hold").onclick = () => {
  holdOn = !holdOn;
  $("#hold").classList.toggle("on", holdOn);
  if (!holdOn) releaseUnheld();
};
$("#panic").onclick = panic;
const octR = () => {
  $("#octV").textContent = (oct > 0 ? "+" : "") + oct;
  buildKbd();
};
$("#octDn").onclick = () => {
  if (oct > -2) {
    oct--;
    octR();
  }
};
$("#octUp").onclick = () => {
  if (oct < 2) {
    oct++;
    octR();
  }
};
seg(
  $("#arpSeg"),
  [
    ["up", "↑"],
    ["down", "↓"],
    ["ud", "↕"],
    ["rnd", "?"],
    ["ord", "1·2·3"],
  ],
  () => R.arpPat,
  (v) => (R.arpPat = v),
);
seg(
  $("#arpOctSeg"),
  [
    [1, "1"],
    [2, "2"],
    [3, "3"],
  ],
  () => R.arpOct,
  (v) => (R.arpOct = +v),
);

// sequencer
seg(
  $("#toolSeg"),
  [
    ["sel", "NOTA"],
    ["on", "ON"],
    ["acc", "ACC"],
    ["sl", "SLIDE"],
  ],
  () => tool,
  (v) => {
    tool = v;
    renderPads();
  },
);
$("#rec").onclick = () => {
  rec = !rec;
  $("#rec").classList.toggle("on", rec);
  renderPads();
};
const trR = () => {
  $("#trV").textContent = "TR " + (trans > 0 ? "+" : "") + trans;
  $("#trV").classList.toggle("on", trans !== 0);
};
$("#trV").onclick = () => {
  trans = 0;
  trR();
};
const pads = [];
for (let i = 0; i < 8; i++) {
  const p = document.createElement("button");
  p.className = "pad";
  $("#pads").appendChild(p);
  pads.push(p);
  p.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    const s = steps[i];
    if (tool === "sel") {
      sel = i;
      if (!rec && !playing && s.on) {
        engOn(s.n + trans, now(), { acc: s.acc });
        engOff(s.n + trans, now() + 0.2);
      }
    } else if (tool === "on") s.on = s.on ? 0 : 1;
    else if (tool === "acc") s.acc = s.acc ? 0 : 1;
    else if (tool === "sl") s.sl = s.sl ? 0 : 1;
    renderPads();
  });
}
function renderPads() {
  pads.forEach((p, i) => {
    const s = steps[i];
    p.className =
      "pad" +
      (s.on ? "" : " off") +
      (i === sel && (rec || tool === "sel") ? " sel" : "") +
      (i >= R.len ? " out" : "") +
      (i === curStep ? " cur" : "");
    p.innerHTML =
      '<i class="pl"></i><b>' +
      (s.on ? nName(s.n) : "—") +
      "</b><em>" +
      (s.acc ? "●" : "") +
      (s.sl ? " ⌒" : "") +
      "</em>";
  });
}
let curStep = -1;
function setCur(i) {
  if (i === curStep) return;
  curStep = i;
  pads.forEach((p, k) => p.classList.toggle("cur", k === i));
}
const MINOR = [0, 3, 5, 7, 10, 12, 15];
$("#rnd").onclick = () => {
  const root = steps[0].n;
  steps.forEach((s, i) => {
    s.n =
      i === 0
        ? root
        : root + MINOR[Math.floor(Math.random() * MINOR.length)] - (Math.random() < 0.25 ? 12 : 0);
    s.on = i === 0 || Math.random() > 0.2 ? 1 : 0;
    s.acc = Math.random() < 0.25 ? 1 : 0;
    s.sl = Math.random() < 0.15 ? 1 : 0;
  });
  renderPads();
};
$("#clr").onclick = () => {
  steps.forEach((s) => {
    s.on = 0;
    s.acc = 0;
    s.sl = 0;
  });
  renderPads();
};
$("#def").onclick = () => {
  steps = clone(SDEF);
  renderPads();
};

// ruote
function wheel(el, spring, onv) {
  let v = 0,
    sy,
    sv,
    raf,
    lastTap = 0;
  const mark = el.querySelector(".mark"),
    roll = el.querySelector(".roll");
  const r = () => {
    mark.style.top = "calc(" + (50 - v * 38) + "% - 6px)";
    roll.style.backgroundPosition = "0 " + -v * 30 + "px";
  };
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    cancelAnimationFrame(raf);
    el.setPointerCapture(e.pointerId);
    sy = e.clientY;
    sv = v;
    const t = performance.now();
    if (t - lastTap < 300) {
      v = 0;
      r();
      onv(0);
    }
    lastTap = t;
  });
  el.addEventListener("pointermove", (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    v = clamp(sv + (sy - e.clientY) / (el.clientHeight * 0.42), -1, 1);
    if (Math.abs(v) < 0.04) v = 0;
    r();
    onv(v);
  });
  const up = () => {
    if (!spring) return;
    const st = () => {
      v *= 0.7;
      if (Math.abs(v) < 0.01) v = 0;
      r();
      onv(v);
      if (v) raf = requestAnimationFrame(st);
    };
    st();
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  r();
  const f = (x) => {
    v = clamp(x, -1, 1);
    r();
    onv(v);
  };
  f.get = () => v;
  return f;
}
function regWheel(id, label, el, f) {
  el.dataset.kid = id;
  KREG[id] = {
    o: {
      label,
      min: -1,
      max: 1,
      def: 0,
      get: () => f.get(),
      set: (x) => f(x),
      fmt: (v) => Math.round(v * 100) + "%",
    },
    toN: (v) => (v + 1) / 2,
    fromN: (n) => n * 2 - 1,
    render() {},
    w: el,
  };
}
const wP = wheel($("#wPitch"), true, (v) => {
  if (ac) bend.offset.setTargetAtTime(v * P.bendR * 100, now(), 0.008);
});
const wF = wheel($("#wFilt"), false, (v) => {
  if (ac) fWheel.offset.setTargetAtTime(v * 3600, now(), 0.01);
});
regWheel("perf:Ruota pitch:0", "Ruota pitch", $("#wPitch"), wP);
regWheel("perf:Ruota filtro:0", "Ruota filtro", $("#wFilt"), wF);

// tastiera
const kbd = $("#kbd");
let keyEls = {};
const isDesk = () => matchMedia("(pointer:fine)").matches && innerWidth >= 900;
const nKeys = () => (innerWidth >= 1200 ? 49 : innerWidth >= 900 ? 37 : 25);
const base = () => (nKeys() > 25 ? 36 : 48) + oct * 12;
function buildKbd() {
  kbd.innerHTML = "";
  keyEls = {};
  const blk = [1, 3, 6, 8, 10],
    whites = [],
    NK = nKeys();
  for (let i = 0; i < NK; i++) if (!blk.includes(i % 12)) whites.push(i);
  const W = 100 / whites.length;
  whites.forEach((i) => {
    const d = document.createElement("div");
    d.className = "w";
    d.dataset.i = i;
    if (i % 12 === 0) d.textContent = "C" + (Math.floor((base() + i) / 12) - 1);
    kbd.appendChild(d);
    keyEls[i] = d;
  });
  for (let i = 0; i < NK; i++)
    if (blk.includes(i % 12)) {
      const wi = whites.indexOf(i - 1),
        d = document.createElement("div");
      d.className = "b";
      d.dataset.i = i;
      d.style.left = (wi + 1) * W - W * 0.31 + "%";
      d.style.width = W * 0.62 + "%";
      kbd.appendChild(d);
      keyEls[i] = d;
    }
  held.forEach((n) => markKey(n, true));
}
function markKey(n, on) {
  const k = keyEls[n - base()];
  if (k) k.classList.toggle("down", on);
}
const ptrs = new Map();
function track(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY),
    k = t && t.closest && t.closest(".w,.b");
  const n = k && kbd.contains(k) ? base() + +k.dataset.i : null,
    prev = ptrs.get(e.pointerId);
  if (prev === n) return;
  if (prev != null) keyOff(prev);
  if (n != null) keyOn(n);
  ptrs.set(e.pointerId, n);
}
kbd.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  try {
    kbd.setPointerCapture(e.pointerId);
  } catch (_) {}
  ptrs.set(e.pointerId, null);
  track(e);
});
kbd.addEventListener("pointermove", (e) => {
  if (ptrs.has(e.pointerId)) track(e);
});
const kup = (e) => {
  const p = ptrs.get(e.pointerId);
  if (p != null) keyOff(p);
  ptrs.delete(e.pointerId);
};
kbd.addEventListener("pointerup", kup);
kbd.addEventListener("pointercancel", kup);
document.addEventListener("contextmenu", (e) => e.preventDefault());
buildKbd();

const MAP = "awsedftgyhujkolp;'";
const pcHeld = {};
document.addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase(),
    i = MAP.indexOf(k);
  if (i >= 0) {
    if (pcHeld[k]) return;
    let n = null;
    if (screen === 3) {
      n = bBase() + 12 + i;
      bKey(n, true);
    } else if (screen === 2) {
      n = yBase() + 12 + i;
      yKey(n, true);
    } else if (screen === 0) {
      n = base() + 12 + i;
      keyOn(n);
    }
    if (n != null) pcHeld[k] = [screen, n];
  } else if (k === "z" || k === "x") {
    const d = k === "z" ? "Dn" : "Up",
      id = screen === 3 ? "#bOct" + d : screen === 2 ? "#yOct" + d : screen === 0 ? "#oct" + d : null;
    if (id) {
      $(id).click();
      const v = screen === 3 ? bOct : screen === 2 ? yOct : oct;
      toast(
        "Tastiera del computer: A = " +
          nName((screen === 3 ? bBase() : screen === 2 ? yBase() : base()) + 12) +
          " (ottava " +
          (v > 0 ? "+" : "") +
          v +
          ")",
        1400,
      );
    }
  } else if (k === " " && mode === "seq") {
    e.preventDefault();
    playing ? stopClock() : startClock();
  }
});
document.addEventListener("keydown", (e) => {
  const f = { F1: 0, F2: 1, F3: 2, F4: 3 }[e.key];
  if (f != null && !e.repeat) {
    e.preventDefault();
    setScreen(f);
  }
});
document.addEventListener("keyup", (e) => {
  const k = e.key.toLowerCase(),
    h = pcHeld[k];
  if (!h) return;
  delete pcHeld[k];
  const [sc, n] = h;
  if (sc === 3) bKey(n, false);
  else if (sc === 2) yKey(n, false);
  else keyOff(n);
});
addEventListener("blur", () =>
  Object.keys(pcHeld).forEach((k) => {
    const [sc, n] = pcHeld[k];
    delete pcHeld[k];
    if (sc === 3) bKey(n, false);
    else if (sc === 2) yKey(n, false);
    else keyOff(n);
  }),
);

// dock fisso
const dock = $("#dock");
let locked = true;
try {
  locked = localStorage.getItem("v3lock") !== "0";
} catch (_) {}
function padR() {
  document.body.style.paddingBottom = locked ? dock.offsetHeight + 10 + "px" : "";
}
const lockR = () => {
  dock.classList.toggle("fixed", locked);
  $("#lock").classList.toggle("on", locked);
  padR();
};
$("#lock").onclick = () => {
  locked = !locked;
  try {
    localStorage.setItem("v3lock", locked ? "1" : "0");
  } catch (_) {}
  lockR();
};
if (window.ResizeObserver) new ResizeObserver(padR).observe(dock);
addEventListener("resize", padR);

// loop grafico: oscilloscopio + passo corrente
function loop() {
  const c = $("#scope"),
    g = c.getContext("2d"),
    buf = new Uint8Array(analyser.fftSize);
  const fr = () => {
    const t = now();
    while (uiQ.length && uiQ[0].t <= t) {
      const q = uiQ.shift();
      if (q.i >= 0) setCur(q.i);
      ledT = performance.now();
    }
    $("#tled").classList.toggle("on", playing && performance.now() - ledT < 70);
    const w = (c.width = c.clientWidth * devicePixelRatio),
      h = (c.height = c.clientHeight * devicePixelRatio);
    g.strokeStyle = "#ffffff08";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += w / 10) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    analyser.getByteTimeDomainData(buf);
    let s = 0;
    for (let i = 1; i < buf.length / 2; i++)
      if (buf[i - 1] < 128 && buf[i] >= 128) {
        s = i;
        break;
      }
    let pk = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const d = Math.abs(buf[i] - 128);
      if (d > pk) pk = d;
    }
    if (pk > 3) window.vActT = performance.now();
    const act = performance.now() - (window.vActT || 0) < 1500,
      pn = window.vProgName0 ? vProgName0() : "";
    g.strokeStyle = "#5dff9a";
    g.fillStyle = "#5dff9a";
    g.shadowColor = "#5dff9a";
    g.shadowBlur = 8;
    if (act || !pn) {
      g.lineWidth = 1.6 * devicePixelRatio;
      g.beginPath();
      const n = buf.length / 2;
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w,
          y = h / 2 + ((buf[s + i] - 128) / 128) * h * 0.45;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      if (pn) {
        g.shadowBlur = 0;
        g.globalAlpha = 0.6;
        g.font = "500 " + 10 * devicePixelRatio + "px 'IBM Plex Mono',monospace";
        g.textBaseline = "top";
        g.textAlign = "left";
        g.fillText(pn, 6 * devicePixelRatio, 3 * devicePixelRatio);
        g.globalAlpha = 1;
      }
    } else {
      g.font = "600 " + 20 * devicePixelRatio + "px 'IBM Plex Mono',monospace";
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillText(pn, w / 2, h / 2 + 1 * devicePixelRatio);
    }
    g.shadowBlur = 0;
    requestAnimationFrame(fr);
  };
  fr();
}
let ledT = 0;

// salvataggio automatico
let lastSave = "";
setInterval(() => {
  const s = JSON.stringify({ P, R, steps });
  if (s !== lastSave) {
    lastSave = s;
    try {
      localStorage.setItem("v3state", s);
    } catch (_) {}
  }
}, 2000);

monoR();
clkR();
trR();
modeR();
renderPads();
lockR();
playR();
