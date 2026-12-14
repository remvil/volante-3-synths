// ------------------------------------------------------------------------------------------------
// Switching between instruments (setScreen: 0 Synth, 1 Pad, 2 Poli 8, 3 Bass), swipe, navigation
// buttons and screen keys.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { clamp } from "../core/util.js";
import { bassInit, renderBassLcd } from "../instruments/bass/engine.js";
import { padRelease, triggerPad } from "../instruments/drumpad/audio.js";
import { renderPad } from "../instruments/drumpad/edit.js";
import { padEl } from "../instruments/drumpad/pads.js";
import { setSelectedPad } from "../instruments/drumpad/programs.js";
import { polyInit, renderPolyLcd } from "../instruments/poly8/engine.js";
import { refreshSlDisplay, slDisplayOn, slMk3Active, slMk3NoteLight } from "../midi/sl-mk3.js";
import { $ } from "./dom.js";
import { t } from "../../i18n/index.js";

/** The instrument on screen: 0 Synth, 1 Pad, 2 Poli 8, 3 Bass. */
export let currentScreen = 0;

/**
 * Sets currentScreen without switching the screen: the MIDI code uses it for a moment to handle a
 * message as if another instrument were visible. To switch screen use setScreen.
 */
export function setCurrentScreen(s) {
  return (currentScreen = s);
}

const beforeChange = [],
  afterChange = [];

/** Calls fn(s) every time setScreen(s) is about to switch screen, before anything changes. */
export function beforeScreenChange(fn) {
  beforeChange.push(fn);
}

/**
 * Calls fn(s, from) every time setScreen(s) has switched screen; from is the screen that was
 * visible before. The functions run in the order they were added.
 */
export function afterScreenChange(fn) {
  afterChange.push(fn);
}

export let polyEl, SCREEN_OVERLAYS;

/** Places the instrument screens side by side, moved by dx pixels; anim slides them. */
export function placeScreenOverlay(dx, anim) {
  const W = innerWidth;
  SCREEN_OVERLAYS.forEach(([el, i]) => {
    const x = (i - currentScreen) * W + dx;
    el.style.transition = anim ? "transform .28s cubic-bezier(.2,.8,.2,1)" : "none";
    el.style.transform = "translateX(" + x + "px)";
    if (Math.abs(x) < W) el.style.visibility = "visible";
  });
}

/**
 * Shows instrument s (0 Synth, 1 Pad, 2 Poli 8, 3 Bass): slides the screens, starts the engine of
 * the instrument, updates the SL MkIII display, then runs the afterScreenChange functions.
 */
export function setScreen(s) {
  const from = currentScreen;
  beforeChange.forEach((fn) => fn(s));
  currentScreen = clamp(s, 0, 3);
  placeScreenOverlay(0, true);
  document.documentElement.style.overflow = currentScreen ? "hidden" : "";
  clearTimeout(setScreen.t);
  setScreen.t = setTimeout(
    () =>
      SCREEN_OVERLAYS.forEach(([el, i]) => {
        if (i !== currentScreen) el.style.visibility = "hidden";
      }),
    330,
  );
  if (currentScreen) initAudio();
  if (currentScreen === 1) renderPad();
  if (currentScreen === 2) {
    polyInit();
    renderPolyLcd();
  }
  if (currentScreen === 3) {
    bassInit();
    renderBassLcd();
  }
  try {
    refreshSlDisplay();
    if (slMk3Active && slDisplayOn)
      slMk3NoteLight("VOLANTE", ["MINI", "SAMP", "POLI", "BASS"][currentScreen]);
  } catch (_) {}
  afterChange.forEach((fn) => fn(s, from));
}

export let swipeEat = false;

/** Lets el switch instrument with a horizontal swipe. */
export function swipeZone(el) {
  let sx = 0,
    sy = 0,
    id = null,
    drag = false;
  el.addEventListener("pointerdown", (e) => {
    id = e.pointerId;
    sx = e.clientX;
    sy = e.clientY;
    drag = false;
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - sx,
      dy = e.clientY - sy;
    if (!drag && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      drag = true;
      try {
        el.setPointerCapture(id);
      } catch (_) {}
    }
    if (drag) {
      const W = innerWidth;
      placeScreenOverlay(clamp(dx, currentScreen === 3 ? 0 : -W, currentScreen === 0 ? 0 : W), false);
    }
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!drag) return;
    drag = false;
    const dx = e.clientX - sx;
    setScreen(
      dx < -60 && currentScreen < 3
        ? currentScreen + 1
        : dx > 60 && currentScreen > 0
          ? currentScreen - 1
          : currentScreen,
    );
    swipeEat = true;
    setTimeout(() => (swipeEat = false), 60);
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener(
    "click",
    (e) => {
      if (swipeEat) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}

/** At start: wires the swipe zones, the buttons that switch instrument and the screen keys. */
export function init() {
  polyEl = $("#polyScreen");
  SCREEN_OVERLAYS = [
    [padEl, 1],
    [polyEl, 2],
    [$("#bassScreen"), 3],
  ];
  [$("header"), $("#tabs"), $("#ptop"), $("#ytop"), $("#btop")].forEach(swipeZone);
  $("#hToBass").onclick = () => setScreen(3);
  $("#padToBass").onclick = () => setScreen(3);
  $("#yToBass").onclick = () => setScreen(3);
  $("#bToSynth").onclick = () => setScreen(0);
  $("#bToPad").onclick = () => setScreen(1);
  $("#bToPoly").onclick = () => setScreen(2);
  $("#hToPad").onclick = () => setScreen(1);
  $("#hToPoly").onclick = () => setScreen(2);
  $("#toSynth").onclick = () => setScreen(0);
  $("#padToPoly").onclick = () => setScreen(2);
  $("#yToSynth").onclick = () => setScreen(0);
  $("#yToPad").onclick = () => setScreen(1);
  addEventListener("resize", () => placeScreenOverlay(0, false));
  // tastiera del computer: 1–8 sui pad
  document.addEventListener("keydown", (e) => {
    if (!currentScreen || e.repeat || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const n = +e.key;
    if (n >= 1 && n <= 8) {
      setSelectedPad(n - 1);
      triggerPad(n - 1);
      renderPad();
    }
  });
  document.addEventListener("keyup", (e) => {
    if (!currentScreen) return;
    const n = +e.key;
    if (n >= 1 && n <= 8) padRelease(n - 1);
  });
  renderPad();
}
