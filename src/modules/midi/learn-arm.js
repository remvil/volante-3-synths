// ------------------------------------------------------------------------------------------------
// Arming a knob for MIDI Learn, CC badges, applying a CC to a knob, MIDI message and activity
// display.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../core/hooks.js";
import { setMasterVolume } from "../instruments/synth/panel.js";
import { needMIDI } from "./input.js";
import { learnArmedId, midiMap, saveMidiMap, setLearnArmedId } from "./map.js";
import { knobRegistry } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

const armKnobHook = createHook();

/**
 * Arms control id for LEARN (a second tap on the armed control removes its links). A function added
 * with interceptArmKnobForLearn can handle the tap instead (midi/learn-switches.js: wheels).
 */
export function armKnobForLearn(id) {
  if (armKnobHook.handled(id)) return;
  armKnob(id);
}

/**
 * LEARN on control id: waits for a knob or fader of the keyboard; on the control already waiting,
 * removes its link.
 */
function armKnob(id) {
  if (learnArmedId === id) {
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === id) delete midiMap[k];
    });
    saveMidiMap();
    setLearnArmedId(null);
    markArmedKnob();
    renderCcBadges();
    toast(t("msg.mappingRemoved"));
    return;
  }
  // without a device no CC can arrive: say so instead of waiting for nothing
  if (!needMIDI()) {
    toast(t("msg.learnNeedsDevice"), 4000);
    return;
  }
  setLearnArmedId(id);
  markArmedKnob();
  startLearnArmTimeout();
  toast(t("msg.nowMoveAKnob"), 3500);
}

export let learnArmTimer;

/** Cancels the waiting LEARN after 12 seconds without a control. */
export function startLearnArmTimeout() {
  clearTimeout(learnArmTimer);
  learnArmTimer = setTimeout(() => {
    if (learnArmedId) {
      setLearnArmedId(null);
      markArmedKnob();
      toast(t("msg.learnCancelledNoControl"), 2500);
    }
  }, 12000);
}

/** Marks the MASTER faders while they wait for LEARN. */
export function markMasterArmed() {
  document.querySelectorAll(".mfad.armed").forEach((x) => x.classList.remove("armed"));
  if (learnArmedId === "mix:Master:0")
    document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
}

/** Marks the control waiting for LEARN. */
export function markArmedKnob() {
  markMasterArmed();
  document.querySelectorAll(".knob.armed").forEach((k) => k.classList.remove("armed"));
  if (learnArmedId && knobRegistry[learnArmedId]) knobRegistry[learnArmedId].w.classList.add("armed");
}

/** Shows on each linked control the CC that moves it. */
export function renderCcBadges() {
  Object.values(knobRegistry).forEach((k) => k.w.removeAttribute("data-cc"));
  Object.entries(midiMap).forEach(([k, id]) => {
    if (knobRegistry[id]) knobRegistry[id].w.dataset.cc = "CC" + k.split(":")[1];
  });
}

/** Moves control id to MIDI value val (0–127) and flashes it. */
export function applyCcToKnob(id, val) {
  const k = knobRegistry[id];
  if (!k) return;
  if (id === "mix:Master:0") {
    setMasterVolume((val / 127) * 1.2);
    return;
  }
  k.o.set(k.fromN(val / 127));
  k.render();
  k.o.after && k.o.after();
  k.w.classList.add("act");
  clearTimeout(k.t);
  k.t = setTimeout(() => k.w.classList.remove("act"), 250);
}

/** In LEARN, shows the incoming message (port, channel, type, numbers) in a toast. */
export function showMidiMessage(src, d) {
  const ty = d[0] & 0xf0,
    ch = (d[0] & 15) + 1,
    T =
      {
        0x80: t("msg.noteOff"),
        0x90: t("nav.note"),
        0xb0: "CC",
        0xc0: "PROGRAM",
        0xe0: "PITCH",
        0xd0: "AFTERTOUCH",
      }[ty] || "0x" + ty.toString(16);
  if (ty === 0x80 || (ty === 0x90 && d[2] === 0)) return;
  toast(
    ((src && src.name) || "?").replace(/novation\s*/i, "") +
      " · CH" +
      ch +
      " · " +
      T +
      " " +
      d[1] +
      (d.length > 2 ? " = " + d[2] : ""),
    4000,
  );
}

export let midiActivityTimer;

/** Flashes the MIDI buttons when a message arrives. */
export function flashMidiActivity() {
  document.querySelectorAll(".midib").forEach((b) => b.classList.add("act"));
  clearTimeout(midiActivityTimer);
  midiActivityTimer = setTimeout(
    () => document.querySelectorAll(".midib").forEach((b) => b.classList.remove("act")),
    90,
  );
}

/** Adds fn(id): it returns true when it handled the tap, and then the control is not armed. */
export const interceptArmKnobForLearn = (fn) => armKnobHook.add(fn);
