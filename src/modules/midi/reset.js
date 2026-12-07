// ------------------------------------------------------------------------------------------------
// Buttons to unlink a pad, learn a pad note and reset the MIDI map.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { renderPad } from "../instruments/drumpad/edit.js";
import { drumPrograms, saveDrumPrograms, selectedPad } from "../instruments/drumpad/programs.js";
import { midiInit } from "./input.js";
import { renderCcBadges } from "./learn-arm.js";
import { midiAccess, padLearn, saveMidiMap, setMidiMap, setPadLearn } from "./map.js";
import { $ } from "../ui/dom.js";
import { toast } from "../ui/toast.js";

/** At start: wires the buttons to unlink a pad, learn a pad note and reset the MIDI map. */
export function init() {
  $("#pUnlink").onclick = () => {
    const m = drumPrograms.padMidi[selectedPad];
    if (!m) return;
    drumPrograms.padMidi[selectedPad] = null;
    saveDrumPrograms();
    renderPad();
    toast("PAD " + (selectedPad + 1) + " scollegato dalla nota " + m.note, 3000);
  };
  $("#pMidiN").onclick = async () => {
    initAudio();
    if (!midiAccess && !(await midiInit(false))) return;
    setPadLearn(!padLearn);
    toast(
      padLearn ? "Suona sulla tastiera il pad da collegare al PAD " + (selectedPad + 1) : "Annullato",
      3500,
    );
  };
  $("#yMidiReset").onclick = () => $("#midiReset").click();
  $("#midiReset").onclick = () => {
    setMidiMap({});
    saveMidiMap();
    drumPrograms.padMidi = Array(8).fill(null);
    saveDrumPrograms();
    renderCcBadges();
    renderPad();
    toast("Collegamenti MIDI azzerati");
  };
}
