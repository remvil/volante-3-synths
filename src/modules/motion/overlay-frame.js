// ------------------------------------------------------------------------------------------------
// Where the camera picture is, how big and how see-through: the small bar on it (✕, handle to move
// it, opacity) and the corner to resize it. Saved in "v3motion".
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { t } from "../../i18n/index.js";

const KEY = "v3motion";
const OPACITY = 0.4, // until the player chooses another
  MIN_WIDTH = 200,
  SHAPE = 16 / 9;

/** Calls move(dx, dy) while the pointer drags `handle`, from start(), and end() when it lets go. */
function onDrag(handle, { start, move, end }) {
  handle.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    start();
    const onMove = (ev) => move(ev.clientX - e.clientX, ev.clientY - e.clientY);
    const onEnd = () => {
      handle.removeEventListener("pointermove", onMove);
      handle.removeEventListener("pointerup", onEnd);
      handle.removeEventListener("pointercancel", onEnd);
      end();
    };
    handle.addEventListener("pointermove", onMove);
    handle.addEventListener("pointerup", onEnd);
    handle.addEventListener("pointercancel", onEnd);
  });
}

function element(tag, className, title) {
  const el = document.createElement(tag);
  el.className = className;
  if (title) {
    el.title = title;
    el.setAttribute("aria-label", title);
  }
  return el;
}

/** Adds the bar and the corner to `box`, and puts it where it was left. Returns place(). */
export function addOverlayFrame(box, onClose) {
  // place is { x, y, w } in pixels, or null for the starting place over the keyboard (motion.css)
  let { opacity = OPACITY, place = null } = readJSON(KEY, {}) || {};
  const save = () => writeJSON(KEY, { opacity, place });

  function apply() {
    box.style.setProperty("--opacity", opacity);
    box.classList.toggle("placed", !!place);
    if (!place) {
      box.style.left = box.style.top = box.style.width = "";
      return;
    }
    // shown inside the window, without changing what is saved: the window may be small only for now
    const w = clamp(place.w, MIN_WIDTH, Math.max(MIN_WIDTH, Math.min(innerWidth, innerHeight * SHAPE)));
    box.style.width = w + "px";
    box.style.left = clamp(place.x, 0, innerWidth - w) + "px";
    box.style.top = clamp(place.y, 0, innerHeight - w / SHAPE) + "px";
  }

  let from;
  const start = () => {
    const r = box.getBoundingClientRect();
    from = { x: r.left, y: r.top, w: r.width };
  };

  const bar = element("div", "motion-bar");
  const close = element("button", "motion-close", t("motion.close"));
  close.type = "button";
  close.textContent = "✕";
  close.onclick = onClose;
  const grip = element("div", "motion-grip", t("motion.move"));
  grip.textContent = "✥";
  onDrag(grip, {
    start,
    move(dx, dy) {
      place = { ...from, x: from.x + dx, y: from.y + dy };
      apply();
    },
    end: save,
  });
  grip.addEventListener("dblclick", () => {
    place = null;
    apply();
    save();
  });
  const slider = element("input", "motion-opacity", t("motion.opacity"));
  Object.assign(slider, { type: "range", min: 0, max: 100, step: 1, value: Math.round(opacity * 100) });
  slider.addEventListener("input", () => {
    opacity = slider.value / 100;
    apply();
  });
  slider.addEventListener("change", () => {
    save();
    slider.blur(); // otherwise the arrow keys would keep moving it
  });
  bar.append(close, grip, slider);

  const corner = element("div", "motion-corner", t("motion.resize"));
  onDrag(corner, {
    start,
    move(dx, dy) {
      const w = from.w + Math.max(dx, dy * SHAPE);
      place = { ...from, w: clamp(w, MIN_WIDTH, innerWidth) };
      apply();
    },
    end: save,
  });

  box.append(bar, corner);
  addEventListener("resize", apply);
  apply();
}
