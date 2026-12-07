// ------------------------------------------------------------------------------------------------
// Opening the MIDI ports (midiInit), status and the MIDI button.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { dispatchMidi } from "./dispatch.js";
import { markArmedKnob, renderCcBadges } from "./learn-arm.js";
import { learnMode, midiAccess, setLearnArmedId, setLearnMode, setMidiAccess, setPadLearn } from "./map.js";
import { vFila } from "../ui/program-menu.js";
import { toast } from "../ui/toast.js";

/** The MIDI inputs connected now. */
export const midiInputs = () =>
  midiAccess ? [...midiAccess.inputs.values()].filter((i) => i.state !== "disconnected") : [];

/** Updates the MIDI buttons (connected, LEARN) and returns how many inputs there are. */
export function midiStatus() {
  const n = midiInputs().length;
  document.querySelectorAll(".midib").forEach((b) => {
    b.classList.toggle("ok", n > 0);
    b.classList.toggle("on", learnMode);
    b.lastChild.textContent = learnMode ? "LEARN" : "MIDI";
  });
  return n;
}

/** Opens Web MIDI and listens to every input; silent hides the messages when it fails. */
export async function midiInit(silent) {
  if (midiAccess) return true;
  if (!navigator.requestMIDIAccess) {
    if (!silent) toast("Questo browser non supporta il MIDI: serve Chrome (Android o computer)", 4500);
    return false;
  }
  try {
    setMidiAccess(await navigator.requestMIDIAccess({ sysex: false }));
  } catch (e) {
    if (!silent) toast("MIDI bloccato qui: apri il file volante3.html in Chrome", 4500);
    return false;
  }
  const hook = () => {
    midiAccess.inputs.forEach((inp) => {
      inp.onmidimessage = dispatchMidi;
    });
    return midiStatus();
  };
  midiAccess.onstatechange = () => {
    const n = hook();
    toast(
      n
        ? "MIDI: " +
            midiInputs()
              .map((i) => i.name)
              .join(", ")
        : "MIDI: nessuna tastiera collegata",
    );
  };
  const n = hook();
  if (!silent || n)
    toast(
      n
        ? "MIDI collegato: " +
            midiInputs()
              .map((i) => i.name)
              .join(", ")
        : "MIDI attivo, ma nessuna tastiera trovata",
      3200,
    );
  return true;
}

/** The MIDI button: opens MIDI the first time, then turns LEARN on and off. */
export async function toggleMidi() {
  initAudio();
  if (!midiAccess) {
    await midiInit(false);
    return;
  }
  if (!learnMode && !midiInputs().length) {
    midiStatus();
    toast("Il browser non vede tastiere MIDI: ricollega la Launchkey e tocca di nuovo MIDI", 4500);
    return;
  }
  setLearnMode(!learnMode);
  setLearnArmedId(null);
  setPadLearn(false);
  document.body.classList.toggle("learn", learnMode);
  markArmedKnob();
  renderCcBadges();
  midiStatus();
  try {
    vFila && [0, 2].forEach((x) => vFila.build(x));
  } catch (_) {}
  toast(
    learnMode
      ? "LEARN: tocca una manopola sullo schermo, poi muovi un controllo. Ogni controllo della tastiera viene mostrato qui"
      : "Collegato: " +
          midiInputs()
            .map((i) => i.name)
            .join(", "),
    learnMode ? 3800 : 2500,
  );
}

/** Replaces midiInit: midi/midi-log.js wraps it to log keyboards plugged in and out. */
export function replaceMidiInit(fn) {
  midiInit = fn;
}

/** At start: wires the MIDI buttons. */
export function init() {
  document.querySelectorAll(".midib").forEach((b) => (b.onclick = toggleMidi));
}
