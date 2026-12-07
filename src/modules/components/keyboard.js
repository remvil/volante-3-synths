// ------------------------------------------------------------------------------------------------
// Keyboard: the piano keyboard drawn on screen (Synth, Poli 8 and Bass each have one).
// White and black keys, the C labels, pressed keys, and playing with fingers or mouse (several
// pointers at once, and sliding from key to key).
//
//   const kb = keyboard(el, { count, lowest, on, off, held })
//     el: the container; count(): how many keys to draw; lowest(): MIDI note of the first key;
//     on(n) / off(n): called when a key is pressed / released; held(): notes to show as pressed
//     after a redraw.
//   kb.build() draws the keys again (after a resize or an octave change); kb.mark(n, on) shows
//   or hides the pressed look of the note n.
//
// Uses from the code not yet in modules (at call time only): initAudio.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";

const BLACK = [1, 3, 6, 8, 10];

/** Draws a keyboard in `el` and makes it playable. */
export function keyboard(el, { count, lowest, on, off, held }) {
  let keys = {};
  const pointers = new Map();

  function build() {
    el.innerHTML = "";
    keys = {};
    const n = count(),
      whites = [];
    for (let i = 0; i < n; i++) if (!BLACK.includes(i % 12)) whites.push(i);
    const w = 100 / whites.length;
    whites.forEach((i) => {
      const d = document.createElement("div");
      d.className = "w";
      d.dataset.i = i;
      if (i % 12 === 0) d.textContent = "C" + (Math.floor((lowest() + i) / 12) - 1);
      el.appendChild(d);
      keys[i] = d;
    });
    for (let i = 0; i < n; i++)
      if (BLACK.includes(i % 12)) {
        const d = document.createElement("div");
        d.className = "b";
        d.dataset.i = i;
        d.style.left = (whites.indexOf(i - 1) + 1) * w - w * 0.31 + "%";
        d.style.width = w * 0.62 + "%";
        el.appendChild(d);
        keys[i] = d;
      }
    if (held) held().forEach((note) => mark(note, true));
  }

  function mark(note, isOn) {
    const k = keys[note - lowest()];
    if (k) k.classList.toggle("down", isOn);
  }

  function track(e) {
    const t = document.elementFromPoint(e.clientX, e.clientY),
      k = t && t.closest && t.closest(".w,.b"),
      n = k && el.contains(k) ? lowest() + +k.dataset.i : null,
      prev = pointers.get(e.pointerId);
    if (prev === n) return;
    if (prev != null) off(prev);
    if (n != null) on(n);
    pointers.set(e.pointerId, n);
  }
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
    pointers.set(e.pointerId, null);
    track(e);
  });
  el.addEventListener("pointermove", (e) => {
    if (pointers.has(e.pointerId)) track(e);
  });
  const up = (e) => {
    const p = pointers.get(e.pointerId);
    if (p != null) off(p);
    pointers.delete(e.pointerId);
  };
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", up);

  return { build, mark };
}
