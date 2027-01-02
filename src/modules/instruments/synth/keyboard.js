// ------------------------------------------------------------------------------------------------
// Synth on-screen keyboard and the computer keyboard (letters play notes on the instrument on
// screen).
// ------------------------------------------------------------------------------------------------

import { keyboard } from "../../components/keyboard.js";
import { createHook } from "../../core/hooks.js";
import { noteName } from "../../core/util.js";
import { bassKey } from "../bass/engine.js";
import { bOct, bassLowestKeyNote } from "../bass/panel.js";

import { polyKey, polyLowestKeyNote, yOct } from "../poly8/keyboard.js";
import { heldNotes, keyOff, keyOn } from "./notes.js";
import { playing, startClock, stopClock } from "./sequencer.js";
import { octaveShift, playMode } from "./state.js";
import { $ } from "../../ui/dom.js";
import { currentScreen, setScreen } from "../../ui/screens.js";
import { toast } from "../../ui/toast.js";
import { t } from "../../../i18n/index.js";

export let keyboardEl;

/** True on a computer with a mouse and a wide window. */
export const isDesk = () => matchMedia("(pointer:fine)").matches && innerWidth >= 900;

/** How many keys the on-screen keyboards show on this screen (25, 37 or 49). */
export const visibleKeyCount = () => (innerWidth >= 1200 ? 49 : innerWidth >= 900 ? 37 : 25);

/** Lowest note of the Synth keyboard, with the octave shift. */
export const lowestKeyNote = () => (visibleKeyCount() > 25 ? 36 : 48) + octaveShift * 12;

export let synthKeyboard;

/** Draws the Synth on-screen keyboard. */
export const buildKbd = () => synthKeyboard.build();

const keyMarked = createHook();

/** Calls fn(n, on) when a note of the Synth is lit or turned off. */
export const afterMarkKey = (fn) => keyMarked.add(fn);

/** Lights or turns off key n of the Synth keyboard. */
export const markKey = (n, on) => {
  synthKeyboard.mark(n, on);
  keyMarked.run(n, on);
};

export const PC_KEYBOARD_LAYOUT = "awsedftgyhujkolp;'";

export const pcKeysHeld = {};

/**
 * At start: builds the Synth keyboard and the computer keyboard (letters play the instrument on
 * screen, arrows change octave).
 */
export function init() {
  keyboardEl = $("#kbd");
  synthKeyboard = keyboard(keyboardEl, {
    count: visibleKeyCount,
    lowest: lowestKeyNote,
    on: (n) => keyOn(n),
    off: (n) => keyOff(n),
    held: () => heldNotes,
  });
  document.addEventListener("contextmenu", (e) => e.preventDefault());
  buildKbd();
  document.addEventListener("keydown", (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.target.tagName === "INPUT") return;
    const k = e.key.toLowerCase(),
      i = PC_KEYBOARD_LAYOUT.indexOf(k);
    if (i >= 0) {
      if (pcKeysHeld[k]) return;
      let n = null;
      if (currentScreen === 3) {
        n = bassLowestKeyNote() + 12 + i;
        bassKey(n, true);
      } else if (currentScreen === 2) {
        n = polyLowestKeyNote() + 12 + i;
        polyKey(n, true);
      } else if (currentScreen === 0) {
        n = lowestKeyNote() + 12 + i;
        keyOn(n);
      }
      if (n != null) pcKeysHeld[k] = [currentScreen, n];
    } else if (k === "z" || k === "x") {
      const d = k === "z" ? "Dn" : "Up",
        id =
          currentScreen === 3
            ? "#bOct" + d
            : currentScreen === 2
              ? "#yOct" + d
              : currentScreen === 0
                ? "#oct" + d
                : null;
      if (id) {
        $(id).click();
        const v = currentScreen === 3 ? bOct : currentScreen === 2 ? yOct : octaveShift;
        toast(
          t(
            "fmt.computerKeyboardOctave",
            noteName(
              (currentScreen === 3
                ? bassLowestKeyNote()
                : currentScreen === 2
                  ? polyLowestKeyNote()
                  : lowestKeyNote()) + 12,
            ),
            (v > 0 ? "+" : "") + v,
          ),
          1400,
        );
      }
    } else if (k === " " && playMode === "seq") {
      e.preventDefault();
      playing ? stopClock() : startClock();
    }
  });
  document.addEventListener("keydown", (e) => {
    const f = { F1: 0, F2: 1, F3: 2, F4: 3 }[e.key];
    if (f != null && !e.repeat) {
      e.preventDefault();
      setScreen(f);
    }
  });
  document.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase(),
      h = pcKeysHeld[k];
    if (!h) return;
    delete pcKeysHeld[k];
    const [sc, n] = h;
    if (sc === 3) bassKey(n, false);
    else if (sc === 2) polyKey(n, false);
    else keyOff(n);
  });
  addEventListener("blur", () =>
    Object.keys(pcKeysHeld).forEach((k) => {
      const [sc, n] = pcKeysHeld[k];
      delete pcKeysHeld[k];
      if (sc === 3) bassKey(n, false);
      else if (sc === 2) polyKey(n, false);
      else keyOff(n);
    }),
  );
}
