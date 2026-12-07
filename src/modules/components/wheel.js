// ------------------------------------------------------------------------------------------------
// Wheel: the PITCH and MOD wheels drawn on screen. Drag up or down; double tap goes back to zero.
//
//   const w = wheel(el, spring, onv)
//     el: the element with .mark and .roll inside; spring: true for the pitch wheel (returns to 0
//     when released); onv(v): called with the new value, from -1 to 1.
//   w(x) sets the value from outside (MIDI), w.get() reads it.
//
// Uses from the code not yet in modules (at call time only): initAudio.
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import { initAudio } from "../audio/engine.js";

/** Makes `el` a wheel and returns its setter. */
export function wheel(el, spring, onv) {
  let v = 0,
    sy,
    sv,
    raf,
    lastTap = 0;
  const mark = el.querySelector(".mark"),
    roll = el.querySelector(".roll");
  const r = () => {
    mark.style.top = "calc(" + (50 - v * 38) + "% - 6px)";
    roll.style.backgroundPosition = "0 " + -v * 30 + "px";
  };
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    cancelAnimationFrame(raf);
    el.setPointerCapture(e.pointerId);
    sy = e.clientY;
    sv = v;
    const t = performance.now();
    if (t - lastTap < 300) {
      v = 0;
      r();
      onv(0);
    }
    lastTap = t;
  });
  el.addEventListener("pointermove", (e) => {
    if (!el.hasPointerCapture(e.pointerId)) return;
    v = clamp(sv + (sy - e.clientY) / (el.clientHeight * 0.42), -1, 1);
    if (Math.abs(v) < 0.04) v = 0;
    r();
    onv(v);
  });
  const up = () => {
    if (!spring) return;
    const st = () => {
      v *= 0.7;
      if (Math.abs(v) < 0.01) v = 0;
      r();
      onv(v);
      if (v) raf = requestAnimationFrame(st);
    };
    st();
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);
  r();
  const f = (x) => {
    v = clamp(x, -1, 1);
    r();
    onv(v);
  };
  f.get = () => v;
  return f;
}
