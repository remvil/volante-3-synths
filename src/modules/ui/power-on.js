// ------------------------------------------------------------------------------------------------
// The POWER ON button of the start screen: starts the audio, opens MIDI and the SL MkIII display.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { polyInit } from "../instruments/poly8/engine.js";
import { midiInit } from "../midi/input.js";
import { autoSlDisplay } from "../midi/sl-mk3.js";
import { updateBodyPadding } from "./dock.js";
import { $ } from "./dom.js";

/**
 * At start: wires POWER ON: starts the audio, opens MIDI (and the SL display), starts the Poli 8
 * engine and the demo sounds.
 */
export function init() {
  $("#start").onclick = () => {
    initAudio();
    // dopo il MIDI: se c'è una SL MkIII il display si accende da solo
    midiInit(true).then(() => autoSlDisplay());
    polyInit();
    $("#start").remove();
    updateBodyPadding();
  };
}
