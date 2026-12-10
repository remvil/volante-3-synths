// ------------------------------------------------------------------------------------------------
// Drumpad programs: 10 programs of 8 pads, defaults, effects and scenes defaults, saving ("v3pads")
// and the drumpad state (selected pad, view, current screen).
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { readJSON, writeJSON } from "../../core/storage.js";
import { clone } from "../../core/util.js";

// [key of the name (src/i18n), colour]
export const PAD_COLORS = [
  ["aria.red", "#ff4a3a"],
  ["aria.orange", "#ff8a2a"],
  ["aria.yellow", "#ffd24a"],
  ["aria.teal", "#3ad6c8"],
  ["aria.blue", "#4a9cff"],
  ["aria.cream", "#ece0c2"],
];

export const DEMO_PADS = [
  ["SPARO", "#ff4a3a", "one"],
  ["SIRENA", "#4a9cff", "loop"],
  ["FRENATA", "#ffd24a", "one"],
  ["PORTIERA", "#ff8a2a", "one"],
  ["RADIO", "#3ad6c8", "gate"],
  ["PASSI", "#ece0c2", "one"],
  ["VETRI", "#4a9cff", "one"],
  ["MOTORE", "#ff8a2a", "loop"],
];

export const PAD_MODE_ICONS = { one: "1×", gate: "▮", loop: "⟳" };

export const TRIVELLA_PAD = {
  name: "TRIVELLA",
  emb: "trivella",
  demo: false,
  file: "",
  mode: "gate",
  rel: 0.3,
  vol: 0.9,
};

/** An empty pad i, with its default colour. */
export const newPad = (i) => ({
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

/** An empty program number p, with 8 empty pads. */
export const newProg = (p) => ({
  name: "PROG " + String(p + 1).padStart(2, "0"),
  pads: [...Array(8)].map((_, i) => newPad(i)),
});

/** The factory drumpad: 10 programs, the first one (POLIZIA) with the demo sounds. */
export function defaultDrumPrograms() {
  const progs = [...Array(10)].map((_, p) => newProg(p));
  progs[0].name = "POLIZIA";
  DEMO_PADS.forEach(([n, c, m], i) =>
    Object.assign(progs[0].pads[i], { name: n, color: c, mode: m, demo: true }),
  );
  Object.assign(progs[0].pads[0], TRIVELLA_PAD);
  return { cur: 0, vol: 0.85, progs };
}

export let drumPrograms;

export const PAD_FX_DEFAULTS = {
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

export const PAD_SCENE_DEFAULTS = {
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

export let saveDrumProgramsTimer;

const saveDrumProgramsHook = createHook();

/** Saves the drumpad ("v3pads") 250 ms after the last change; then the after-hooks (midi/midi-log.js). */
export function saveDrumPrograms() {
  scheduleDrumSave();
  saveDrumProgramsHook.run();
}

const scheduleDrumSave = () => {
  clearTimeout(saveDrumProgramsTimer);
  saveDrumProgramsTimer = setTimeout(() => {
    try {
      writeJSON("v3pads", drumPrograms);
    } catch (_) {}
  }, 250);
};

export let selectedPad = 0,
  view = "play",
  progSel = 0,
  renaming = false,
  lcdHold = false,
  padBus = null;

/** The program loaded in the drumpad (curProg) and its selected pad (curPad). */
export const curProg = () => drumPrograms.progs[drumPrograms.cur],
  curPad = () => curProg().pads[selectedPad];

/** True if pad p has a sound: demo, sample file or embedded sample. */
export const hasSound = (p) => !!(p.demo || p.file || p.emb);

/** Sets selectedPad from another module. */
export function setSelectedPad(value) {
  return (selectedPad = value);
}

/** Sets view from another module. */
export function assignView(value) {
  return (view = value);
}

/** Sets progSel from another module. */
export function setProgSel(value) {
  return (progSel = value);
}

/** Sets renaming from another module. */
export function setRenaming(value) {
  return (renaming = value);
}

/** Sets lcdHold from another module. */
export function setLcdHold(value) {
  return (lcdHold = value);
}

/** Sets padBus from another module. */
export function setPadBus(value) {
  return (padBus = value);
}

/** Calls fn after every saveDrumPrograms (midi/midi-log.js: logs the changed pad notes). */
export const afterSaveDrumPrograms = (fn) => saveDrumProgramsHook.add(fn);

/**
 * At start: loads the saved drumpad and fills in what older saves lack (effects, scenes, pad
 * notes).
 */
export function init() {
  drumPrograms = defaultDrumPrograms();
  try {
    const s = readJSON("v3pads", null);
    if (s && s.progs && s.progs.length === 10) drumPrograms = s;
  } catch (_) {}
  drumPrograms.fx = Object.assign({}, PAD_FX_DEFAULTS, drumPrograms.fx || {});
  drumPrograms.scenes = Object.assign(clone(PAD_SCENE_DEFAULTS), drumPrograms.scenes || {});
  if (!Array.isArray(drumPrograms.padMidi)) drumPrograms.padMidi = Array(8).fill(null);
  {
    const p0 = drumPrograms.progs[0].pads[0];
    if (p0.demo && p0.name === "SPARO") Object.assign(p0, TRIVELLA_PAD);
  }
}
