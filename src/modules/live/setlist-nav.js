// ------------------------------------------------------------------------------------------------
// Previous and next piece of the setlist: the two triangle buttons of the LIVE page, the big name
// shown for two seconds and the switch to the instrument and program of the piece.
// ------------------------------------------------------------------------------------------------

import { endSlMk3Banner, slMk3Banner } from "../midi/sl-mk3.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { vLive } from "./live-page.js";
import { instrumentNames, locate, openProgram, programName } from "./programs.js";
import { currentSet } from "./setlist-model.js";
import { setlists } from "./setlist-store.js";

const WAIT = 2000;

let currentId = null,
  pending = null, // { id, ref, timer }
  card = null,
  buttons;

/** The piece in use (null until one is opened). */
export const currentPiece = () => pending?.id ?? currentId;

/** Marks piece id as the one in use; a change still waiting is dropped. */
export function usePiece(id) {
  cancel();
  currentId = id;
}

function cancel() {
  if (!pending) return;
  clearTimeout(pending.timer);
  pending = null;
  endSlMk3Banner();
  card?.remove();
  card = null;
  document.removeEventListener("keydown", onEscape, true);
  markCards();
}

function onEscape(e) {
  if (e.key !== "Escape") return;
  e.preventDefault();
  e.stopPropagation();
  cancel();
}

function markCards() {
  const id = String(currentPiece());
  document.querySelectorAll(".slpiece[data-piece]").forEach((el) => {
    el.classList.toggle("cur", el.dataset.piece === id);
    el.classList.toggle("picked", !!pending && el.dataset.piece === id);
  });
}

function announce(number, piece) {
  card?.remove();
  card = document.createElement("div");
  card.className = "slann";
  card.setAttribute("role", "status");
  card.innerHTML =
    '<div><p class="slann-name"><span></span><span></span></p><p class="slann-prog"></p>' +
    '<p class="slann-time"><i></i></p></div>';
  const [num, name] = card.querySelectorAll("span");
  num.textContent = number;
  name.textContent = piece.name;
  const inst = piece.ref.inst;
  card.querySelector(".slann-prog").textContent =
    instrumentNames()[inst] + " · " + programName(inst, locate(piece.ref));
  card.querySelector("i").style.animationDuration = WAIT + "ms";
  document.body.appendChild(card);
}

/** Moves to the previous (dir -1) or next (dir 1) piece; pieces without a program are skipped. */
export function stepPiece(dir) {
  const pieces = currentSet(setlists).pieces;
  if (!pieces.length) return toast(t("setlist.noPieces"), 2500);
  let k = pieces.findIndex((p) => p.id === currentPiece());
  // nothing opened yet: the player counts as being on the first piece
  if (k < 0) k = dir > 0 ? 0 : 1;
  k = Math.min(k, pieces.length);
  let to = k + dir;
  while (pieces[to] && !(pieces[to].ref && locate(pieces[to].ref) >= 0)) to += dir;
  const piece = pieces[to];
  if (!piece) return toast(t(dir > 0 ? "setlist.lastPiece" : "setlist.firstPiece"), 2000);
  if (pending) clearTimeout(pending.timer);
  else document.addEventListener("keydown", onEscape, true);
  pending = { id: piece.id, timer: setTimeout(go, WAIT) };
  announce(to + 1, piece);
  slMk3Banner(to + 1, piece.name.toUpperCase(), WAIT);
  markCards();
  document.querySelector(".slpiece.picked")?.scrollIntoView({ block: "nearest" });
}

function go() {
  const id = pending.id,
    piece = currentSet(setlists).pieces.find((p) => p.id === id);
  cancel();
  if (!piece?.ref) return;
  currentId = id;
  vLive.close();
  openProgram(piece.ref);
}

const triangle = (points) =>
  '<svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true"><path d="' +
  points +
  '"/></svg>';

/** The two buttons, always the same elements, so that LEARN can link them. */
export function stepButtons() {
  if (buttons) return buttons;
  const make = (cls, path, label, dir) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn " + cls;
    b.innerHTML = triangle(path);
    b.title = label;
    b.setAttribute("aria-label", label);
    b.onclick = () => stepPiece(dir);
    return b;
  };
  const box = document.createElement("div");
  box.className = "slstep";
  const prev = make("slprev", "M12 1v12L2 7z", t("setlist.prevPiece"), -1),
    next = make("slnext", "M2 1v12l10-6z", t("setlist.nextPiece"), 1);
  box.append(prev, next);
  return (buttons = { box, prev, next });
}
