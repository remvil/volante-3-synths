// ------------------------------------------------------------------------------------------------
// The post-its of a piece shown for a moment while the pointer is on its post-it icon: inside the
// piece, above the icon, in three lines at most so that the other pieces stay visible.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { noteCard } from "./postit-card.js";

let peek = null;

const MAX_LINES = 3;

/** The lines given to each of `count` post-its, MAX_LINES in all: [3], [2, 1], [1, 1, 1]. */
export function peekLines(count) {
  const shown = Math.min(count, MAX_LINES),
    out = Array(shown).fill(Math.floor(MAX_LINES / shown));
  if (shown) out[0] += MAX_LINES - out.reduce((a, b) => a + b, 0);
  return out;
}

/** Hides the post-its shown by notePeek, if any. */
export function hideNotePeek() {
  peek?.remove();
  peek = null;
}

function show(icon, piece, notes) {
  hideNotePeek();
  peek = document.createElement("div");
  peek.className = "slpeek";
  peekLines(notes.length).forEach((lines, k) => {
    const n = notes[k],
      card = noteCard(n);
    card.firstChild.textContent = n.text.trim() || t("setlist.noteEmpty");
    card.firstChild.style.webkitLineClamp = lines;
    peek.appendChild(card);
  });
  if (notes.length > MAX_LINES) peek.lastChild.dataset.more = "+" + (notes.length - MAX_LINES);
  // as wide as the piece, centred on it, just above the icon
  const p = piece.getBoundingClientRect(),
    r = icon.getBoundingClientRect(),
    w = p.width - 16;
  peek.style.width = w + "px";
  peek.style.left = p.left + (p.width - w) / 2 + "px";
  document.body.appendChild(peek);
  peek.style.top = Math.max(4, r.top - 4 - peek.offsetHeight) + "px";
}

/** Shows notes() over `piece`, above `icon`, while the mouse is on the icon; a press hides them. */
export function notePeek(icon, piece, notes) {
  icon.onpointerenter = (e) => e.pointerType === "mouse" && show(icon, piece, notes());
  icon.onpointerleave = hideNotePeek;
}

/** At start: a press anywhere hides the post-its being shown. */
export function init() {
  document.addEventListener("pointerdown", hideNotePeek, true);
}
