// ------------------------------------------------------------------------------------------------
// One post-it: its text, written in place, and the icons of the post-its.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";

/** The icon of the header button: the post-it is shown (full) or hidden (crossed out). */
export const noteIcon = (shown) =>
  shown
    ? '<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h18v12l-6 6H3z" fill="#f3e27a" stroke="#2a211c" stroke-width="1.5"/><path d="M15 21v-6h6" fill="#d8c558" stroke="#2a211c" stroke-width="1.5"/><path d="M7 8h10M7 12h7" stroke="#2a211c" stroke-width="1.5"/></svg>'
    : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 3h18v12l-6 6H3z"/><path d="M15 21v-6h6"/><path d="M2 22L22 2" stroke="#e08a3c" stroke-width="2.2"/></svg>';

/**
 * A post-it element for `note`. With `edit` = { save(text), done() } the text is a box being
 * written; done() runs when it loses the focus. Keys typed there do not reach the instruments.
 */
export function noteCard(note, edit) {
  const card = document.createElement("div");
  card.className = "pnote " + note.color;
  card.dataset.note = note.id;
  if (!edit) {
    const text = document.createElement("div");
    text.className = "ptext";
    text.textContent = note.text;
    card.appendChild(text);
    return card;
  }
  const box = document.createElement("textarea");
  box.value = note.text;
  box.maxLength = 400;
  box.setAttribute("aria-label", t("setlist.noteText"));
  box.oninput = () => edit.save(box.value);
  box.onpointerdown = (e) => e.stopPropagation();
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Escape") box.blur();
  };
  box.onkeyup = (e) => e.stopPropagation();
  // a press anywhere else ends the writing, also on knobs and keys that do not take the focus:
  // otherwise the computer keyboard would go on writing here instead of playing
  const outside = (e) => {
    // a redraw can remove the box without firing blur (Chrome): clean up here too
    if (!box.isConnected) return document.removeEventListener("pointerdown", outside, true);
    if (!card.contains(e.target)) box.blur();
  };
  box.onfocus = () => document.addEventListener("pointerdown", outside, true);
  box.onblur = () => {
    document.removeEventListener("pointerdown", outside, true);
    edit.done();
  };
  card.appendChild(box);
  setTimeout(() => {
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, 0);
  return card;
}

/** A small button on a post-it (edit, delete) that does not start a drag. */
export function noteButton(parent, sign, label, fn) {
  let bar = parent.querySelector(".pacts2");
  if (!bar) {
    bar = document.createElement("span");
    bar.className = "pacts2";
    parent.appendChild(bar);
  }
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = sign;
  b.title = label;
  b.setAttribute("aria-label", label);
  b.onpointerdown = (e) => e.stopPropagation();
  b.onclick = (e) => {
    e.stopPropagation();
    fn();
  };
  bar.appendChild(b);
}
