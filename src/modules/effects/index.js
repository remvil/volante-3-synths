// ------------------------------------------------------------------------------------------------
// The effects as one object (volanteFx): the rack (createFxRack, stripSettings, withStrip, defaults) and
// what the EFFETTI window needs from the engines and the panels.
// ------------------------------------------------------------------------------------------------

import * as rack from "./rack.js";
import {
  MODES as R_ECHO_MODES,
  headTime as rEchoHeadTime,
  repeatsText as rEchoRepeats,
  describeMode as rEchoMode,
} from "./echo/r-echo/engine.js";
import {
  headTime as drumHeadTime,
  repeatsText as drumRepeats,
  describeHeads as drumHeads,
} from "./echo/drum-echo/engine.js";
import { MODES as ENSEMBLE_MODES } from "./modulation/ensemble/engine.js";
import { mountREchoPanel } from "./echo/r-echo/panel.js";
import { mountDrumPanel } from "./echo/drum-echo/panel.js";
import { mountEnsemblePanel } from "./modulation/ensemble/panel.js";

export const volanteFx = Object.assign({}, rack, {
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
