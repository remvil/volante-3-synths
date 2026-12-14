// ------------------------------------------------------------------------------------------------
// Incoming control changes (midiCC): wheels, pedals, mapped knobs, pads.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../core/hooks.js";
import { initAudio, setSynthModWheel } from "../audio/engine.js";
import { setBassModWheel } from "../instruments/bass/engine.js";
import { DEFAULT_CC_BASS } from "../instruments/bass/panel.js";
import { padRelease, triggerPad } from "../instruments/drumpad/audio.js";
import { renderPad } from "../instruments/drumpad/edit.js";
import { setSelectedPad } from "../instruments/drumpad/programs.js";
import { polyModWheel, setPolyHold } from "../instruments/poly8/keyboard.js";
import { DEFAULT_CC_POLY, runProgramAction } from "../instruments/poly8/midi.js";
import { releaseUnheld } from "../instruments/synth/notes.js";
import { setMasterVolume } from "../instruments/synth/panel.js";
import { holdOn, setHoldOn } from "../instruments/synth/state.js";
import { DEFAULT_CC_PAD, DEFAULT_CC_SYNTH } from "./default-cc.js";
import { isRawMpkCC } from "./dispatch.js";
import { applyCcToKnob, markArmedKnob } from "./learn-arm.js";
import {
  controlName,
  learnApply,
  learnCurrentTarget,
  learnPending,
  physicalControlName,
  setLearnPending,
} from "./learn.js";
import { isKnobCC, learnArmedId, learnMode, midiMapLookup, screenOfControl, setLearnArmedId } from "./map.js";
import { askConfirm } from "../ui/confirm.js";
import { $ } from "../ui/dom.js";
import { currentScreen, setScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

const midiCCHook = createHook();

/**
 * A control change from MIDI. A function added with interceptMidiCC sees it first and can handle it
 * (live/live-page.js: LEARN of the LIVE slots).
 */
export function midiCC(ch, cc, v) {
  if (midiCCHook.handled(ch, cc, v)) return;
  handleCC(ch, cc, v);
}

/**
 * Control change cc with value v on channel ch: pads (CC 51–58), instrument buttons (76–79), master
 * (48), wheels and pedal, linked knobs, LEARN.
 */
function handleCC(ch, cc, v) {
  if (ch === 1 && cc >= 51 && cc <= 58 && !isRawMpkCC(cc)) {
    const i = cc - 51;
    if (learnMode && learnArmedId) {
      if (v > 0) toast(t("msg.cc5158Play"), 3500);
      return;
    }
    if (v > 0) {
      initAudio();
      setSelectedPad(i);
      triggerPad(i, 1);
      if (currentScreen === 1) renderPad();
    } else padRelease(i);
    return;
  }
  if (cc >= 76 && cc <= 79 && !isRawMpkCC(cc)) {
    if (v > 0) {
      if (learnMode && learnArmedId) toast(t("msg.theSynthPadPoly"), 3500);
      else setScreen(cc - 76);
    }
    return;
  }
  if (learnMode && learnArmedId && ((cc === 48 && !isRawMpkCC(cc)) || cc === 1)) {
    toast(t("msg.fader8MasterAnd"), 3500);
    return;
  }
  if (learnMode && learnArmedId && learnArmedId.startsWith("act:") && (isKnobCC(cc) || v === 0)) {
    if (v !== 0) toast(t("msg.thatIsAKnob"), 3000);
    return;
  }
  if (learnPending) return;
  if (learnMode && learnArmedId) {
    if (ch === 16 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47))) ch = 1;
    const arm = learnArmedId,
      sc = screenOfControl(arm),
      cur = arm === "mix:Master:0" ? null : learnCurrentTarget(sc, ch, cc);
    const go = () => {
      learnApply(ch, cc, arm);
    };
    if (cur && cur !== arm && !String(arm).startsWith("act:")) {
      setLearnArmedId(null);
      setLearnPending(true);
      markArmedKnob();
      askConfirm(
        t("fmt.ccAlreadyDrives", physicalControlName(ch, cc), controlName(cur), controlName(arm)),
        () => {
          setLearnPending(false);
          go();
        },
        () => {
          setLearnPending(false);
          toast(t("live.cancelled"));
        },
      );
      return;
    }
    go();
    return;
  }
  if (cc === 48) {
    setMasterVolume((v / 127) * 1.2);
    return;
  }
  if (cc === 1) {
    if (currentScreen === 3) setBassModWheel(v / 127);
    else if (currentScreen === 2) polyModWheel(v / 127);
    else if (currentScreen === 0) setSynthModWheel(v / 127);
    return;
  }
  if (cc === 64 && currentScreen === 2) {
    setPolyHold(v >= 64);
    return;
  }
  if (cc === 64 && currentScreen === 1) return;
  if (cc === 64) {
    const on = v >= 64;
    if (on !== holdOn) {
      setHoldOn(on);
      $("#hold").classList.toggle("on", holdOn);
      if (!holdOn) releaseUnheld();
    }
    return;
  }
  const id =
    midiMapLookup(ch, cc) ||
    (currentScreen === 3
      ? DEFAULT_CC_BASS
      : currentScreen === 2
        ? DEFAULT_CC_POLY
        : currentScreen
          ? DEFAULT_CC_PAD
          : DEFAULT_CC_SYNTH)[cc];
  if (!id) return;
  if (id.startsWith("act:")) {
    if (v > 0) runProgramAction(id);
    return;
  }
  applyCcToKnob(id, v);
}

/** Adds fn(ch, cc, v): it returns true when it handled the message, and then nothing else happens. */
export const interceptMidiCC = (fn) => midiCCHook.add(fn);
