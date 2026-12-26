// ------------------------------------------------------------------------------------------------
// Opening the MIDI ports (midiInit), status and the MIDI button.
// ------------------------------------------------------------------------------------------------

import { releaseAftertouch } from "./aftertouch.js";
import { createHook } from "../core/hooks.js";
import { initAudio } from "../audio/engine.js";
import { dispatchMidi } from "./dispatch.js";
import { markArmedKnob, renderCcBadges } from "./learn-arm.js";
import { learnMode, midiAccess, setLearnArmedId, setLearnMode, setMidiAccess, setPadLearn } from "./map.js";
import { vRow } from "../ui/program-menu.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

/** The MIDI inputs connected now. */
export const midiInputs = () =>
  midiAccess ? [...midiAccess.inputs.values()].filter((i) => i.state !== "disconnected") : [];

/**
 * True when at least one MIDI input is connected, whatever the model (MPK, SL MkIII or any other).
 * Without one, LEARN can only move controls onto the live rows: learning a CC needs a device.
 */
export const needMIDI = () => midiInputs().length > 0;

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

const midiInitHook = createHook();

/** Opens Web MIDI and listens to every input; silent hides the messages when it fails. */
export async function midiInit(silent) {
  const r = await openMidi(silent);
  midiInitHook.run(r);
  return r;
}

async function openMidi(silent) {
  if (midiAccess) return true;
  if (!navigator.requestMIDIAccess) {
    if (!silent) toast(t("msg.thisBrowserDoesNot2"), 4500);
    return false;
  }
  try {
    setMidiAccess(await navigator.requestMIDIAccess({ sysex: false }));
  } catch (e) {
    if (!silent) toast(t("msg.midiIsBlockedHere"), 4500);
    return false;
  }
  const hook = () => {
    midiAccess.inputs.forEach((inp) => {
      inp.onmidimessage = dispatchMidi;
    });
    return midiStatus();
  };
  midiAccess.onstatechange = () => {
    releaseAftertouch(); // an unplugged keyboard never sends the final 0
    const n = hook();
    toast(
      n
        ? "MIDI: " +
            midiInputs()
              .map((i) => i.name)
              .join(", ")
        : t("msg.midiNoKeyboardConnected"),
    );
  };
  const n = hook();
  if (!silent || n)
    toast(
      n
        ? t(
            "fmt.midiConnected",
            midiInputs()
              .map((i) => i.name)
              .join(", "),
          )
        : t("msg.midiOnButNo"),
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
  setLearnMode(!learnMode);
  setLearnArmedId(null);
  setPadLearn(false);
  document.body.classList.toggle("learn", learnMode);
  markArmedKnob();
  renderCcBadges();
  midiStatus();
  try {
    vRow && [0, 2].forEach((x) => vRow.build(x));
  } catch (_) {}
  toast(
    learnMode
      ? t(needMIDI() ? "msg.learnTapAKnob" : "msg.learnNoDevice")
      : t(
          "fmt.connected",
          midiInputs()
            .map((i) => i.name)
            .join(", "),
        ),
    learnMode ? (needMIDI() ? 3800 : 5000) : 2500,
  );
}

/** Calls fn after every midiInit (midi/midi-log.js: logs keyboards plugged in and out). */
export const afterMidiInit = (fn) => midiInitHook.add(fn);

/** At start: wires the MIDI buttons. */
export function init() {
  document.querySelectorAll(".midib").forEach((b) => (b.onclick = toggleMidi));
}
