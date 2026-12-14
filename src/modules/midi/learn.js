// ------------------------------------------------------------------------------------------------
// MIDI Learn: confirmation and saving of a new assignment.
// ------------------------------------------------------------------------------------------------

import { DEFAULT_CC_POLY } from "../instruments/poly8/midi.js";
import { catalogName } from "../ui/control-catalog.js";
import { DEFAULT_CC_SYNTH } from "./default-cc.js";
import { markArmedKnob, renderCcBadges } from "./learn-arm.js";
import { midiMap, saveMidiMap, screenOfControl, setLearnArmedId } from "./map.js";
import { knobRegistry } from "../ui/dom.js";
import { vRow } from "../ui/program-menu.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

export let learnPending = false;

/** The control that CC cc on channel ch moves now on screen s, or null. */
export const learnCurrentTarget = (s, ch, cc) => {
  const g = midiMap["G|" + ch + ":" + cc];
  if (g) return g;
  const v = midiMap[s + "|" + ch + ":" + cc];
  if (v) return v === "none" ? null : v;
  if (ch === 1 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47))) {
    const D = s === 2 ? DEFAULT_CC_POLY : s === 0 ? DEFAULT_CC_SYNTH : null;
    return (D && D[cc]) || null;
  }
  return null;
};

/** Name of the physical control that sends CC cc on channel ch, like "manopola 3". */
export const physicalControlName = (ch, cc) =>
  ch === 1 && cc >= 21 && cc <= 28
    ? t("fmt.physKnob", cc - 20)
    : ch === 1 && cc >= 41 && cc <= 48
      ? t("fmt.physFader", cc - 40)
      : "CC " + cc;

/** Readable name of control id for the messages. */
export const controlName = (id) =>
  id.startsWith("act:") ? (id === "act:prev" ? t("msg.programPrev") : t("msg.programNext")) : catalogName(id);

/** Saves the LEARN link: CC cc on channel ch now moves control arm. */
export function learnApply(ch, cc, arm) {
  delete midiMap[ch + ":" + cc];
  if (arm === "mix:Master:0") {
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === "mix:Master:0" || k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
    });
    midiMap["G|" + ch + ":" + cc] = arm;
  } else {
    const gk = "G|" + ch + ":" + cc;
    if (midiMap[gk] === "mix:Master:0")
      toast(
        t("fmt.masterWasCC", knobRegistry[arm] ? knobRegistry[arm].o.label : t("msg.theNewControl")),
        4000,
      );
    delete midiMap[gk];
    midiMap[screenOfControl(arm) + "|" + ch + ":" + cc] = arm;
  }
  if (arm !== "mix:Master:0" && !String(arm).startsWith("act:")) {
    const sc = screenOfControl(arm),
      D = sc === 2 ? DEFAULT_CC_POLY : sc === 0 ? DEFAULT_CC_SYNTH : null;
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === arm && k.startsWith(sc + "|") && k !== sc + "|" + ch + ":" + cc) delete midiMap[k];
    });
    if (D)
      Object.keys(D).forEach((c2) => {
        c2 = +c2;
        if (D[c2] === arm && !(ch === 1 && c2 === cc) && !midiMap[sc + "|1:" + c2])
          midiMap[sc + "|1:" + c2] = "none";
      });
  }
  saveMidiMap();
  const lab = knobRegistry[arm]
    ? knobRegistry[arm].o.label
    : arm === "act:prev"
      ? t("msg.programPrev")
      : t("msg.programNext");
  setLearnArmedId(null);
  markArmedKnob();
  renderCcBadges();
  toast("CC " + cc + " → " + lab.toUpperCase() + " ✓");
  try {
    vRow && [0, 2].forEach((x) => vRow.build(x));
  } catch (_) {}
}

/** Sets learnPending from another module. */
export function setLearnPending(value) {
  return (learnPending = value);
}
