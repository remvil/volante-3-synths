// ------------------------------------------------------------------------------------------------
// The LIVE page as a setlist: the tabs of the setlists, the square pieces and the post-it column.
// ------------------------------------------------------------------------------------------------

import { escapeHtml } from "../core/util.js";
import { addLearnSwitch } from "../midi/learn-switches.js";
import { createHook } from "../core/hooks.js";
import { askConfirm } from "../ui/confirm.js";
import { afterScreenChange, currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { dashboardButton } from "./live-dashboard.js";
import { afterLiveOpen, isLiveOpen, liveElement, setLiveDisplay, vLive } from "./live-page.js";
import { isMapping, openMapping } from "./mapping-view.js";
import { openPieceEditor } from "./piece-editor.js";
import { hit, pointerDrag } from "./pointer-drag.js";
import { drawColumn } from "./postit-column.js";
import { noteIcon } from "./postit-card.js";
import { hideNotePeek, notePeek } from "./postit-peek.js";
import { followPrograms, instrumentNames, locate, openProgram, programName } from "./programs.js";
import { currentPiece, stepButtons, usePiece } from "./setlist-nav.js";
import {
  NAME_MAX,
  addSet,
  currentSet,
  deleteSet,
  movePieceToSet,
  renameSet,
  reorderPiece,
} from "./setlist-model.js";
import { afterSetlistChange, change, changeQuietly, setlists } from "./setlist-store.js";

const backupAsked = createHook();

/** Calls fn() when BACKUP is pressed on the LIVE page. */
export const onBackupRequest = (fn) => backupAsked.add(fn);

const LOCK = (closed) =>
  '<svg width="13" height="15" viewBox="0 0 14 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="1.5" y="7" width="11" height="8" rx="1.5" fill="' +
  (closed ? "currentColor" : "none") +
  '"/><path d="' +
  (closed ? "M4 7V4.5a3 3 0 016 0V7" : "M4 7V4.5a3 3 0 015.8-1") +
  '"/></svg>';

let root,
  renaming = false,
  finishRename = null;

const button = (parent, cls, html, fn) => {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.innerHTML = html;
  b.onclick = fn;
  parent.appendChild(b);
  return b;
};

/** The display of the page: the setlist, its pieces and who the keys play. */
function writeDisplay() {
  if (isMapping()) return;
  const set = currentSet(setlists);
  setLiveDisplay(set.name, t("setlist.lcd", set.pieces.length, instrumentNames()[currentScreen]));
}

function draw() {
  if (!document.body.classList.contains("liveOn")) return;
  hideNotePeek(); // its icon is about to be drawn again
  writeDisplay();
  const set = currentSet(setlists),
    bar = root.querySelector(".slbar"),
    scroll = root.querySelector(".slgrid").scrollTop;
  root.classList.toggle("locked", set.lock);
  drawBar(bar, set);
  const column = root.querySelector(".slnotes");
  column.hidden = !setlists.column;
  if (setlists.column) drawColumn(column, draw);
  root.querySelector(".slhelp").textContent = set.lock ? t("setlist.helpLocked") : t("setlist.help");
  if (followPrograms(set.pieces)) changeQuietly(() => {});
  const grid = root.querySelector(".slgrid"),
    found = set.pieces.map((p) => (p.ref ? locate(p.ref) : -1));
  grid.innerHTML = "";
  set.pieces.forEach((piece, k) => grid.appendChild(square(set, piece, k, found[k])));
  if (!set.lock)
    button(grid, "slpiece add", "<b>+</b><small>" + escapeHtml(t("setlist.newPiece")) + "</small>", () =>
      openPieceEditor(null),
    );
  grid.scrollTop = scroll;
  const toggle = root.querySelector(".slpostit");
  toggle.classList.toggle("on", setlists.column);
  toggle.setAttribute("aria-pressed", setlists.column);
}

function drawBar(bar, set) {
  bar.innerHTML = "";
  setlists.sets.forEach((s, k) => {
    if (renaming && k === setlists.cur) return bar.appendChild(renameBox(s));
    const tab = button(
      bar,
      "btn sltab" + (k === setlists.cur ? " on" : ""),
      (s.lock ? LOCK(true) : "") + escapeHtml(s.name),
      () => {
        finishRename?.(); // the name being typed is kept before changing setlist
        change((state) => (state.cur = k));
      },
    );
    tab.dataset.set = k;
  });
  button(bar, "btn", "+", () => change(addSet)).title = t("setlist.newSetlist");
  const rename = button(bar, "btn", escapeHtml(t("pad.rename")), () => {
    renaming = true;
    draw();
  });
  const remove = button(bar, "btn", escapeHtml(t("setlist.delete")), () => {
    if (setlists.sets.length < 2) return toast(t("setlist.onlyOne"), 2500);
    askConfirm(
      t("setlist.deleteAsk", escapeHtml(set.name)),
      () => change(deleteSet),
      () => {},
    );
  });
  rename.disabled = remove.disabled = set.lock;
  const lock = button(
    bar,
    "btn sllock" + (set.lock ? " on" : ""),
    LOCK(set.lock) + escapeHtml(set.lock ? t("setlist.isLocked") : t("setlist.lock")),
    () => change((state) => (currentSet(state).lock = !set.lock)),
  );
  lock.setAttribute("aria-pressed", set.lock);
  bar.appendChild(stepButtons().box);
  button(bar, "btn slmapping", t("setlist.mapping"), openMapping);
  button(bar, "btn slbackup", "BACKUP", () => backupAsked.run());
  bar.appendChild(dashboardButton());
}

function renameBox(set) {
  const box = document.createElement("input");
  box.className = "slrename";
  box.maxLength = NAME_MAX;
  box.value = set.name;
  const done = (keep) => {
    if (!renaming) return;
    renaming = false;
    finishRename = null;
    if (keep) change((s) => renameSet(s, box.value, set.id));
    else draw();
  };
  box.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Enter") done(true);
    if (e.key === "Escape") done(false);
  };
  box.onkeyup = (e) => e.stopPropagation();
  finishRename = () => done(true);
  // later, so that the button pressed outside the box still gets its click
  box.onblur = () => box.isConnected && setTimeout(() => done(true), 150);
  setTimeout(() => box.select(), 0);
  return box;
}

function square(set, piece, k, index) {
  const el = document.createElement("div"),
    ref = piece.ref,
    missing = index < 0;
  el.className = "slpiece" + (piece.id === currentPiece() ? " cur" : "") + (missing ? " missing" : "");
  el.dataset.piece = piece.id;
  el.tabIndex = 0;
  el.setAttribute("role", "button");
  el.innerHTML =
    '<span class="slnum">' +
    (k + 1) +
    '</span><div><div class="sln"></div><div class="slp"></div></div><div class="sli"></div>';
  el.querySelector(".sln").textContent = piece.name;
  el.querySelector(".slp").textContent = missing ? t("setlist.missing") : programName(ref.inst, index);
  el.querySelector(".sli").textContent = ref ? instrumentNames()[ref.inst] : "";
  // the icon stays also with the post-it column closed; the mouse on it shows the post-its
  const notes = () => set.notes.filter((n) => n.on.includes(piece.id));
  if (notes().length) {
    el.insertAdjacentHTML("beforeend", '<span class="slhas">' + noteIcon(true) + "</span>");
    notePeek(el.querySelector(".slhas"), el, notes);
  }
  const open = () => {
    usePiece(piece.id);
    if (missing) return set.lock ? toast(t("setlist.missing"), 2500) : openPieceEditor(piece);
    vLive.close();
    openProgram(ref);
  };
  el.onkeydown = (e) => {
    if (e.target !== el || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    e.stopPropagation();
    open();
  };
  if (!set.lock) {
    const pen = button(el, "slpen", "✎", (e) => {
      e.stopPropagation();
      openPieceEditor(piece);
    });
    pen.title = t("setlist.edit");
    pen.onpointerdown = (e) => e.stopPropagation();
  }
  // onto another piece: new order; onto the name of another setlist: moved there
  el.onpointerdown = (e) =>
    pointerDrag(e, el, {
      click: open,
      move: (under) =>
        !set.lock && (hit(under, "[data-set]") || hit(under, "[data-piece]"))?.classList.add("slover"),
      drop: (under) => {
        if (set.lock) return toast(t("setlist.locked"), 3000);
        const tab = hit(under, "[data-set]"),
          over = hit(under, "[data-piece]");
        if (tab) {
          const to = setlists.sets[+tab.dataset.set];
          if (to.lock) return toast(t("setlist.locked"), 3000);
          if (change((s) => movePieceToSet(s, piece.id, +tab.dataset.set)))
            toast(t("setlist.movedTo", piece.name, to.name), 2500);
        } else if (over) change((s) => reorderPiece(s, piece.id, +over.dataset.piece));
      },
    });
  return el;
}

/** At start: adds the setlist to the LIVE page, in place of the 16 control slots. */
export function init() {
  const page = liveElement();
  addLearnSwitch("tg:live:prev", t("live.learnPrev"), stepButtons().prev);
  addLearnSwitch("tg:live:next", t("live.learnNext"), stepButtons().next);
  addLearnSwitch("tg:live:dash", "DASHBOARD LIVE", dashboardButton());
  root = document.createElement("div");
  root.className = "slpage";
  root.innerHTML =
    '<div class="slbar"></div><div class="slbody"><div class="slnotes"></div><div class="slmain">' +
    '<h4></h4><p class="slhelp"></p><div class="slgrid"></div>' +
    '<button type="button" class="slpostit"></button></div></div>';
  root.querySelector(".slmain h4").textContent = t("setlist.piecesTitle");
  root.querySelector(".slpostit").textContent = t("setlist.postits");
  root.querySelector(".slpostit").onclick = () => change((s) => (s.column = !s.column));
  page.querySelector(".ptop").insertAdjacentElement("afterend", root);
  afterLiveOpen(draw);
  // the display says who the keys play
  afterScreenChange(() => isLiveOpen() && writeDisplay());
  afterSetlistChange(draw);
}
