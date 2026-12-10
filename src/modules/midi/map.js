// ------------------------------------------------------------------------------------------------
// MIDI state and map: access, LEARN mode, midiMap (saved as "v3midi"), knob groups and which screen
// a control belongs to.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../core/hooks.js";
import { readJSON, writeJSON } from "../core/storage.js";

import { currentScreen } from "../ui/screens.js";

export let midiAccess = null,
  learnMode = false,
  learnArmedId = null,
  padLearn = false;

export let midiMap = {};

const saveMidiMapHook = createHook();

/** Saves the MIDI map ("v3midi"); then the after-hooks (midi/midi-log.js logs the changed links). */
export function saveMidiMap() {
  writeJSON("v3midi", midiMap);
  saveMidiMapHook.run();
}

export const PAD_KNOB_GROUPS = ["pvolK", "pknobs", "fxF", "fxR", "fxE"],
  POLY_KNOB_GROUPS = ["poA", "poB", "pmix", "pvcf", "pfe", "pae", "ppm", "plfo", "pvoice"];

/**
 * The screen a control belongs to, used as the prefix of its MIDI links: 0 Synth, 1 Pad, 2 Poli 8,
 * 3 Bass, "G" for the slots of the LIVE page (linked for the whole app). Program actions ("act:")
 * belong to the screen that is visible.
 */
export function screenOfControl(id) {
  if (String(id || "").startsWith("live:")) return "G";
  const p = (id || "").split(":")[0];
  if (p === "mlive") return 0; // live row of the Synth (wide view)
  if (p === "ylive") return 2; // live row of the Poli 8 (wide view)
  if (!id || id.startsWith("act:")) return currentScreen;
  return p === "bknobs" ? 3 : PAD_KNOB_GROUPS.includes(p) ? 1 : POLY_KNOB_GROUPS.includes(p) ? 2 : 0;
}

/** True for the CC numbers of the knobs, faders, modulation, volume and pedal. */
export const isKnobCC = (c) => (c >= 21 && c <= 28) || (c >= 41 && c <= 48) || c === 7 || c === 1 || c === 64;

/** The control linked to CC cc on channel ch for the screen on view, or null. */
export function midiMapLookup(ch, cc) {
  const gm = midiMap["G|" + ch + ":" + cc];
  if (gm) return gm;
  const v = midiMap[currentScreen + "|" + ch + ":" + cc];
  if (v) return v;
  const g = midiMap[ch + ":" + cc];
  return g && screenOfControl(g) === currentScreen && !g.startsWith("act:") ? g : null;
}

/** Sets padLearn from another module. */
export function setPadLearn(value) {
  return (padLearn = value);
}

/** Sets midiAccess from another module. */
export function setMidiAccess(value) {
  return (midiAccess = value);
}

/** Sets learnMode from another module. */
export function setLearnMode(value) {
  return (learnMode = value);
}

/** Sets learnArmedId from another module. */
export function setLearnArmedId(value) {
  return (learnArmedId = value);
}

/** Sets midiMap from another module. */
export function setMidiMap(value) {
  return (midiMap = value);
}

// RESET MIDI: who keeps links outside midiMap (wheels, the knobs of the MPK row) clears its own
const resetHooks = [];
/**
 * Runs fn(what) after every RESET MIDI. what is { screen: 0–3 } for one instrument, { all: true }
 * for RESET TOTALE.
 */
export function afterMidiReset(fn) {
  resetHooks.push(fn);
}
/** Called by RESET MIDI once midiMap is cleared: runs the afterMidiReset hooks. */
export function midiResetDone(what) {
  resetHooks.forEach((fn) => {
    try {
      fn(what);
    } catch (_) {}
  });
}

/** Calls fn after every saveMidiMap. */
export const afterSaveMidiMap = (fn) => saveMidiMapHook.add(fn);

/** At start: loads the saved MIDI map, without program actions from old saves. */
export function init() {
  try {
    midiMap = readJSON("v3midi", {}) || {};
  } catch (_) {}
  Object.keys(midiMap).forEach((k) => {
    if (String(midiMap[k]).startsWith("act:")) delete midiMap[k];
  });
  saveMidiMap();
}
