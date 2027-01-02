// ------------------------------------------------------------------------------------------------
// window.volante: the few parts of the app reachable from the browser console and from the tests
// (tests/*.py). Nothing in the app uses it: the modules import each other. The values are read
// when asked, so they are always the current ones.
// ------------------------------------------------------------------------------------------------

import * as i18n from "../i18n/index.js";
import { analyser, applyGlobals, fxRack } from "./audio/engine.js";
import { volanteFx } from "./effects/index.js";
import { selectedPad, setSelectedPad } from "./instruments/drumpad/programs.js";
import {
  POLY_BANK_COUNT,
  loadPolyProgram,
  polyParams,
  polyProgramName,
  polyState,
} from "./instruments/poly8/engine.js";
import { migratePolyLayout } from "./instruments/poly8/layout.js";

import { polyBankOps, yProgOps } from "./instruments/poly8/programs.js";
import { readBankFile } from "./storage/bank-files.js";
import { openBankManager } from "./ui/bank-manager.js";
import { openTransferWizard } from "./ui/transfer-wizard.js";
import { keyOff, keyOn } from "./instruments/synth/notes.js";
import { monoBank } from "./instruments/synth/banks.js";
import { setSynthParams, synthParams } from "./instruments/synth/state.js";
import { vFx } from "./effects/fx-window.js";
import { peekLines } from "./live/postit-peek.js";
import { currentProgram } from "./live/programs.js";
import { findProgram } from "./live/setlist-model.js";
import { onHandsFrame } from "./motion/motion.js";
import { slDisplayOn, slMk3Active, toSlAscii } from "./midi/sl-mk3.js";
import { flushSaves } from "./storage/backup.js";
import { knobRegistry } from "./ui/dom.js";
import { currentScreen, setScreen } from "./ui/screens.js";
import { toast } from "./ui/toast.js";

/** Publishes window.volante. */
export function exposeConsole() {
  window.volante = {
    i18n,
    toast,
    keyOn,
    keyOff,
    setScreen: (s) => setScreen(s),
    loadPolyProgram,
    polyProgramName,
    migratePolyLayout,
    polyBankOps,
    openBankManager,
    openTransferWizard,
    readBankFile,
    findProgram,
    currentProgram,
    peekLines,
    toSlAscii,
    flushSaves,
    onHandsFrame,
    knobRegistry,
    volanteFx,
    applyGlobals,
    get fxRack() {
      return fxRack;
    },
    get analyser() {
      return analyser;
    },
    get vFx() {
      return vFx;
    },
    get currentScreen() {
      return currentScreen;
    },
    get selectedPad() {
      return selectedPad;
    },
    set selectedPad(i) {
      setSelectedPad(i);
    },
    get synthParams() {
      return synthParams;
    },
    set synthParams(p) {
      setSynthParams(p);
    },
    get monoBank() {
      return monoBank;
    },
    get polyBankCount() {
      return POLY_BANK_COUNT;
    },
    get polyOps() {
      return yProgOps;
    },
    get polyState() {
      return polyState;
    },
    get polyParams() {
      return polyParams;
    },
    get slDisplayOn() {
      return slDisplayOn;
    },
    get slMk3Active() {
      return slMk3Active;
    },
  };
}
