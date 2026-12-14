// ------------------------------------------------------------------------------------------------
// The MIDI links of the LIVE control slots: LEARN of a slot (replacing the old link) and their reset.
// ------------------------------------------------------------------------------------------------

import { interceptMidiCC, midiCC } from "../midi/cc.js";
import { markArmedKnob, renderCcBadges } from "../midi/learn-arm.js";
import { controlName, learnCurrentTarget, learnPending, physicalControlName } from "../midi/learn.js";
import { learnArmedId, learnMode, midiMap, saveMidiMap, setLearnArmedId } from "../midi/map.js";
import { askConfirm } from "../ui/confirm.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { onLiveMidiReset } from "./live-page.js";

// the controls of the MPK that are never learned on a slot (pads, joystick, sustain, modulation)
const reserved = (ch, cc) =>
  (ch === 1 && cc >= 51 && cc <= 58) || (cc >= 76 && cc <= 79) || cc === 48 || cc === 1;

/** At start: a LIVE slot taken with LEARN replaces the previous link of that slot. */
export function init() {
  onLiveMidiReset(() => {
    Object.keys(midiMap).forEach((k) => {
      if (String(midiMap[k]).startsWith("live:")) delete midiMap[k];
    });
    saveMidiMap();
    renderCcBadges();
    toast(t("fmt.mappingsCleared", "LIVE"));
  });

  let asking = false;
  interceptMidiCC((ch, cc, v) => {
    // while the replace question is open, the knob that caused it does nothing
    if (asking) return true;
    const onSlot = learnMode && learnArmedId && String(learnArmedId).startsWith("live:") && !reserved(ch, cc);
    if (onSlot) {
      const arm0 = learnArmedId,
        ch0 = ch === 16 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47)) ? 1 : ch,
        cur =
          learnCurrentTarget("G", ch0, cc) ||
          Object.keys(midiMap)
            .map((k) => (k.endsWith("|" + ch + ":" + cc) ? midiMap[k] : null))
            .find((x) => x && x !== "none");
      if (cur && cur !== arm0 && !learnPending) {
        const nm = (x) =>
          String(x).startsWith("live:") ? t("fmt.rowSlot", +String(x).slice(5) + 1) : controlName(x);
        asking = true;
        setLearnArmedId(null);
        markArmedKnob();
        askConfirm(
          t("fmt.ccAlreadyDrives", physicalControlName(ch0, cc), nm(cur), nm(arm0)),
          () => {
            asking = false;
            setLearnArmedId(arm0);
            midiCC(ch, cc, v);
          },
          () => {
            asking = false;
            toast(t("live.cancelled"));
          },
        );
        return true;
      }
      Object.keys(midiMap).forEach((k) => {
        if (midiMap[k] === arm0) delete midiMap[k];
      });
      Object.keys(midiMap).forEach((k) => {
        if (k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
      });
    } else if (learnMode && learnArmedId && learnArmedId !== "mix:Master:0") {
      if (String(midiMap["G|" + ch + ":" + cc] || "").startsWith("live:"))
        delete midiMap["G|" + ch + ":" + cc];
      Object.keys(midiMap).forEach((k) => {
        if (k[0] === "K" && k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
      });
    }
    return false;
  });
}
