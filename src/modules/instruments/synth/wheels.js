// ------------------------------------------------------------------------------------------------
// Pitch and filter wheels of the Synth; regWheel registers a wheel for MIDI Learn (used by all
// instruments).
// ------------------------------------------------------------------------------------------------

import { audioCtx, filterWheelSource, pitchBendSource } from "../../audio/engine.js";
import { wheel } from "../../components/wheel.js";
import { synthParams } from "./state.js";
import { now } from "./voice.js";
import { $, knobRegistry } from "../../ui/dom.js";

/**
 * Registers wheel el in knobRegistry as id, so MIDI Learn and the LIVE page can use it; f(x) moves
 * it (-1…1).
 */
export function regWheel(id, label, el, f) {
  el.dataset.kid = id;
  knobRegistry[id] = {
    o: {
      label,
      min: -1,
      max: 1,
      def: 0,
      get: () => f.get(),
      set: (x) => f(x),
      fmt: (v) => Math.round(v * 100) + "%",
    },
    toN: (v) => (v + 1) / 2,
    fromN: (n) => n * 2 - 1,
    render() {},
    w: el,
  };
}

export let pitchWheel;

export let filterWheel;

/** At start: builds the Synth pitch and filter wheels. */
export function init() {
  pitchWheel = wheel($("#wPitch"), true, (v) => {
    if (audioCtx) pitchBendSource.offset.setTargetAtTime(v * synthParams.bendR * 100, now(), 0.008);
  });
  filterWheel = wheel($("#wFilt"), false, (v) => {
    if (audioCtx) filterWheelSource.offset.setTargetAtTime(v * 3600, now(), 0.01);
  });
  regWheel("perf:Ruota pitch:0", "Ruota pitch", $("#wPitch"), pitchWheel);
  regWheel("perf:Ruota filtro:0", "Ruota filtro", $("#wFilt"), filterWheel);
}
