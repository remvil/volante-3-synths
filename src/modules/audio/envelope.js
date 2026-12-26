// ------------------------------------------------------------------------------------------------
// Envelope on an AudioParam that knows its own value at any time, so a note can restart from the
// current level. In Chromium cancelAndHoldAtTime does nothing when the last event is a
// setTargetAtTime (release, decay): a ramp that follows would jump, and you hear a click.
// ------------------------------------------------------------------------------------------------

import { holdParamAt } from "./engine.js";

function segmentValue(s, t) {
  if (s.type === "ramp") return s.from + (s.to - s.from) * Math.min(1, (t - s.t) / s.length);
  if (s.type === "target") return s.to + (s.from - s.to) * Math.exp(-(t - s.t) / s.length);
  return s.from;
}

/** Envelope of param p; initial is the value the parameter has now. */
export function createEnvelope(p, initial) {
  let segments = [{ t: 0, type: "set", from: initial }];
  const valueAt = (t) => {
    let i = segments.length - 1;
    while (i > 0 && segments[i].t > t) i--;
    return segmentValue(segments[i], t);
  };
  // a new segment replaces the ones planned from its start on; the older finished ones are dropped
  const add = (t, type, to, length) => {
    const from = type === "set" ? to : valueAt(t);
    segments = segments.filter((s) => s.t < t).slice(-8);
    segments.push({ t, type, from, to, length });
  };
  return {
    /** Stops at time t on the value the envelope has then. */
    hold(t) {
      const v = valueAt(t);
      holdParamAt(p, t);
      p.setValueAtTime(v, t);
      add(t, "set", v);
    },
    /** Linear ramp from time t to value `to` in `length` seconds. */
    ramp(t, to, length) {
      p.linearRampToValueAtTime(to, t + length);
      add(t, "ramp", to, length);
    },
    /** Exponential approach to `to` from time t, with time constant `tau`. */
    approach(t, to, tau) {
      p.setTargetAtTime(to, t, tau);
      add(t, "target", to, tau);
    },
  };
}
