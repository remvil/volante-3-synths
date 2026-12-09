// ------------------------------------------------------------------------------------------------
// Windows of the MIDI log and of the wave: they are dragged by the title bar and keep their
// position ("v3winpos").
// ------------------------------------------------------------------------------------------------

import { readJSON, writeJSON } from "../core/storage.js";

export let vZ;

/**
 * At start: makes the windows of the MIDI log and of the wave draggable by the title bar, and
 * remembers where they are ("v3winpos").
 */
export function init() {
  const KEY = "v3winpos";
  let POS = {};
  try {
    POS = readJSON(KEY, {}) || {};
  } catch (_) {}
  const save = () => {
    try {
      writeJSON(KEY, POS);
    } catch (_) {}
  };
  const lim = (v, max) => Math.min(Math.max(0, v), Math.max(0, max));
  function put(el, x, y) {
    el.style.right = "auto";
    el.style.bottom = "auto";
    el.style.left = lim(x, innerWidth - 80) + "px";
    el.style.top = lim(y, innerHeight - 44) + "px";
  }
  function attach(el, h, id) {
    if (el.dataset.drag) return;
    el.dataset.drag = "1";
    h.style.cursor = "move";
    h.style.touchAction = "none";
    h.style.userSelect = "none";
    h.title = "Trascina per spostare · doppio clic per rimetterla al suo posto";
    if (POS[id]) put(el, POS[id].x, POS[id].y);
    el.addEventListener("pointerdown", () => {
      vZ = (vZ || 9100) + 1;
      el.style.zIndex = vZ;
    });
    h.addEventListener("pointerdown", (e) => {
      // in a window of its own (ui/detach.js) the panel fills the window: nothing to drag
      if (e.target.closest("button") || el.classList.contains("vdetached")) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(),
        sx = e.clientX,
        sy = e.clientY,
        ox = r.left,
        oy = r.top;
      put(el, ox, oy);
      h.setPointerCapture(e.pointerId);
      const mv = (ev) => put(el, ox + ev.clientX - sx, oy + ev.clientY - sy);
      const up = () => {
        h.removeEventListener("pointermove", mv);
        h.removeEventListener("pointerup", up);
        h.removeEventListener("pointercancel", up);
        POS[id] = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
        save();
      };
      h.addEventListener("pointermove", mv);
      h.addEventListener("pointerup", up);
      h.addEventListener("pointercancel", up);
    });
    h.addEventListener("dblclick", (e) => {
      if (e.target.closest("button") || el.classList.contains("vdetached")) return;
      delete POS[id];
      save();
      el.style.left = el.style.top = el.style.right = el.style.bottom = "";
    });
  }
  const find = () =>
    [
      ["midiLog", ".lg-h"],
      ["waveBox", ".wh"],
    ].forEach(([id, hs]) => {
      const el = document.getElementById(id),
        h = el && el.querySelector(hs);
      if (h) attach(el, h, id);
    });
  new MutationObserver(find).observe(document.body, { childList: true });
  find();
  addEventListener("resize", () =>
    ["midiLog", "waveBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && POS[id] && el.style.left) put(el, parseFloat(el.style.left), parseFloat(el.style.top));
    }),
  );
}
