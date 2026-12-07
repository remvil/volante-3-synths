// ------------------------------------------------------------------------------------------------
// Fader: the horizontal MASTER fader (the `.mfad` element, one in the header of every screen).
// Drag to set the value, double tap goes back to the default, arrow keys move it by a step.
//
//   const f = fader(el, { max, def, step, get, set, learn })
//     el: the `.mfad` element (with .mtrack, .mfill, .mthumb, .mval inside); the value goes from 0 to max.
//     get(): current value; set(v): called with the new value (the caller clamps, rounds and redraws);
//     learn(): called instead of moving the fader while MIDI Learn is on, returns true if it took the touch.
//   fader.render(el, value, max) draws the fader for a value (used for all the faders at once).
//
// Uses from the code not yet in modules (at call time only): initAudio, learnMode.
// ------------------------------------------------------------------------------------------------

/** Draws one fader for `value` (0..max). */
import { initAudio } from "../audio/engine.js";
import { learnMode } from "../midi/map.js";

export function renderFader(el, value, max) {
  const p = (value / max) * 100;
  el.querySelector(".mfill").style.width = p + "%";
  el.querySelector(".mthumb").style.left = p + "%";
  el.querySelector(".mval").textContent = Math.round(value * 100);
  el.setAttribute("aria-valuenow", Math.round(value * 100));
}

/** Makes `el` a fader. */
export function fader(el, { max, def, step = 0.05, get, set, learn }) {
  const track = el.querySelector(".mtrack");
  const at = (e) => {
    const r = track.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * max);
  };
  let lastTap = 0;
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (learnMode) {
      if (learn) learn();
      return;
    }
    el.setPointerCapture(e.pointerId);
    el.classList.add("act");
    const t = performance.now();
    if (t - lastTap < 300) {
      set(def);
      lastTap = 0;
      return;
    }
    lastTap = t;
    at(e);
  });
  el.addEventListener("pointermove", (e) => {
    if (el.hasPointerCapture(e.pointerId)) {
      e.stopPropagation();
      at(e);
    }
  });
  const end = () => el.classList.remove("act");
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
  el.addEventListener("keydown", (e) => {
    const dir =
      e.key === "ArrowRight" || e.key === "ArrowUp"
        ? 1
        : e.key === "ArrowLeft" || e.key === "ArrowDown"
          ? -1
          : 0;
    if (!dir) return;
    set(get() + dir * step);
    e.preventDefault();
    e.stopPropagation();
  });
}
