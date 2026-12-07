// ------------------------------------------------------------------------------------------------
// Drumpad PLAY and EDIT views: pad knobs, colours, name, waveform, loading and removing samples.
// ------------------------------------------------------------------------------------------------

import { audioCtx, initAudio } from "../../audio/engine.js";
import { knob } from "../../components/knob.js";
import { seg } from "../../components/segmented.js";
import { formatPercent, formatTime } from "../../core/util.js";
import { padRelease, padStop, padStopAll, padVoices, triggerPad } from "./audio.js";
import { lcdMsg, padEl, padEls } from "./pads.js";
import { renderProgs } from "./program-list.js";
import {
  PAD_COLORS,
  PAD_MODE_ICONS,
  assignView,
  curPad,
  curProg,
  drumPrograms,
  hasSound,
  lcdHold,
  padBus,
  saveDrumPrograms,
  selectedPad,
  setProgSel,
  setRenaming,
  setSelectedPad,
  view,
} from "./programs.js";
import {
  getPadBuffer,
  loadProgramBuffers,
  padBufferKey,
  padBuffers,
  sampleDbDelete,
  sampleDbPut,
} from "./samples.js";
import { applyScene } from "./scenes.js";
import { now } from "../synth/voice.js";
import { setPadLearn } from "../../midi/map.js";
import { refreshSlDisplay } from "../../midi/sl-mk3.js";
import { $ } from "../../ui/dom.js";

export const PAD_FOOTER_HINTS = {
  play: "TOCCA IL DISPLAY PER I PROGRAMMI · SCORRI SULLA BARRA IN ALTO PER IL SYNTH",
  edit: "TOCCA UN PAD PER MODIFICARLO · TRASCINALO SU UN ALTRO PER SCAMBIARLI",
  progs: "SCEGLI UN PROGRAMMA E TOCCA CARICA",
  fx: "I PAD A SINISTRA SUONANO · EFFETTI SU TUTTO IL DRUMPAD",
};

/**
 * Redraws the drumpad screen: LCD, the 8 pads with colour and name, and the open view (PLAY, EDIT,
 * EFFETTI, PROGRAMMI).
 */
export function renderPad() {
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

/** Switches the drumpad view: "play", "edit", "fx" or "progs". */
export function setView(v) {
  assignView(v);
  setRenaming(false);
  setPadLearn(false);
  padEl.classList.toggle("compact", v === "edit" || v === "fx");
  padEl.classList.toggle("fxv", v === "fx");
  padEl.classList.toggle("editing", v === "edit");
  padEl.classList.toggle("progs", v === "progs");
  if (v === "progs") setProgSel(drumPrograms.cur);
  renderPad();
}

/** Loads drumpad program n (0–9) with its scene and its samples. */
export function setProg(n) {
  padStopAll();
  drumPrograms.cur = n;
  setSelectedPad(0);
  const sc = drumPrograms.progs[n].scene;
  if (sc && drumPrograms.scenes[sc]) applyScene(sc, true);
  saveDrumPrograms();
  renderPad();
  loadProgramBuffers(n);
}

// edit
export const padKnobRenders = [];

/** Adds a knob for curPad()[key] to the EDIT view of the drumpad. */
export const addPadKnob = (label, key, o) =>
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

/**
 * Fills the EDIT view with the selected pad: name, colour, sample, mode, choke, reverse, knobs and
 * waveform.
 */
export function renderEdit() {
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

/** Draws the waveform of buffer b (reversed when rev) in the EDIT view. */
export function drawWave(b, rev) {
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

export let sampleFileInput;

export let removeArmedAt = 0;

/**
 * At start: builds the drumpad PLAY and EDIT controls: volume, pad knobs, mode, choke, colours,
 * name, reverse, sample loading and removal.
 */
export function init() {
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
  // caricamento file
  sampleFileInput = document.createElement("input");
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
}
