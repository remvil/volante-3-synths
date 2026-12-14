// ------------------------------------------------------------------------------------------------
// The post-its of a piece shown for a moment while the pointer is on its post-it icon.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { noteCard } from "./postit-card.js";

let peek = null;

/** Hides the post-its shown by notePeek, if any. */
export function hideNotePeek() {
  peek?.remove();
  peek = null;
}

function show(icon, notes) {
  hideNotePeek();
  peek = document.createElement("div");
  peek.className = "slpeek";
  notes.forEach((n) => {
    const card = noteCard(n);
    if (!n.text.trim()) card.firstChild.textContent = t("setlist.noteEmpty");
    peek.appendChild(card);
  });
  document.body.appendChild(peek);
  // beside the icon, inside the window: on the right if it fits, otherwise on the left
  const r = icon.getBoundingClientRect(),
    w = peek.offsetWidth,
    h = peek.offsetHeight;
  const x = r.right + 8 + w <= innerWidth ? r.right + 8 : Math.max(8, r.left - 8 - w);
  peek.style.left = x + "px";
  peek.style.top = Math.max(8, Math.min(r.top - 8, innerHeight - h - 8)) + "px";
}

/** Shows notes() beside `icon` while the mouse is on it; a press anywhere hides them. */
export function notePeek(icon, notes) {
  icon.onpointerenter = (e) => e.pointerType === "mouse" && show(icon, notes());
  icon.onpointerleave = hideNotePeek;
}

/** At start: a press anywhere hides the post-its being shown. */
export function init() {
  document.addEventListener("pointerdown", hideNotePeek, true);
}
