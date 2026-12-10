// ------------------------------------------------------------------------------------------------
// Synth panel: oscillators, mixer, master volume faders, filter, drawn envelopes, LFO, performance,
// effect sends, clock knobs, tabs and presets.
// ------------------------------------------------------------------------------------------------

import { writeText } from "../../core/storage.js";
import {
  applyGlobals,
  assignMasterVolume,
  audioCtx,
  initAudio,
  masterVolume,
  masterVolumeGain,
  voices,
} from "../../audio/engine.js";
import { fader, renderFader } from "../../components/fader.js";
import { knob } from "../../components/knob.js";
import { seg } from "../../components/segmented.js";
import { clamp, formatHz, formatPercent, formatTime, merge } from "../../core/util.js";
import { volanteFx } from "../../effects/index.js";
import { PRESETS, SEQ_DEFAULTS, STEP_RATES, SYNTH_DEFAULTS } from "./defaults.js";
import { playing, setSlidePrev } from "./sequencer.js";
import { sel, seqSettings, setSel, setSynthParams, synthParams } from "./state.js";
import { renderPads } from "./steps.js";
import { renderBpm, renderMonoButton } from "./transport.js";
import { now } from "./voice.js";
import { armKnobForLearn } from "../../midi/learn-arm.js";
import { $, knobRegistry, renders } from "../../ui/dom.js";
import { t } from "../../../i18n/index.js";

export const ICONS = {
  sine: "M1 6 Q6.5 -4 12 6 T23 6",
  triangle: "M1 6 L6.5 1 L17.5 11 L23 6",
  shark: "M1 11 Q8 10 12 1 L12 11 Q19 10 23 1",
  sawtooth: "M1 11 L12 1 V11 L23 1 V11",
  square: "M1 11 V1 H12 V11 H23 V1",
  pulse: "M1 11 V1 H4 V11 H12 V1 H15 V11 H23",
};

export const WNAME = {
  sine: t("aria.sine"),
  triangle: t("aria.triangle"),
  shark: "Sharktooth",
  sawtooth: t("aria.sawtooth"),
  square: t("aria.square"),
  pulse: t("aria.narrowPulse"),
};

// seg (il selettore a pulsanti) è in src/modules/components/segmented.js

// oscillatori
export const FOOT = ["32′", "16′", "8′", "4′", "2′"];

/**
 * Adds a knob for synthParams[key] (or seqSettings[key] when isR) to element id of the Synth panel.
 */
export const addSynthKnob = (id, label, key, o, isR = false) =>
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

/** Sends the master volume to the audio and saves it ("v3mv"). */
export function applyMasterVolume() {
  if (masterVolumeGain) masterVolumeGain.gain.setTargetAtTime(masterVolume, audioCtx.currentTime, 0.02);
  writeText("v3mv", masterVolume);
}

/** Draws every MASTER fader at the current master volume. */
export function renderMasterFaders() {
  document.querySelectorAll(".mfad").forEach((f) => renderFader(f, masterVolume, 1.2));
}

/** Sets the master volume (0–1.2, snaps to 1 near 1) and redraws faders and knob. */
export function setMasterVolume(v) {
  assignMasterVolume(Math.round(clamp(v, 0, 1.2) * 100) / 100);
  if (Math.abs(masterVolume - 1) < 0.03) assignMasterVolume(1);
  applyMasterVolume();
  renderMasterFaders();
  const k = knobRegistry["mix:Master:0"];
  if (k) k.render();
}

/** Redraws the two envelope drawings of the Synth. */
export const envAfter = () => {
  drawEnv("#envF", synthParams.fa, synthParams.fd, synthParams.fs, synthParams.fr);
  drawEnv("#envA", synthParams.aa, synthParams.ad, synthParams.as, synthParams.ar);
};

/** Adds a knob for seqSettings[key] to the clock section. */
export const addClockKnob = (label, key, o) =>
  addSynthKnob("#clk", label, key, Object.assign({ after: renderBpm }, o), true);

/** Draws an envelope (attack, decay, sustain, release) as a line in the SVG sel. */
export function drawEnv(sel, a, d, s, r) {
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

export let tabs;

export let curTab = "osc";

/** Shows tab p of the Synth panel. */
export function setTab(p) {
  curTab = p;
  document.querySelectorAll(".mod").forEach((m) => m.classList.toggle("show", m.dataset.p === p));
  tabs.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.p === p));
}

/**
 * At start: builds the Synth panel (oscillators, mixer, master faders, filter, envelopes, LFO,
 * performance, effect sends, clock), its tabs and the presets.
 */
export function init() {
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
      label: t("synth.range"),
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
      label: t("synth.tune"),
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
      label: t("synth.level"),
      min: 0,
      max: 1,
      def: 0.6,
      get: () => synthParams.osc[i].lvl,
      set: (v) => (synthParams.osc[i].lvl = v),
      fmt: formatPercent,
      after: applyGlobals,
    });
  });
  addSynthKnob("#mix", t("synth.noise"), "noise", { min: 0, max: 1, fmt: formatPercent });
  addSynthKnob("#mix", "Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
  knob(Object.assign(document.createElement("div"), { id: "mix" }), {
    label: "Master",
    min: 0,
    max: 1.2,
    def: 1,
    get: () => masterVolume,
    set: (v) => {
      assignMasterVolume(v);
    },
    fmt: formatPercent,
    after: () => {
      applyMasterVolume();
      renderMasterFaders();
    },
  });
  document.querySelectorAll(".mfad").forEach((f) =>
    fader(f, {
      max: 1.2,
      def: 1,
      get: () => masterVolume,
      set: setMasterVolume,
      learn: () => {
        armKnobForLearn("mix:Master:0");
        document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
      },
    }),
  );
  renderMasterFaders();
  addSynthKnob("#filt", t("synth.cutoff"), "cutoff", { min: 40, max: 16000, exp: 1, fmt: formatHz });
  addSynthKnob("#filt", t("synth.emphasis"), "res", { min: 0, max: 22, fmt: (v) => v.toFixed(1) });
  addSynthKnob("#filt", "Drive", "drive", { min: 1, max: 8, pow: 1.6, fmt: (v) => v.toFixed(1) });
  addSynthKnob("#filt", t("synth.envelope"), "famt", {
    min: 0,
    max: 5,
    fmt: (v) => t("fmt.octaves", v.toFixed(1)),
  });
  addSynthKnob("#filt", t("synth.keyboard"), "kt", { min: 0, max: 1, fmt: formatPercent });
  [
    ["fa", t("synth.attack")],
    ["fd", t("synth.decay")],
    ["fs", t("synth.sustain")],
    ["fr", t("synth.release")],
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
    ["aa", t("synth.attack")],
    ["ad", t("synth.decay")],
    ["as", t("synth.sustain")],
    ["ar", t("synth.release")],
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
  addSynthKnob("#lfo", t("synth.rate"), "lfoRate", {
    min: 0.05,
    max: 25,
    exp: 1,
    fmt: (v) => v.toFixed(v < 1 ? 2 : 1) + "Hz",
  });
  addSynthKnob("#lfo", "→ Pitch", "lfoPitch", {
    min: 0,
    max: 1200,
    pow: 2,
    fmt: (v) => Math.round(v) + "ct",
  });
  addSynthKnob("#lfo", t("synth.filter2"), "lfoFilt", {
    min: 0,
    max: 4800,
    pow: 2,
    fmt: (v) => Math.round(v) + "ct",
  });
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
  // The old tape echo is deprecated (V2.9.0): these knobs now drive the sends to R-ECHO and TAMBURO,
  // that is ECO 1 and ECO 2 of the effects rack (see effects/fx-window.js). dTime/dFb/dMix stay in
  // old saves but make no sound any more.
  [
    ["R-ECHO", "send1"],
    [t("fx.drum"), "send2"],
  ].forEach(([label, k]) =>
    knob($("#echo"), {
      label,
      min: 0,
      max: 1,
      def: 0,
      get: () => volanteFx.stripSettings(synthParams)[k],
      set: (v) => {
        setSynthParams(volanteFx.withStrip(synthParams, k, v));
      },
      fmt: formatPercent,
      after: applyGlobals,
    }),
  );
  addClockKnob("Tempo", "bpm", { min: 40, max: 240, step: 1, fmt: (v) => v + " bpm" });
  addClockKnob("Swing", "swing", { min: 0, max: 0.5, fmt: (v) => Math.round(50 + v * 50) + "%" });
  addClockKnob("Gate", "gate", { min: 0.05, max: 1, fmt: formatPercent });
  addClockKnob(t("synth.division"), "rate", { min: 0, max: 5, step: 1, fmt: (v) => STEP_RATES[v][0] });
  addClockKnob(t("synth.steps"), "len", {
    min: 1,
    max: 8,
    step: 1,
    fmt: (v) => v + "",
    after: () => {
      if (sel >= seqSettings.len) setSel(0);
      renderPads();
    },
  });
  envAfter();
  // schede
  tabs = $("#tabs");
  document.querySelectorAll(".mod[data-t]").forEach((m) => {
    const b = document.createElement("button");
    b.textContent = m.dataset.t.toUpperCase();
    b.dataset.p = m.dataset.p;
    b.onclick = () => setTab(m.dataset.p);
    tabs.appendChild(b);
  });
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
      setSynthParams(merge(SYNTH_DEFAULTS, PRESETS[name]));
      document.querySelectorAll("#presets .btn").forEach((x) => x.classList.toggle("on", x === b));
      renders.forEach((f) => f());
      envAfter();
      renderMonoButton();
      applyGlobals();
      if (wasPlaying) setSlidePrev(null);
    };
    $("#presets").appendChild(b);
  });
}
