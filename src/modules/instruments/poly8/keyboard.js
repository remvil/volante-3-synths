// ------------------------------------------------------------------------------------------------
// Poli 8 on-screen keyboard, octave, HOLD, STOP and wheels.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../../audio/engine.js";
import { keyboard } from "../../components/keyboard.js";
import { createHook } from "../../core/hooks.js";
import { wheel } from "../../components/wheel.js";
import { polyInit, polyNode } from "./engine.js";
import { buildKbd, visibleKeyCount } from "../synth/keyboard.js";
import { regWheel } from "../synth/wheels.js";
import { $ } from "../../ui/dom.js";

export const yDown = new Set();

export let polyKeyboardEl;

export let yOct = 0;

/** Lowest note of the Poli 8 keyboard, with the octave shift. */
export const polyLowestKeyNote = () => (visibleKeyCount() > 25 ? 36 : 48) + yOct * 12;

export let polyKeyboard;

/** Draws the Poli 8 on-screen keyboard. */
export const buildPolyKeyboard = () => polyKeyboard.build();

const keyMarked = createHook();

/** Calls fn(n, on) when a note of the Poli 8 is lit or turned off. */
export const afterMarkPolyKey = (fn) => keyMarked.add(fn);

/** Lights or turns off key n of the Poli 8 keyboard. */
export const markPolyKey = (n, on) => {
  polyKeyboard.mark(n, on);
  keyMarked.run(n, on);
};

/** Poli 8 key n pressed (on) or released; the first press starts the engine. */
export function polyKey(n, on, vel = 0.8) {
  if (!polyNode) {
    if (on) polyInit();
    return;
  }
  if (on) {
    if (yDown.has(n)) return;
    yDown.add(n);
    markPolyKey(n, true);
    polyNode.port.postMessage({ t: "on", n, v: vel });
  } else {
    if (!yDown.has(n)) return;
    yDown.delete(n);
    markPolyKey(n, false);
    polyNode.port.postMessage({ t: "off", n });
  }
}

export let lastNK;

/** Shows the Poli 8 octave and redraws the keyboard. */
export const renderPolyOctave = () => {
  $("#yOctV").textContent = (yOct > 0 ? "+" : "") + yOct;
  buildPolyKeyboard();
};

export let polyHoldOn = false;

/** Turns the Poli 8 HOLD on or off. */
export function setPolyHold(on) {
  polyHoldOn = on;
  $("#yHold").classList.toggle("on", on);
  if (polyNode) polyNode.port.postMessage({ t: "hold", v: on });
}

export let polyPitchWheel;

export let polyModWheel;

/** At start: builds the Poli 8 keyboard, octave, HOLD and STOP buttons and the wheels. */
export function init() {
  polyKeyboardEl = $("#ykbd");
  polyKeyboard = keyboard(polyKeyboardEl, {
    count: visibleKeyCount,
    lowest: polyLowestKeyNote,
    on: (n) => polyKey(n, true),
    off: (n) => polyKey(n, false),
    held: () => yDown,
  });
  buildPolyKeyboard();
  lastNK = visibleKeyCount();
  addEventListener("resize", () => {
    const n = visibleKeyCount();
    if (n !== lastNK) {
      lastNK = n;
      buildKbd();
      buildPolyKeyboard();
    }
  });
  $("#yOctDn").onclick = () => {
    if (yOct > -2) {
      yOct--;
      renderPolyOctave();
    }
  };
  $("#yOctUp").onclick = () => {
    if (yOct < 2) {
      yOct++;
      renderPolyOctave();
    }
  };
  $("#yHold").onclick = () => {
    initAudio();
    setPolyHold(!polyHoldOn);
  };
  $("#yStop").onclick = () => {
    if (polyNode) polyNode.port.postMessage({ t: "panic" });
    yDown.clear();
    document.querySelectorAll("#ykbd .down, #phoneDemo .pdPoly .down").forEach((k) => k.classList.remove("down"));
    setPolyHold(false);
  };
  polyPitchWheel = wheel($("#yPitchW"), true, (v) => {
    if (polyNode) polyNode.port.postMessage({ t: "bend", v });
  });
  polyModWheel = wheel($("#yModW"), false, (v) => {
    if (polyNode) polyNode.port.postMessage({ t: "pmw", v: Math.max(0, v) });
  });
  regWheel("pvoice:Ruota pitch:0", "Ruota pitch", $("#yPitchW"), polyPitchWheel);
  regWheel("pvoice:Ruota mod:0", "Ruota mod", $("#yModW"), polyModWheel);
}
