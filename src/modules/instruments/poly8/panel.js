// ------------------------------------------------------------------------------------------------
// Poli 8 panel: knobs and switches of oscillators, mixer, filter, envelopes, poly-mod, LFO, voice;
// tabs.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../../audio/engine.js";
import { knob } from "../../components/knob.js";
import { seg } from "../../components/segmented.js";
import { formatHz, formatPercent, formatTime } from "../../core/util.js";
import { volanteFx } from "../../effects/index.js";
import { POLY_DEFAULTS } from "./defaults.js";
import { onPolyParamsChanged, polyNode, polyParams, setPolyParams } from "./engine.js";
import { renderPolyPrograms } from "./programs.js";
import { $, renders } from "../../ui/dom.js";

/** Adds a knob for polyParams[key] to section par of the Poli 8 panel. */
export const addPolyKnob = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => polyParams[key],
        set: (v) => {
          polyParams[key] = v;
        },
        def: POLY_DEFAULTS[key],
        after: onPolyParamsChanged,
      },
      o,
    ),
  );

/** Adds an on/off switch for polyParams[key] to section par of the Poli 8 panel. */
export function addPolyToggle(par, label, key) {
  const b = document.createElement("button");
  b.className = "btn ytog";
  b.textContent = label;
  const host = $(par);
  let g = host.querySelector(".ytg");
  if (!g) {
    g = document.createElement("div");
    g.className = "ytg";
    host.appendChild(g);
  }
  g.appendChild(b);
  const r = () => b.classList.toggle("on", !!polyParams[key]);
  b.onclick = () => {
    initAudio();
    polyParams[key] = polyParams[key] ? 0 : 1;
    r();
    onPolyParamsChanged();
  };
  renders.push(r);
  r();
}

/** Semitones as text, like "+7 st". */
export const formatSemitones = (v) => (v > 0 ? "+" : "") + v + " st";

export let yKbdSeg;

// --- schede ---
export const POLY_TABS = [
  ["osc", "OSC"],
  ["vcf", "FILTRO"],
  ["env", "INVIL."],
  ["mod", "MOD"],
  ["voice", "VOCE"],
  ["prog", "PROG."],
];

export let polyTab = "osc";

/** Shows tab k of the Poli 8 panel. */
export function setPolyTab(k) {
  polyTab = k;
  document.querySelectorAll(".ysec").forEach((s) => s.classList.toggle("show", s.dataset.y === k));
  document.querySelectorAll("#ytabs button").forEach((b) => b.classList.toggle("on", b.dataset.y === k));
  if (k === "prog") renderPolyPrograms();
}

/**
 * At start: builds the Poli 8 panel (oscillators, mixer, filter, envelopes, poly-mod, LFO, voice,
 * effect sends) and its tabs.
 */
export function init() {
  addPolyKnob("#poA", "Freq", "aFreq", { min: -24, max: 36, step: 1, fmt: formatSemitones });
  addPolyKnob("#poA", "PW", "aPw", { min: 0.03, max: 0.97, fmt: formatPercent });
  addPolyToggle("#poA", "SAW", "aSaw");
  addPolyToggle("#poA", "IMPULSO", "aPulse");
  addPolyToggle("#poA", "SYNC", "aSync");
  addPolyKnob("#poB", "Freq", "bFreq", { min: -24, max: 36, step: 1, fmt: formatSemitones });
  addPolyKnob("#poB", "Fine", "bFine", {
    min: -50,
    max: 50,
    fmt: (v) => (v > 0 ? "+" : "") + Math.round(v) + " ct",
  });
  addPolyKnob("#poB", "PW", "bPw", { min: 0.03, max: 0.97, fmt: formatPercent });
  addPolyToggle("#poB", "SAW", "bSaw");
  addPolyToggle("#poB", "TRI", "bTri");
  addPolyToggle("#poB", "IMPULSO", "bPulse");
  addPolyToggle("#poB", "LO FREQ", "bLo");
  addPolyToggle("#poB", "KBD", "bKbd");
  addPolyKnob("#pmix", "Osc A", "mA", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pmix", "Osc B", "mB", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pmix", "Rumore", "mN", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pvcf", "Taglio", "cut", { min: 30, max: 16000, exp: 1, fmt: formatHz });
  addPolyKnob("#pvcf", "Risonanza", "res", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pvcf", "Inviluppo", "fEnv", { min: 0, max: 1, fmt: formatPercent });
  yKbdSeg = document.createElement("div");
  yKbdSeg.style.display = "flex";
  yKbdSeg.style.flexDirection = "column";
  yKbdSeg.style.alignItems = "center";
  yKbdSeg.style.gap = "4px";
  $("#pvcf").appendChild(yKbdSeg);
  seg(
    yKbdSeg,
    [
      [0, "OFF"],
      [0.5, "½"],
      [1, "1"],
    ],
    () => polyParams.kbd,
    (v) => {
      polyParams.kbd = +v;
      onPolyParamsChanged();
    },
  );
  {
    const l = document.createElement("span");
    l.className = "kl";
    l.textContent = "TASTIERA";
    yKbdSeg.appendChild(l);
  }
  [
    ["fa", "Attacco"],
    ["fd", "Decad."],
    ["fs", "Sostegno"],
    ["fr", "Rilascio"],
  ].forEach(([k, l]) =>
    addPolyKnob(
      "#pfe",
      l,
      k,
      k === "fs" ? { min: 0, max: 1, fmt: formatPercent } : { min: 0.001, max: 10, pow: 3, fmt: formatTime },
    ),
  );
  [
    ["aa", "Attacco"],
    ["ad", "Decad."],
    ["as", "Sostegno"],
    ["ar", "Rilascio"],
  ].forEach(([k, l]) =>
    addPolyKnob(
      "#pae",
      l,
      k,
      k === "as" ? { min: 0, max: 1, fmt: formatPercent } : { min: 0.001, max: 10, pow: 3, fmt: formatTime },
    ),
  );
  addPolyKnob("#ppm", "Inv. filtro", "pmEnv", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#ppm", "Osc B", "pmB", { min: 0, max: 1, fmt: formatPercent });
  addPolyToggle("#ppm", "→ FREQ A", "pmFA");
  addPolyToggle("#ppm", "→ PW A", "pmPW");
  addPolyToggle("#ppm", "→ FILTRO", "pmFl");
  addPolyKnob("#plfo", "Velocità", "lRate", {
    min: 0.05,
    max: 30,
    exp: 1,
    fmt: (v) => v.toFixed(v < 1 ? 2 : 1) + "Hz",
  });
  addPolyKnob("#plfo", "Quantità", "lAmt", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#plfo", "Rumore", "lNoise", { min: 0, max: 1, fmt: formatPercent });
  addPolyToggle("#plfo", "SAW", "lSaw");
  addPolyToggle("#plfo", "TRI", "lTri");
  addPolyToggle("#plfo", "QUADRA", "lSq");
  addPolyToggle("#plfo", "→ FREQ A", "lFA");
  addPolyToggle("#plfo", "→ FREQ B", "lFB");
  addPolyToggle("#plfo", "→ PW A", "lPWA");
  addPolyToggle("#plfo", "→ PW B", "lPWB");
  addPolyToggle("#plfo", "→ FILTRO", "lFl");
  addPolyKnob("#pvoice", "Glide", "glide", { min: 0, max: 2, pow: 3, fmt: formatTime });
  addPolyKnob("#pvoice", "Detune", "uDet", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pvoice", "Velocity", "vel", { min: 0, max: 1, fmt: formatPercent });
  addPolyKnob("#pvoice", "Bend", "bendR", { min: 1, max: 12, step: 1, fmt: (v) => "±" + v + " st" });
  // the old tape echo is deprecated (V2.9.0): the two echo knobs drive the sends to R-ECHO and TAMBURO
  [
    ["Eco R-ECHO", "send1"],
    ["Eco TAMBURO", "send2"],
  ].forEach(([label, k]) =>
    knob($("#pvoice"), {
      label,
      min: 0,
      max: 1,
      def: 0,
      get: () => volanteFx.stripSettings(polyParams)[k],
      set: (v) => {
        setPolyParams(volanteFx.withStrip(polyParams, k, v));
      },
      fmt: formatPercent,
      after: onPolyParamsChanged,
    }),
  );
  addPolyKnob("#pvoice", "Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
  {
    const r = () => $("#yUni").classList.toggle("on", !!polyParams.uni);
    $("#yUni").onclick = () => {
      initAudio();
      polyParams.uni = polyParams.uni ? 0 : 1;
      if (polyNode) polyNode.port.postMessage({ t: "panic" });
      r();
      onPolyParamsChanged();
    };
    renders.push(r);
    r();
  }
  POLY_TABS.forEach(([k, l]) => {
    const b = document.createElement("button");
    b.textContent = l;
    b.dataset.y = k;
    b.onclick = () => setPolyTab(k);
    $("#ytabs").appendChild(b);
  });
  setPolyTab("osc");
  $("#ylcd").onclick = () => {
    if (matchMedia("(min-width:860px) and (min-height:600px)").matches) {
      document.querySelector(".ysec[data-y=prog]").scrollIntoView({ behavior: "smooth" });
      return;
    }
    setPolyTab(polyTab === "prog" ? "osc" : "prog");
  };
}
