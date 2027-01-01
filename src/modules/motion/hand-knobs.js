// ------------------------------------------------------------------------------------------------
// A pinched hand moves a knob of the instrument on screen: thumb and index the cutoff, thumb and
// middle finger the echo. The knob starts from where it is, so it never jumps.
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import { applyCcToKnob } from "../midi/learn-arm.js";
import { learnMode } from "../midi/map.js";
import { controlLabel } from "../ui/control-catalog.js";
import { knobRegistry } from "../ui/dom.js";
import { currentScreen } from "../ui/screens.js";

/** Knob moved by each pinch, by screen: MINI, SAMP, POLI, BASS. */
const TARGETS = {
  index: ["filt:Taglio:0", "fxF:Taglio:0", "pvcf:Taglio:0", "bknobs:Taglio:0"],
  middle: ["echo:R-ECHO:0", "fxE:Mix:0", "pvoice:Eco R-ECHO:0", "fxStrip:ECO 1 · R-ECHO:0"],
};

/** Part of the picture height that takes a knob from one end to the other. */
const TRAVEL = 0.45;

const GLIDE_MS = 35; // the camera gives ~25 positions a second: the knob glides between them

const position = (id) => {
  const k = knobRegistry[id];
  return clamp(k.toN(k.o.get()), 0, 1);
};

export function createHandKnobs() {
  const held = new Map(); // hand id -> { knob, screen, pinch, fromY, from, value, target }
  let last = 0,
    frame = 0;

  function grab(hand) {
    const knob = TARGETS[hand.pinch][currentScreen];
    if (!knobRegistry[knob] || [...held.values()].some((h) => h.knob === knob)) return;
    const from = position(knob);
    const { pinch, y: fromY } = hand;
    held.set(hand.id, { knob, screen: currentScreen, pinch, fromY, from, value: from, target: from });
  }

  function glide(now) {
    const k = 1 - Math.exp(-Math.min(100, now - last) / GLIDE_MS);
    last = now;
    let moving = false;
    for (const h of held.values()) {
      if (h.value === h.target) continue;
      h.value += (h.target - h.value) * k;
      if (Math.abs(h.target - h.value) < 0.001) h.value = h.target;
      applyCcToKnob(h.knob, h.value * 127);
      moving = true;
    }
    frame = moving ? requestAnimationFrame(glide) : 0;
  }

  return {
    /** Takes the hands of a frame (see gestures.js). */
    update(hands) {
      for (const [id, h] of held) {
        const hand = hands.find((x) => x.id === id);
        if (!hand || hand.pinch !== h.pinch || h.screen !== currentScreen || learnMode) held.delete(id);
      }
      if (learnMode) return;
      for (const hand of hands) {
        const h = held.get(hand.id);
        if (h) h.target = clamp(h.from + (h.fromY - hand.y) / TRAVEL, 0, 1);
        // only a pinch that has just started: after a change of screen the hand must open first
        else if (hand.pinch && hand.pinch !== hand.lastPinch) grab(hand);
        hand.lastPinch = hand.pinch;
      }
      if (!frame && held.size) {
        last = performance.now();
        frame = requestAnimationFrame(glide);
      }
    },
    release() {
      held.clear();
    },
    /** What the hands are moving: "Taglio 1.2k", or "" for nothing. */
    describe: () =>
      [...held.values()]
        .map(({ knob }) => {
          const { o } = knobRegistry[knob];
          return controlLabel(knob) + " " + o.fmt(o.get());
        })
        .join("  ·  "),
  };
}
