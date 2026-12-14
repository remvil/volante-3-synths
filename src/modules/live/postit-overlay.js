// ------------------------------------------------------------------------------------------------
// The post-its on the instrument screens: the header button and the notes of the loaded program,
// which stay where they are put.
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import { afterBassPreset } from "../instruments/bass/engine.js";
import { afterSaveDrumPrograms } from "../instruments/drumpad/programs.js";
import { afterRenderPolyPrograms } from "../instruments/poly8/programs.js";
import { afterRenderMonoBanks } from "../instruments/synth/banks.js";
import { afterScreenChange, currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { noteButton, noteCard, noteIcon } from "./postit-card.js";
import { currentProgram, followPrograms, locate } from "./programs.js";
import { currentSet, moveNote, updateNote } from "./setlist-model.js";
import { afterSetlistChange, change, changeQuietly, setlists } from "./setlist-store.js";

const buttons = [];
let layer,
  drawn = "",
  editing = null,
  editingOn = "",
  queued = 0,
  following = 0;

/** The post-its of the program loaded on the current screen (from the current setlist). */
function notesOnScreen() {
  const set = currentSet(setlists),
    program = currentProgram(currentScreen);
  const ids = set.pieces
    .filter(
      (p) =>
        p.ref &&
        p.ref.inst === currentScreen &&
        set.notes.some((n) => n.on.includes(p.id)) &&
        locate(p.ref) === program,
    )
    .map((p) => p.id);
  return {
    set,
    key: currentScreen + ":" + program,
    notes: set.notes.filter((n) => n.on.some((id) => ids.includes(id))),
  };
}

function redraw() {
  drawn = "";
  update();
}

/** Draws again only when what must be shown has changed. */
function update() {
  // nothing before POWER ON
  if (!layer || document.getElementById("start")) return;
  const live = document.body.classList.contains("liveOn");
  const { set, key, notes } = notesOnScreen(),
    shown = notes.length > 0 && !setlists.hidden[key];
  const signature = JSON.stringify([
    live,
    key,
    shown,
    set.lock,
    editing,
    notes.map((n) => [n.id, n.text, n.color]),
  ]);
  // while a post-it is being written it is not rebuilt under the cursor, unless the screen or the
  // program changes under it (from the MIDI keyboard)
  const box = layer.querySelector("textarea");
  if (editing !== null && box && box === document.activeElement) {
    if (key === editingOn && !live) return;
    box.blur();
  }
  if (signature === drawn) return;
  drawn = signature;
  buttons.forEach((b) => {
    b.classList.toggle("off", !notes.length);
    b.classList.toggle("on", shown);
    b.setAttribute("aria-pressed", shown);
    b.title = !notes.length ? t("setlist.noNotes") : shown ? t("setlist.hideNotes") : t("setlist.showNotes");
    b.setAttribute("aria-label", b.title);
    b.innerHTML = noteIcon(shown) + (notes.length ? "<b>" + notes.length + "</b>" : "");
  });
  layer.innerHTML = "";
  if (live || !shown) return;
  notes.forEach((note, k) => layer.appendChild(sticky(set, note, k)));
}

/** Something shown may have changed: looks once, after the change is complete. */
function refresh() {
  if (!queued)
    queued = setTimeout(() => {
      queued = 0;
      update();
    });
  // the pieces follow the programs saved or moved: once, when the changes are over
  clearTimeout(following);
  following = setTimeout(follow, 1000);
}

function follow() {
  if (document.getElementById("start")) return;
  if (setlists.sets.map((s) => followPrograms(s.pieces)).some(Boolean)) changeQuietly(() => {});
}

function toggle() {
  const { key, notes } = notesOnScreen();
  if (!notes.length) return toast(t("setlist.noNotes"), 2200);
  editing = null;
  change((s) => {
    if (s.hidden[key]) delete s.hidden[key];
    else s.hidden[key] = true;
  });
}

function sticky(set, note, k) {
  const el = noteCard(
    note,
    editing === note.id && !set.lock
      ? {
          save: (text) => changeQuietly((s) => updateNote(s, note.id, { text })),
          done: () => {
            editing = null;
            setTimeout(redraw, 0);
          },
        }
      : null,
  );
  el.classList.add("sticky");
  // place as a fraction of the window, size in pixels
  const fresh = { x: 0.74 - (k % 4) * 0.15, y: 0.34 + Math.floor(k / 4) * 0.22 + (k % 4) * 0.03 };
  const pos = Object.assign({ ...fresh, w: 180, h: 180 }, note.pos);
  const place = () => {
    el.style.width = pos.w + "px";
    el.style.height = pos.h + "px";
    el.style.left = clamp(pos.x * innerWidth, 0, Math.max(0, innerWidth - pos.w)) + "px";
    el.style.top = clamp(pos.y * innerHeight, 0, Math.max(0, innerHeight - pos.h)) + "px";
  };
  place();
  // locked or not, a post-it can be moved out of the way; nothing else changes while locked
  const track = (e, apply) => {
    if (e.button) return;
    e.preventDefault();
    e.stopPropagation();
    const x0 = e.clientX,
      y0 = e.clientY,
      from = { ...pos, left: el.offsetLeft, top: el.offsetTop };
    const move = (ev) => {
      apply(from, ev.clientX - x0, ev.clientY - y0);
      place();
    };
    const end = () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", end);
      removeEventListener("pointercancel", end);
      changeQuietly((s) => moveNote(s, note.id, pos));
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", end);
    addEventListener("pointercancel", end);
  };
  const edit = () => {
    editing = note.id;
    editingOn = currentScreen + ":" + currentProgram(currentScreen);
    redraw();
  };
  el.onpointerdown = (e) => {
    if (editing !== note.id)
      track(e, (from, dx, dy) => {
        pos.x = clamp(from.left + dx, 0, innerWidth - pos.w) / innerWidth;
        pos.y = clamp(from.top + dy, 0, innerHeight - pos.h) / innerHeight;
      });
  };
  if (set.lock) return el;
  if (editing !== note.id) noteButton(el, "✎", t("setlist.edit"), edit);
  el.ondblclick = edit;
  const grip = document.createElement("span");
  grip.className = "pgrip";
  grip.title = t("setlist.resize");
  grip.onpointerdown = (e) =>
    track(e, (from, dx, dy) => {
      pos.w = clamp(from.w + dx, 100, 600);
      pos.h = clamp(from.h + dy, 70, 600);
    });
  el.appendChild(grip);
  return el;
}

/** At start: adds the post-it button after LIVE in every instrument and the layer of the notes. */
export function init() {
  layer = document.createElement("div");
  layer.className = "pnlayer";
  document.body.appendChild(layer);
  ["#hToPad", "#toSynth", "#yToSynth", "#bToSynth"].forEach((sel) => {
    const live = document.querySelector(sel)?.parentNode.nextElementSibling;
    if (!live) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn pnbtn" + (live.classList.contains("pv-play") ? " pv-play" : "");
    b.onclick = (e) => {
      e.stopPropagation();
      toggle();
    };
    live.insertAdjacentElement("afterend", b);
    buttons.push(b);
  });
  afterSetlistChange(redraw);
  addEventListener("resize", redraw);
  [
    afterScreenChange,
    afterRenderMonoBanks,
    afterRenderPolyPrograms,
    afterSaveDrumPrograms,
    afterBassPreset,
  ].forEach((after) => after(refresh));
  // LIVE opened or closed (a class of the body) and POWER ON (the start screen goes away)
  new MutationObserver(refresh).observe(document.body, { attributeFilter: ["class"], childList: true });
}
