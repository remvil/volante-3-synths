// ------------------------------------------------------------------------------------------------
// Ponte tra i moduli e il codice non ancora diviso in moduli.
//
// Il build (scripts/build.mjs) riunisce questo file e tutto quello che importa in
// un unico script, caricato prima del blocco principale. Qui ogni modulo viene
// reso disponibile con il suo nome di sempre, così il codice vecchio lo trova.
// Quando tutto sarà diviso in moduli, questo file sparirà.
// ------------------------------------------------------------------------------------------------

import { knob } from "./components/knob.js";
import { seg } from "./components/segmented.js";
import { wheel } from "./components/wheel.js";
import { fader, renderFader } from "./components/fader.js";
import { keyboard } from "./components/keyboard.js";
import * as util from "./core/util.js";
import * as storage from "./core/storage.js";
import * as synthDefaults from "./instruments/synth/defaults.js";
import * as i18n from "../i18n/index.js";
import * as rack from "./effects/rack.js";
import {
  MODES as R_ECHO_MODES,
  headTime as rEchoHeadTime,
  repeatsText as rEchoRepeats,
  describeMode as rEchoMode,
} from "./effects/echo/r-echo/engine.js";
import {
  headTime as drumHeadTime,
  repeatsText as drumRepeats,
  describeHeads as drumHeads,
} from "./effects/echo/drum-echo/engine.js";
import { MODES as ENSEMBLE_MODES } from "./effects/modulation/ensemble/engine.js";
import { mountREchoPanel } from "./effects/echo/r-echo/panel.js";
import { mountDrumPanel } from "./effects/echo/drum-echo/panel.js";
import { mountEnsemblePanel } from "./effects/modulation/ensemble/panel.js";

// effects: the rack (createFxRack, stripSettings, withStrip, defaults) and the helpers used by the panel
const volanteFx = Object.assign({}, rack, {
  R_ECHO_MODES,
  rEchoHeadTime,
  rEchoRepeats,
  rEchoMode,
  drumHeadTime,
  drumRepeats,
  drumHeads,
  ENSEMBLE_MODES,
  mountREchoPanel,
  mountDrumPanel,
  mountEnsemblePanel,
});

Object.assign(globalThis, util, storage, synthDefaults, {
  knob,
  seg,
  wheel,
  fader,
  renderFader,
  keyboard,
  i18n,
  volanteFx,
});
