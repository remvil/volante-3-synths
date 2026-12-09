// ------------------------------------------------------------------------------------------------
// MIDI Learn: confirmation and saving of a new assignment.
// ------------------------------------------------------------------------------------------------

import { DEFAULT_CC_POLY } from "../instruments/poly8/midi.js";
import { vCatName } from "../live/live-page.js";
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
    ? "manopola " + (cc - 20)
    : ch === 1 && cc >= 41 && cc <= 48
      ? "fader " + (cc - 40)
      : "CC " + cc;

/** Readable name of control id for the messages. */
export const controlName = (id) =>
  id.startsWith("act:")
    ? id === "act:prev"
      ? "PROGRAMMA ◀"
      : "PROGRAMMA ▶"
    : vCatName
      ? vCatName(id)
      : knobRegistry[id]
        ? knobRegistry[id].o.label
        : id;

/** Asks to confirm a LEARN that replaces a link: yes() or no() runs after the choice. */
export function askLearnConfirm(msg, yes, no) {
  const o = document.createElement("div");
  o.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:#000a;display:flex;align-items:center;justify-content:center";
  o.innerHTML =
    '<div style="background:#1c1814;border:1px solid #6a5a4a;border-radius:10px;padding:18px 20px;max-width:380px;color:#e9e1cf;font:14px/1.5 \'IBM Plex Mono\',monospace;box-shadow:0 10px 40px #000"><div style="margin-bottom:14px">' +
    msg +
    '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-n>' +
    t("keyboards.cancel") +
    '</button><button class="btn on" data-y>CONFERMA</button></div></div>';
  const done = (f) => {
    o.remove();
    removeEventListener("keydown", kd, true);
    f();
  };
  const kd = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      done(no);
    } else if (e.key === "Enter") {
      e.preventDefault();
      done(yes);
    }
  };
  o.querySelector("[data-n]").onclick = () => done(no);
  o.querySelector("[data-y]").onclick = () => done(yes);
  addEventListener("keydown", kd, true);
  document.body.appendChild(o);
  o.querySelector("[data-y]").focus();
}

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
        "Quel CC era il MASTER: ora comanda " +
          (knobRegistry[arm] ? knobRegistry[arm].o.label : "il nuovo controllo") +
          " (il master resta scollegato)",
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
      ? "PROGRAMMA ◀"
      : "PROGRAMMA ▶";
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
