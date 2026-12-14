// ------------------------------------------------------------------------------------------------
// Setlists as plain data: pieces, post-its, locks. No DOM, no storage: every function takes the
// data and changes only that.
//
// state = { v: 1, cur, column, seq, hidden: { "inst:i": true }, sets: [set] }
// set   = { id, name, lock, pieces: [{ id, name, ref }], notes: [note] }
// ref   = { inst, i, n, fp }: instrument 0–3, program index, name and sound fingerprint
// note  = { id, text, color, on: [pieceId], pos: { x, y, w, h } | null }
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";

/** The colours of a post-it, in the order of the dots under it. */
export const NOTE_COLORS = ["pink", "blue", "green", "yellow"];

export const NAME_MAX = 24;

/** The default name of a new setlist, in the language in use: once created it stays as written. */
const setName = (n) => t("setlist.defaultName", n);

const newSet = (state, name) => ({ id: ++state.seq, name, lock: false, pieces: [], notes: [] });

/** The number for a new default name: one more than the highest in use. */
export const nextSetNumber = (state) =>
  state.sets.reduce((m, s) => Math.max(m, +(/(\d+)\s*$/.exec(s.name) || [0, 0])[1]), 0) + 1;

/** A first state with one empty setlist. */
export function emptyState() {
  const state = { v: 1, cur: 0, column: true, seq: 0, hidden: {}, sets: [] };
  state.sets.push(newSet(state, setName(1)));
  return state;
}

/** `data` as read from storage, made safe to use; a new state when it is not one. */
export function readState(data) {
  if (!data || !Array.isArray(data.sets) || !data.sets.length) return emptyState();
  const state = Object.assign({ v: 1, cur: 0, column: true, seq: 0, hidden: {} }, data);
  state.sets.forEach((s) => {
    s.pieces = s.pieces || [];
    s.notes = s.notes || [];
    s.notes.forEach((n) => (n.on = n.on || []));
  });
  state.cur = Math.min(Math.max(0, state.cur | 0), state.sets.length - 1);
  return state;
}

export const currentSet = (state) => state.sets[state.cur];

export function addSet(state) {
  state.sets.push(newSet(state, setName(nextSetNumber(state))));
  state.cur = state.sets.length - 1;
}

/** Renames a setlist (the current one if no id). False when it is locked or the name is empty. */
export function renameSet(state, name, id = currentSet(state).id) {
  const s = state.sets.find((x) => x.id === id),
    v = String(name).trim().toUpperCase().slice(0, NAME_MAX);
  if (!s || s.lock || !v) return false;
  s.name = v;
  return true;
}

/** Deletes the current setlist. False when it is locked or it is the only one. */
export function deleteSet(state) {
  if (currentSet(state).lock || state.sets.length < 2) return false;
  state.sets.splice(state.cur, 1);
  state.cur = Math.max(0, state.cur - 1);
  return true;
}

/** Index of the setlist that receives a program dropped on LIVE: the last unlocked one, or -1. */
export function dropTargetSet(state) {
  for (let i = state.sets.length - 1; i >= 0; i--) if (!state.sets[i].lock) return i;
  return -1;
}

/** Adds a piece at the end of setlist `k`; returns it, or null when the setlist is locked. */
export function addPiece(state, k, name, ref) {
  const s = state.sets[k];
  if (!s || s.lock) return null;
  const piece = { id: ++state.seq, name, ref };
  s.pieces.push(piece);
  return piece;
}

/** Moves a piece of the current setlist to the place of another one. */
export function reorderPiece(state, pieceId, overId) {
  const s = currentSet(state),
    from = s.pieces.findIndex((p) => p.id === pieceId),
    to = s.pieces.findIndex((p) => p.id === overId);
  if (s.lock || from < 0 || to < 0 || from === to) return false;
  s.pieces.splice(to, 0, s.pieces.splice(from, 1)[0]);
  return true;
}

/**
 * Moves a piece of the current setlist to the end of setlist `k`. Its post-its follow: one that is
 * also on other pieces stays here and a copy goes with the piece.
 */
export function movePieceToSet(state, pieceId, k) {
  const from = currentSet(state),
    to = state.sets[k],
    i = from.pieces.findIndex((p) => p.id === pieceId);
  if (!to || to === from || from.lock || to.lock || i < 0) return false;
  to.pieces.push(from.pieces.splice(i, 1)[0]);
  from.notes = from.notes.filter((n) => {
    if (!n.on.includes(pieceId)) return true;
    n.on = n.on.filter((id) => id !== pieceId);
    if (!n.on.length) {
      n.on = [pieceId];
      to.notes.push(n);
      return false;
    }
    to.notes.push(Object.assign({}, n, { id: ++state.seq, on: [pieceId], pos: n.pos && { ...n.pos } }));
    return true;
  });
  return true;
}

/** Removes a piece; its post-its stay in the setlist. */
export function deletePiece(state, pieceId) {
  const s = currentSet(state);
  if (s.lock) return false;
  s.pieces = s.pieces.filter((p) => p.id !== pieceId);
  s.notes.forEach((n) => (n.on = n.on.filter((id) => id !== pieceId)));
  return true;
}

export function addNote(state) {
  const s = currentSet(state);
  if (s.lock) return null;
  const note = {
    id: ++state.seq,
    text: "",
    color: NOTE_COLORS[s.notes.length % NOTE_COLORS.length],
    on: [],
    pos: null,
  };
  s.notes.push(note);
  return note;
}

/** Changes a post-it of the current setlist, unless it is locked. */
export function updateNote(state, noteId, changes) {
  const s = currentSet(state),
    note = s.notes.find((n) => n.id === noteId);
  if (s.lock || !note) return false;
  Object.assign(note, changes);
  return true;
}

/**
 * Puts a post-it of the current setlist somewhere else on the instrument screens. This one is allowed
 * also when the setlist is locked (it only changes the view), but then its size stays as it was.
 */
export function moveNote(state, noteId, pos) {
  const s = currentSet(state),
    note = s.notes.find((n) => n.id === noteId);
  if (!note) return false;
  const size = s.lock && note.pos ? note.pos : pos;
  note.pos = { x: pos.x, y: pos.y, w: size.w, h: size.h };
  return true;
}

export function deleteNote(state, noteId) {
  const s = currentSet(state);
  if (s.lock) return false;
  s.notes = s.notes.filter((n) => n.id !== noteId);
  return true;
}

/** Puts a post-it also on a piece (a post-it can be on many, of different instruments). */
export function attachNote(state, noteId, pieceId) {
  const note = currentSet(state).notes.find((n) => n.id === noteId);
  if (!note || note.on.includes(pieceId)) return false;
  return updateNote(state, noteId, { on: [...note.on, pieceId] });
}

export function detachNote(state, noteId, pieceId) {
  const note = currentSet(state).notes.find((n) => n.id === noteId);
  return !!note && updateNote(state, noteId, { on: note.on.filter((id) => id !== pieceId) });
}

/** A short number that changes with the text (FNV-1a). */
export function hashText(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * Where the program of `ref` is now, so a piece follows a program that was moved or renamed.
 * names = the names of the instrument's programs ("" for an empty slot), fp(i) = fingerprint of i.
 * Same place and name; else the same name elsewhere; else the same sound (renamed). -1 when gone.
 */
export function findProgram(ref, names, fp) {
  if (ref.n && names[ref.i] === ref.n) return ref.i;
  const sameName = names.map((n, i) => (n && n === ref.n ? i : -1)).filter((i) => i >= 0);
  if (sameName.length) return sameName.find((i) => fp(i) === ref.fp) ?? sameName[0];
  if (names[ref.i] && fp(ref.i) === ref.fp) return ref.i;
  return names.findIndex((n, i) => n && fp(i) === ref.fp);
}
