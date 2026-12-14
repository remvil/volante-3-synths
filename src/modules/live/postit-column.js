// ------------------------------------------------------------------------------------------------
// The column of post-its on the LIVE page: square post-its with their colour dots, dragged onto the
// pieces they belong to.
// ------------------------------------------------------------------------------------------------

import { askLearnConfirm } from "../midi/learn.js";
import { t } from "../../i18n/index.js";
import { hit, pointerDrag } from "./pointer-drag.js";
import { noteButton, noteCard } from "./postit-card.js";
import {
  NOTE_COLORS,
  addNote,
  attachNote,
  currentSet,
  deleteNote,
  detachNote,
  updateNote,
} from "./setlist-model.js";
import { change, changeQuietly, setlists } from "./setlist-store.js";

let editing = null;

/** Draws the column into `column`; redraw() is called when only the view changes. */
export function drawColumn(column, redraw) {
  const set = currentSet(setlists),
    top = column.scrollTop;
  column.innerHTML = "<h4></h4>";
  column.firstChild.textContent = t("setlist.notesTitle");
  set.notes.forEach((note) => column.appendChild(card(set, note, redraw)));
  const add = document.createElement("button");
  add.className = "btn sladdnote";
  add.textContent = "+ " + t("setlist.newNote");
  add.disabled = set.lock;
  add.onclick = () => {
    const n = change(addNote);
    if (!n) return;
    editing = n.id;
    redraw();
    column.scrollTop = column.scrollHeight;
  };
  column.appendChild(add);
  column.scrollTop = top;
}

function card(set, note, redraw) {
  const el = noteCard(
    note,
    editing === note.id && !set.lock
      ? {
          save: (text) => changeQuietly((s) => updateNote(s, note.id, { text })),
          done: () =>
            setTimeout(() => {
              if (editing !== note.id) return;
              editing = null;
              redraw();
            }, 150),
        }
      : null,
  );
  // the pieces it is on, of any instrument
  const on = document.createElement("div");
  on.className = "pon";
  note.on.forEach((id) => {
    const piece = set.pieces.find((p) => p.id === id);
    if (!piece) return;
    const chip = document.createElement(set.lock ? "span" : "button");
    chip.textContent = "→ " + piece.name + (set.lock ? "" : " ✕");
    if (!set.lock) {
      chip.title = t("setlist.detach", piece.name);
      chip.onpointerdown = (e) => e.stopPropagation();
      chip.onclick = () => change((s) => detachNote(s, note.id, id));
    }
    on.appendChild(chip);
  });
  el.appendChild(on);
  if (set.lock) return el;
  const edit = () => {
    editing = note.id;
    redraw();
  };
  noteButton(el, "✎", t("setlist.edit"), edit);
  // a written post-it asks before going: it cannot be brought back
  const remove = () => change((s) => deleteNote(s, note.id));
  noteButton(el, "✕", t("setlist.delete"), () =>
    note.text.trim() ? askLearnConfirm(t("setlist.deleteNoteAsk"), remove, () => {}) : remove(),
  );
  const dots = document.createElement("div");
  dots.className = "pdots";
  NOTE_COLORS.forEach((color) => {
    const dot = document.createElement("button");
    dot.className = color + (note.color === color ? " sel" : "");
    dot.title = t("setlist.color." + color);
    dot.setAttribute("aria-label", dot.title);
    dot.setAttribute("aria-pressed", note.color === color);
    dot.onpointerdown = (e) => e.stopPropagation();
    dot.onclick = () => change((s) => updateNote(s, note.id, { color }));
    dots.appendChild(dot);
  });
  el.appendChild(dots);
  el.ondblclick = edit;
  el.onpointerdown = (e) => {
    if (editing === note.id) return;
    pointerDrag(e, el, {
      move: (under) => hit(under, "[data-piece]")?.classList.add("slover"),
      drop: (under) => {
        const piece = hit(under, "[data-piece]");
        if (piece) change((s) => attachNote(s, note.id, +piece.dataset.piece));
      },
    });
  };
  return el;
}
