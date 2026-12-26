// ------------------------------------------------------------------------------------------------
// Synth state: sound parameters (synthParams), sequencer settings and steps, play state (HOLD,
// octave, play mode, tool, transpose). Loaded from the browser with the key "v3state".
// ------------------------------------------------------------------------------------------------

import { readJSON } from "../../core/storage.js";
import { createParamOverlay } from "../../core/param-overlay.js";
import { clone, merge } from "../../core/util.js";
import { DEFAULT_STEPS, SEQ_DEFAULTS, SYNTH_DEFAULTS } from "./defaults.js";

export let synthParams, seqSettings, steps;

export let holdOn = false,
  octaveShift = 0,
  playMode = "keys",
  tool = "sel",
  rec = false,
  sel = 0,
  transpose = 0;

/** Sets sel from another module. */
export function setSel(value) {
  return (sel = value);
}

/** Sets transpose from another module. */
export function setTranspose(value) {
  return (transpose = value);
}

/** Sets synthParams from another module. */
export function setSynthParams(value) {
  return (synthParams = value);
}

/** The aftertouch on top of synthParams: who sends them to the sound does it inside run(). */
export const synthOverlay = createParamOverlay(() => synthParams, setSynthParams);

/** Sets playMode from another module. */
export function setPlayMode(value) {
  return (playMode = value);
}

/** Sets holdOn from another module. */
export function setHoldOn(value) {
  return (holdOn = value);
}

/** Sets octaveShift from another module. */
export function setOctaveShift(value) {
  return (octaveShift = value);
}

/** Sets tool from another module. */
export function setTool(value) {
  return (tool = value);
}

/** Sets rec from another module. */
export function setRec(value) {
  return (rec = value);
}

/** Sets steps from another module. */
export function setSteps(value) {
  return (steps = value);
}

/** At start: loads the saved Synth state ("v3state"), with the defaults for what is missing. */
export function init() {
  synthParams = clone(SYNTH_DEFAULTS);
  seqSettings = clone(SEQ_DEFAULTS);
  steps = clone(DEFAULT_STEPS);
  try {
    const s = readJSON("v3state", null);
    if (s) {
      synthParams = merge(SYNTH_DEFAULTS, s.P || {});
      seqSettings = merge(SEQ_DEFAULTS, s.R || {});
      if (s.steps && s.steps.length === 8) steps = s.steps;
    }
  } catch (_) {}
}
