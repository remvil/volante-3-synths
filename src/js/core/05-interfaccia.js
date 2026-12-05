// =============== UI ===============
// ------------------------------------------------------------------------------------------------
// Interfaccia del Volante-3: manopole (knob), selettori (seg), oscillatori, inviluppi disegnati,
// schede, BPM e TAP, passi del sequencer, ruote pitch e filtro, tastiera a schermo e del computer,
// oscilloscopio. Salva lo stato ogni 2 secondi.
//
// Definisce: $, renders, formatTime, formatHz, formatPercent, NOTE_NAMES, noteName, knobRegistry,
//   knob, ICONS, WNAME, seg, FOOT, addSynthKnob, applyMasterVolume, renderMasterFaders,
//   setMasterVolume, envAfter, addClockKnob, drawEnv, tabs, curTab, setTab, renderPlayMode,
//   renderPlayButton, renderBpm, setBpm, repeatTimer, onPressRepeat, tapTimes, renderMonoButton,
//   renderOctave, renderTranspose, pads, renderPads, curStep, highlightStep, MINOR, wheel,
//   regWheel, pitchWheel, filterWheel, keyboardEl, keyElements, isDesk, visibleKeyCount,
//   lowestKeyNote, buildKbd, markKey, keyboardPointers, trackKeyboardPointer, onKeyboardPointerUp,
//   PC_KEYBOARD_LAYOUT, pcKeysHeld, dock, locked, updateBodyPadding, renderDockLock, drawScope,
//   ledT, lastSave.
//
// Usa da altri file:
//   core/01-stato.js: DEFAULT_STEPS, PRESETS, SEQ_DEFAULTS, STEP_RATES, SYNTH_DEFAULTS, clone,
//   holdOn, merge, octaveShift, playMode, rec, sel, seqSettings, steps, synthParams, tool,
//   transpose.
//   core/02-audio.js: analyser, applyGlobals, audioCtx, clamp, filterWheelSource, initAudio,
//   masterVolume, masterVolumeGain, now, pitchBendSource, releaseVoice, startVoice, voices.
//   core/03-tasti.js: heldNotes, keyOff, keyOn, panic, releaseUnheld.
//   core/04-clock-sequencer.js: playing, slidePrev, startClock, stepUiQueue, stopClock.
//   core/06-drumpad.js: currentScreen, setScreen.
//   core/08-midi.js: armKnobForLearn, learnMode, toast.
//   core/09-poli8.js: polyKey, polyLowestKeyNote, yOct.
//   core/12-basso.js: bOct, bassKey, bassLowestKeyNote.
//
// Cambia variabili o sostituisce funzioni di altri file: holdOn, masterVolume, octaveShift,
//   playMode, rec, sel, slidePrev, steps, synthParams, tool, transpose.
// ------------------------------------------------------------------------------------------------
const $ = (s) => document.querySelector(s);
const renders = [];
const formatTime = (v) => (v < 1 ? Math.round(v * 1000) + "ms" : v.toFixed(2) + "s");
const formatHz = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v) + "");
const formatPercent = (v) => Math.round(v * 100) + "";
const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const noteName = (n) => NOTE_NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

const knobRegistry = {};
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
      armKnobForLearn(w.dataset.kid);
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
  while (knobRegistry[kid]) kid = kb + ":" + ++kd;
  w.dataset.kid = kid;
  knobRegistry[kid] = { o, toN, fromN, render, w };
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
synthParams.osc.forEach((_, i) => {
  const row = document.createElement("div");
  row.className = "oscrow";
  $("#oscs").appendChild(row);
  const b = document.createElement("button");
  b.className = "rocker";
  b.innerHTML = "<i></i>OSC " + (i + 1);
  row.appendChild(b);
  const r = () => {
    b.classList.toggle("on", !!synthParams.osc[i].on);
    row.classList.toggle("off", !synthParams.osc[i].on);
  };
  b.onclick = () => {
    initAudio();
    synthParams.osc[i].on = synthParams.osc[i].on ? 0 : 1;
    r();
    applyGlobals();
  };
  renders.push(r);
  r();
  seg(
    row,
    ["sine", "triangle", "shark", "sawtooth", "square", "pulse"],
    () => synthParams.osc[i].wave,
    (w) => {
      synthParams.osc[i].wave = w;
      applyGlobals();
    },
  );
  knob(row, {
    label: "Piedi",
    min: 0,
    max: 4,
    step: 1,
    def: 2,
    get: () => synthParams.osc[i].foot,
    set: (v) => {
      synthParams.osc[i].foot = v;
    },
    fmt: (v) => FOOT[v],
    after: () => {
      if (audioCtx) voices.forEach((v) => v.setNote(v.note, now(), 0));
    },
  });
  knob(row, {
    label: "Intonaz.",
    min: -12,
    max: 12,
    def: 0,
    get: () => synthParams.osc[i].tune,
    set: (v) => {
      synthParams.osc[i].tune = Math.abs(v) < 0.04 ? 0 : v;
    },
    fmt: (v) => (v > 0 ? "+" : "") + v.toFixed(2),
    after: applyGlobals,
  });
  knob(row, {
    label: "Livello",
    min: 0,
    max: 1,
    def: 0.6,
    get: () => synthParams.osc[i].lvl,
    set: (v) => (synthParams.osc[i].lvl = v),
    fmt: formatPercent,
    after: applyGlobals,
  });
});
const addSynthKnob = (id, label, key, o, isR = false) =>
  knob(
    $(id),
    Object.assign(
      {
        label,
        get: () => (isR ? seqSettings : synthParams)[key],
        set: (v) => {
          (isR ? seqSettings : synthParams)[key] = v;
        },
        def: (isR ? SEQ_DEFAULTS : SYNTH_DEFAULTS)[key],
        after: applyGlobals,
      },
      o,
    ),
  );
addSynthKnob("#mix", "Rumore", "noise", { min: 0, max: 1, fmt: formatPercent });
addSynthKnob("#mix", "Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
knob(Object.assign(document.createElement("div"), { id: "mix" }), {
  label: "Master",
  min: 0,
  max: 1.2,
  def: 1,
  get: () => masterVolume,
  set: (v) => {
    masterVolume = v;
  },
  fmt: formatPercent,
  after: () => {
    applyMasterVolume();
    renderMasterFaders();
  },
});
function applyMasterVolume() {
  if (masterVolumeGain) masterVolumeGain.gain.setTargetAtTime(masterVolume, audioCtx.currentTime, 0.02);
  try {
    localStorage.setItem("v3mv", masterVolume);
  } catch (_) {}
}
function renderMasterFaders() {
  document.querySelectorAll(".mfad").forEach((f) => {
    const p = (masterVolume / 1.2) * 100;
    f.querySelector(".mfill").style.width = p + "%";
    f.querySelector(".mthumb").style.left = p + "%";
    f.querySelector(".mval").textContent = Math.round(masterVolume * 100);
    f.setAttribute("aria-valuenow", Math.round(masterVolume * 100));
  });
}
function setMasterVolume(v) {
  masterVolume = Math.round(clamp(v, 0, 1.2) * 100) / 100;
  if (Math.abs(masterVolume - 1) < 0.03) masterVolume = 1;
  applyMasterVolume();
  renderMasterFaders();
  const k = knobRegistry["mix:Master:0"];
  if (k) k.render();
}
document.querySelectorAll(".mfad").forEach((f) => {
  const tr = f.querySelector(".mtrack"),
    at = (e) => {
      const r = tr.getBoundingClientRect();
      setMasterVolume(((e.clientX - r.left) / r.width) * 1.2);
    };
  let lastTap = 0;
  f.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (learnMode) {
      armKnobForLearn("mix:Master:0");
      document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
      return;
    }
    f.setPointerCapture(e.pointerId);
    f.classList.add("act");
    const t = performance.now();
    if (t - lastTap < 300) {
      setMasterVolume(1);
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
      setMasterVolume(masterVolume + 0.05);
      e.preventDefault();
      e.stopPropagation();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      setMasterVolume(masterVolume - 0.05);
      e.preventDefault();
      e.stopPropagation();
    }
  });
});
renderMasterFaders();
addSynthKnob("#filt", "Taglio", "cutoff", { min: 40, max: 16000, exp: 1, fmt: formatHz });
addSynthKnob("#filt", "Enfasi", "res", { min: 0, max: 22, fmt: (v) => v.toFixed(1) });
addSynthKnob("#filt", "Drive", "drive", { min: 1, max: 8, pow: 1.6, fmt: (v) => v.toFixed(1) });
addSynthKnob("#filt", "Inviluppo", "famt", { min: 0, max: 5, fmt: (v) => v.toFixed(1) + "ott" });
addSynthKnob("#filt", "Tastiera", "kt", { min: 0, max: 1, fmt: formatPercent });
const envAfter = () => {
  drawEnv("#envF", synthParams.fa, synthParams.fd, synthParams.fs, synthParams.fr);
  drawEnv("#envA", synthParams.aa, synthParams.ad, synthParams.as, synthParams.ar);
};
[
  ["fa", "Attacco"],
  ["fd", "Decad."],
  ["fs", "Sostegno"],
  ["fr", "Rilascio"],
].forEach(([k, l]) =>
  addSynthKnob(
    "#fenv",
    l,
    k,
    k === "fs"
      ? { min: 0, max: 1, fmt: formatPercent, after: envAfter }
      : { min: 0.001, max: 5, pow: 3, fmt: formatTime, after: envAfter },
  ),
);
[
  ["aa", "Attacco"],
  ["ad", "Decad."],
  ["as", "Sostegno"],
  ["ar", "Rilascio"],
].forEach(([k, l]) =>
  addSynthKnob(
    "#aenv",
    l,
    k,
    k === "as"
      ? { min: 0, max: 1, fmt: formatPercent, after: envAfter }
      : { min: 0.001, max: 6, pow: 3, fmt: formatTime, after: envAfter },
  ),
);
addSynthKnob("#lfo", "Velocità", "lfoRate", {
  min: 0.05,
  max: 25,
  exp: 1,
  fmt: (v) => v.toFixed(v < 1 ? 2 : 1) + "Hz",
});
addSynthKnob("#lfo", "→ Pitch", "lfoPitch", { min: 0, max: 1200, pow: 2, fmt: (v) => Math.round(v) + "ct" });
addSynthKnob("#lfo", "→ Filtro", "lfoFilt", { min: 0, max: 4800, pow: 2, fmt: (v) => Math.round(v) + "ct" });
seg(
  $("#lfoWave"),
  ["sine", "triangle", "sawtooth", "square"],
  () => synthParams.lfoWave,
  (w) => {
    synthParams.lfoWave = w;
    applyGlobals();
  },
);
addSynthKnob("#perf", "Glide", "glide", { min: 0, max: 2, pow: 3, fmt: formatTime });
addSynthKnob("#perf", "Bend", "bendR", { min: 1, max: 24, step: 1, fmt: (v) => "±" + v + "st" });
addSynthKnob("#echo", "Tempo", "dTime", { min: 0.04, max: 1.2, fmt: formatTime });
addSynthKnob("#echo", "Ripetiz.", "dFb", { min: 0, max: 0.9, fmt: formatPercent });
addSynthKnob("#echo", "Mix", "dMix", { min: 0, max: 1, fmt: formatPercent });
const addClockKnob = (label, key, o) =>
  addSynthKnob("#clk", label, key, Object.assign({ after: renderBpm }, o), true);
addClockKnob("Tempo", "bpm", { min: 40, max: 240, step: 1, fmt: (v) => v + " bpm" });
addClockKnob("Swing", "swing", { min: 0, max: 0.5, fmt: (v) => Math.round(50 + v * 50) + "%" });
addClockKnob("Gate", "gate", { min: 0.05, max: 1, fmt: formatPercent });
addClockKnob("Divisione", "rate", { min: 0, max: 5, step: 1, fmt: (v) => STEP_RATES[v][0] });
addClockKnob("Passi", "len", {
  min: 1,
  max: 8,
  step: 1,
  fmt: (v) => v + "",
  after: () => {
    if (sel >= seqSettings.len) sel = 0;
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
    synthParams = merge(SYNTH_DEFAULTS, PRESETS[name]);
    document.querySelectorAll("#presets .btn").forEach((x) => x.classList.toggle("on", x === b));
    renders.forEach((f) => f());
    envAfter();
    renderMonoButton();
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
  () => playMode,
  (m) => {
    if (m === playMode) return;
    panic();
    playMode = m;
    renderPlayMode();
  },
);
function renderPlayMode() {
  $("#seqRow").classList.toggle("show", playMode === "seq");
  $("#arpRow").classList.toggle("show", playMode === "arp");
  $("#play").style.display = playMode === "seq" ? "" : "none";
  updateBodyPadding();
}
const renderPlayButton = () => {
  $("#play").textContent = playing ? "■" : "▶";
  $("#play").classList.toggle("on", playing);
};
$("#play").onclick = () => {
  playing ? stopClock() : startClock();
};
function renderBpm() {
  $("#bpmV").textContent = seqSettings.bpm;
}
const setBpm = (v) => {
  seqSettings.bpm = clamp(Math.round(v), 40, 240);
  renderBpm();
  renders.forEach((f) => f());
};
let repeatTimer;
const onPressRepeat = (el, fn) => {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fn();
    let d = 380;
    const go = () => {
      fn();
      d = Math.max(40, d * 0.8);
      repeatTimer = setTimeout(go, d);
    };
    repeatTimer = setTimeout(go, d);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
    el.addEventListener(ev, () => clearTimeout(repeatTimer)),
  );
};
onPressRepeat($("#bpmDn"), () => setBpm(seqSettings.bpm - 1));
onPressRepeat($("#bpmUp"), () => setBpm(seqSettings.bpm + 1));
let tapTimes = [];
$("#tap").onclick = () => {
  const t = performance.now();
  tapTimes = tapTimes.filter((x) => t - x < 2500);
  tapTimes.push(t);
  if (tapTimes.length > 1) {
    const iv = (tapTimes[tapTimes.length - 1] - tapTimes[0]) / (tapTimes.length - 1);
    setBpm(60000 / iv);
  }
};
const renderMonoButton = () => {
  $("#mono").textContent = synthParams.mono ? "MONO" : "POLI";
  $("#mono").classList.toggle("on", synthParams.mono);
};
$("#mono").onclick = () => {
  voices.slice().forEach((v) => v.stop());
  synthParams.mono = !synthParams.mono;
  renderMonoButton();
};
$("#hold").onclick = () => {
  holdOn = !holdOn;
  $("#hold").classList.toggle("on", holdOn);
  if (!holdOn) releaseUnheld();
};
$("#panic").onclick = panic;
const renderOctave = () => {
  $("#octV").textContent = (octaveShift > 0 ? "+" : "") + octaveShift;
  buildKbd();
};
$("#octDn").onclick = () => {
  if (octaveShift > -2) {
    octaveShift--;
    renderOctave();
  }
};
$("#octUp").onclick = () => {
  if (octaveShift < 2) {
    octaveShift++;
    renderOctave();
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
  () => seqSettings.arpPat,
  (v) => (seqSettings.arpPat = v),
);
seg(
  $("#arpOctSeg"),
  [
    [1, "1"],
    [2, "2"],
    [3, "3"],
  ],
  () => seqSettings.arpOct,
  (v) => (seqSettings.arpOct = +v),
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
const renderTranspose = () => {
  $("#trV").textContent = "TR " + (transpose > 0 ? "+" : "") + transpose;
  $("#trV").classList.toggle("on", transpose !== 0);
};
$("#trV").onclick = () => {
  transpose = 0;
  renderTranspose();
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
        startVoice(s.n + transpose, now(), { acc: s.acc });
        releaseVoice(s.n + transpose, now() + 0.2);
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
      (i >= seqSettings.len ? " out" : "") +
      (i === curStep ? " cur" : "");
    p.innerHTML =
      '<i class="pl"></i><b>' +
      (s.on ? noteName(s.n) : "—") +
      "</b><em>" +
      (s.acc ? "●" : "") +
      (s.sl ? " ⌒" : "") +
      "</em>";
  });
}
let curStep = -1;
function highlightStep(i) {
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
  steps = clone(DEFAULT_STEPS);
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
  knobRegistry[id] = {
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
const pitchWheel = wheel($("#wPitch"), true, (v) => {
  if (audioCtx) pitchBendSource.offset.setTargetAtTime(v * synthParams.bendR * 100, now(), 0.008);
});
const filterWheel = wheel($("#wFilt"), false, (v) => {
  if (audioCtx) filterWheelSource.offset.setTargetAtTime(v * 3600, now(), 0.01);
});
regWheel("perf:Ruota pitch:0", "Ruota pitch", $("#wPitch"), pitchWheel);
regWheel("perf:Ruota filtro:0", "Ruota filtro", $("#wFilt"), filterWheel);

// tastiera
const keyboardEl = $("#kbd");
let keyElements = {};
const isDesk = () => matchMedia("(pointer:fine)").matches && innerWidth >= 900;
const visibleKeyCount = () => (innerWidth >= 1200 ? 49 : innerWidth >= 900 ? 37 : 25);
const lowestKeyNote = () => (visibleKeyCount() > 25 ? 36 : 48) + octaveShift * 12;
function buildKbd() {
  keyboardEl.innerHTML = "";
  keyElements = {};
  const blk = [1, 3, 6, 8, 10],
    whites = [],
    NK = visibleKeyCount();
  for (let i = 0; i < NK; i++) if (!blk.includes(i % 12)) whites.push(i);
  const W = 100 / whites.length;
  whites.forEach((i) => {
    const d = document.createElement("div");
    d.className = "w";
    d.dataset.i = i;
    if (i % 12 === 0) d.textContent = "C" + (Math.floor((lowestKeyNote() + i) / 12) - 1);
    keyboardEl.appendChild(d);
    keyElements[i] = d;
  });
  for (let i = 0; i < NK; i++)
    if (blk.includes(i % 12)) {
      const wi = whites.indexOf(i - 1),
        d = document.createElement("div");
      d.className = "b";
      d.dataset.i = i;
      d.style.left = (wi + 1) * W - W * 0.31 + "%";
      d.style.width = W * 0.62 + "%";
      keyboardEl.appendChild(d);
      keyElements[i] = d;
    }
  heldNotes.forEach((n) => markKey(n, true));
}
function markKey(n, on) {
  const k = keyElements[n - lowestKeyNote()];
  if (k) k.classList.toggle("down", on);
}
const keyboardPointers = new Map();
function trackKeyboardPointer(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY),
    k = t && t.closest && t.closest(".w,.b");
  const n = k && keyboardEl.contains(k) ? lowestKeyNote() + +k.dataset.i : null,
    prev = keyboardPointers.get(e.pointerId);
  if (prev === n) return;
  if (prev != null) keyOff(prev);
  if (n != null) keyOn(n);
  keyboardPointers.set(e.pointerId, n);
}
keyboardEl.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  try {
    keyboardEl.setPointerCapture(e.pointerId);
  } catch (_) {}
  keyboardPointers.set(e.pointerId, null);
  trackKeyboardPointer(e);
});
keyboardEl.addEventListener("pointermove", (e) => {
  if (keyboardPointers.has(e.pointerId)) trackKeyboardPointer(e);
});
const onKeyboardPointerUp = (e) => {
  const p = keyboardPointers.get(e.pointerId);
  if (p != null) keyOff(p);
  keyboardPointers.delete(e.pointerId);
};
keyboardEl.addEventListener("pointerup", onKeyboardPointerUp);
keyboardEl.addEventListener("pointercancel", onKeyboardPointerUp);
document.addEventListener("contextmenu", (e) => e.preventDefault());
buildKbd();

const PC_KEYBOARD_LAYOUT = "awsedftgyhujkolp;'";
const pcKeysHeld = {};
document.addEventListener("keydown", (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.target.tagName === "INPUT") return;
  const k = e.key.toLowerCase(),
    i = PC_KEYBOARD_LAYOUT.indexOf(k);
  if (i >= 0) {
    if (pcKeysHeld[k]) return;
    let n = null;
    if (currentScreen === 3) {
      n = bassLowestKeyNote() + 12 + i;
      bassKey(n, true);
    } else if (currentScreen === 2) {
      n = polyLowestKeyNote() + 12 + i;
      polyKey(n, true);
    } else if (currentScreen === 0) {
      n = lowestKeyNote() + 12 + i;
      keyOn(n);
    }
    if (n != null) pcKeysHeld[k] = [currentScreen, n];
  } else if (k === "z" || k === "x") {
    const d = k === "z" ? "Dn" : "Up",
      id =
        currentScreen === 3
          ? "#bOct" + d
          : currentScreen === 2
            ? "#yOct" + d
            : currentScreen === 0
              ? "#oct" + d
              : null;
    if (id) {
      $(id).click();
      const v = currentScreen === 3 ? bOct : currentScreen === 2 ? yOct : octaveShift;
      toast(
        "Tastiera del computer: A = " +
          noteName(
            (currentScreen === 3
              ? bassLowestKeyNote()
              : currentScreen === 2
                ? polyLowestKeyNote()
                : lowestKeyNote()) + 12,
          ) +
          " (ottava " +
          (v > 0 ? "+" : "") +
          v +
          ")",
        1400,
      );
    }
  } else if (k === " " && playMode === "seq") {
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
    h = pcKeysHeld[k];
  if (!h) return;
  delete pcKeysHeld[k];
  const [sc, n] = h;
  if (sc === 3) bassKey(n, false);
  else if (sc === 2) polyKey(n, false);
  else keyOff(n);
});
addEventListener("blur", () =>
  Object.keys(pcKeysHeld).forEach((k) => {
    const [sc, n] = pcKeysHeld[k];
    delete pcKeysHeld[k];
    if (sc === 3) bassKey(n, false);
    else if (sc === 2) polyKey(n, false);
    else keyOff(n);
  }),
);

// dock fisso
const dock = $("#dock");
let locked = true;
try {
  locked = localStorage.getItem("v3lock") !== "0";
} catch (_) {}
function updateBodyPadding() {
  document.body.style.paddingBottom = locked ? dock.offsetHeight + 10 + "px" : "";
}
const renderDockLock = () => {
  dock.classList.toggle("fixed", locked);
  $("#lock").classList.toggle("on", locked);
  updateBodyPadding();
};
$("#lock").onclick = () => {
  locked = !locked;
  try {
    localStorage.setItem("v3lock", locked ? "1" : "0");
  } catch (_) {}
  renderDockLock();
};
if (window.ResizeObserver) new ResizeObserver(updateBodyPadding).observe(dock);
addEventListener("resize", updateBodyPadding);

// loop grafico: oscilloscopio + passo corrente
function drawScope() {
  const c = $("#scope"),
    g = c.getContext("2d"),
    buf = new Uint8Array(analyser.fftSize);
  const fr = () => {
    const t = now();
    while (stepUiQueue.length && stepUiQueue[0].t <= t) {
      const q = stepUiQueue.shift();
      if (q.i >= 0) highlightStep(q.i);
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
  const s = JSON.stringify({ P: synthParams, R: seqSettings, steps });
  if (s !== lastSave) {
    lastSave = s;
    try {
      localStorage.setItem("v3state", s);
    } catch (_) {}
  }
}, 2000);

renderMonoButton();
renderBpm();
renderTranspose();
renderPlayMode();
renderPads();
renderDockLock();
renderPlayButton();
