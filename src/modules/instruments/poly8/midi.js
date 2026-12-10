// ------------------------------------------------------------------------------------------------
// Poli 8 default CC assignments, program actions from MIDI and the first drawing.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { bassState, loadBassPreset } from "../bass/engine.js";
import { setProg } from "../drumpad/edit.js";
import { drumPrograms } from "../drumpad/programs.js";
import { loadPolyProgram, polyState, renderPolyLcd } from "./engine.js";
import { renderPolyPrograms } from "./programs.js";
import { DEFAULT_CC_PAD, DEFAULT_CC_SYNTH } from "../../midi/default-cc.js";
import { markArmedKnob, startLearnArmTimeout } from "../../midi/learn-arm.js";
import { learnArmedId, learnMode, setLearnArmedId } from "../../midi/map.js";
import { toast } from "../../ui/toast.js";
import { currentScreen } from "../../ui/screens.js";
import { t } from "../../../i18n/index.js";

export const DEFAULT_CC_POLY = {
  21: "pvcf:Taglio:0",
  22: "pvcf:Risonanza:0",
  23: "pvcf:Inviluppo:0",
  24: "ppm:Inv. filtro:0",
  25: "poB:Freq:0",
  26: "poA:PW:0",
  27: "plfo:Velocità:0",
  28: "pvoice:Glide:0",
  41: "pae:Attacco:0",
  42: "pae:Decad.:0",
  43: "pae:Sostegno:0",
  44: "pae:Rilascio:0",
  45: "pfe:Attacco:0",
  46: "pfe:Decad.:0",
  47: "pfe:Sostegno:0",
  48: "pfe:Rilascio:0",
  7: "pvoice:Volume:0",
};

const programActionHook = createHook();

/**
 * ◀ ▶ of the program from MIDI (id "act:prev" or "act:next") on the instrument on screen. A function
 * added with interceptProgramAction can handle it first (instruments/synth/banks.js: the Synth).
 */
export function runProgramAction(id) {
  if (programActionHook.handled(id)) return;
  stepProgram(id);
}

function stepProgram(id) {
  const d = id === "act:prev" ? -1 : 1;
  if (currentScreen === 3) {
    loadBassPreset(bassState.cur + d);
    return;
  }
  if (currentScreen === 2) loadPolyProgram(polyState.cur + d);
  else if (currentScreen === 1) setProg((drumPrograms.cur + d + 10) % 10);
}

/** Adds fn(id): it returns true when it handled ◀ ▶. */
export const interceptProgramAction = (fn) => programActionHook.add(fn);

/**
 * At start: completes the default CC maps (CC 7 is the volume of each instrument, CC 48 is the
 * master) and wires the program actions.
 */
export function init() {
  delete DEFAULT_CC_SYNTH[48];
  delete DEFAULT_CC_PAD[48];
  delete DEFAULT_CC_POLY[48];
  DEFAULT_CC_SYNTH[7] = "mix:Volume:0";
  DEFAULT_CC_PAD[7] = "pvolK:Volume:0";
  DEFAULT_CC_POLY[7] = "pvoice:Volume:0";
  document.addEventListener(
    "click",
    (e) => {
      if (!learnMode) return;
      const b = e.target.closest && e.target.closest("[data-act]");
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      setLearnArmedId(b.dataset.act);
      markArmedKnob();
      startLearnArmTimeout();
      toast(t(learnArmedId === "act:prev" ? "fmt.pressPrevButton" : "fmt.pressNextButton"), 3500);
    },
    true,
  );
  renderPolyLcd();
  renderPolyPrograms();
}
