// ------------------------------------------------------------------------------------------------
// Poli 8 own banks as pure operations on the saved state ({ cur, user, banks }): add, delete,
// move, rename, first free slot. Nothing here touches the DOM or saves.
// ------------------------------------------------------------------------------------------------

import { POLY_FACTORY_BANKS, POLY_MAX_BANKS, POLY_USER_START, polyBanksFor } from "./layout.js";

/** Index of the first own bank. */
export const FIRST_OWN_BANK = POLY_FACTORY_BANKS;

/** True when bank k is one of the classics (locked). */
export const isFactoryBank = (k) => k < FIRST_OWN_BANK;

/** True when program i is in one of the classics banks (locked). */
export const isFactorySlot = (i) => i < POLY_USER_START;

/** Names of the own banks, one per own bank: null means "default name". */
function ownNames(s) {
  const n = polyBanksFor(s.user, s.banks) - FIRST_OWN_BANK;
  return Array.from({ length: n }, (_, k) => (s.banks && s.banks[k]) || null);
}

/** Moves every saved program with f(index) → new index (null drops it); the current one follows. */
function remap(s, f) {
  const user = {};
  Object.keys(s.user || {}).forEach((k) => {
    const j = f(+k);
    if (j != null) user[j] = s.user[k];
  });
  const c = f(s.cur);
  return { cur: c == null ? 0 : c, user };
}

/** True when one more own bank still fits under the Program Change limit. */
export const canAddPolyBank = (s) => polyBanksFor(s.user, s.banks) < POLY_MAX_BANKS;

/**
 * Adds an own bank at the end, named `name` (null for the default name), filled with `programs`
 * (8 entries of { n, p } or null). Returns the new state and the index of the bank, or null when
 * there is no room.
 */
export function addPolyBank(s, name = null, programs = []) {
  if (!canAddPolyBank(s)) return null;
  const names = ownNames(s);
  const k = FIRST_OWN_BANK + names.length;
  const user = Object.assign({}, s.user);
  for (let p = 0; p < 8; p++) if (programs[p]) user[k * 8 + p] = programs[p];
  return { state: Object.assign({}, s, { user, banks: names.concat([name]) }), bank: k };
}

/**
 * Deletes own bank k with its programs; the banks after it move up one place. The minimum of own
 * banks stays: deleting one of them leaves it empty. The current program, if deleted, becomes 1·1.
 */
export function deletePolyBank(s, k) {
  if (isFactoryBank(k)) return s;
  const names = ownNames(s);
  names.splice(k - FIRST_OWN_BANK, 1);
  const r = remap(s, (i) => {
    const b = Math.floor(i / 8);
    return b < k ? i : b === k ? null : i - 8;
  });
  return Object.assign({}, s, r, { banks: names });
}

/** Moves own bank a to the place of own bank b, with its programs and its name. */
export function movePolyBank(s, a, b) {
  if (isFactoryBank(a) || isFactoryBank(b) || a === b) return s;
  const names = ownNames(s);
  const order = names.map((_, k) => k + FIRST_OWN_BANK);
  order.splice(b - FIRST_OWN_BANK, 0, order.splice(a - FIRST_OWN_BANK, 1)[0]);
  // order[newPlace] = oldBank → where each old bank goes
  const to = {};
  order.forEach((old, place) => (to[old] = place + FIRST_OWN_BANK));
  const r = remap(s, (i) => {
    const bk = Math.floor(i / 8);
    return bk in to ? to[bk] * 8 + (i % 8) : i;
  });
  return Object.assign({}, s, r, { banks: order.map((old) => names[old - FIRST_OWN_BANK]) });
}

/** Renames own bank k (an empty name goes back to the default one). */
export function renamePolyBank(s, k, name) {
  if (isFactoryBank(k)) return s;
  const names = ownNames(s);
  names[k - FIRST_OWN_BANK] = (name || "").trim().toUpperCase().slice(0, 18) || null;
  return Object.assign({}, s, { banks: names });
}

/** First own slot with nothing saved, or -1 when all own banks are full. */
export function firstFreePolySlot(s) {
  const end = polyBanksFor(s.user, s.banks) * 8;
  for (let i = POLY_USER_START; i < end; i++) if (!s.user[i]) return i;
  return -1;
}

/**
 * Places programs one after another in the first free own slots, adding own banks when needed.
 * Returns the new state, or null when there is not enough room (16 banks at most).
 */
export function placeInFreeSlots(s, list) {
  let st = s;
  for (const pr of list) {
    let i = firstFreePolySlot(st);
    if (i < 0) {
      const r = addPolyBank(st);
      if (!r) return null;
      st = r.state;
      i = r.bank * 8;
    }
    st = Object.assign({}, st, { user: Object.assign({}, st.user, { [i]: pr }) });
  }
  return st;
}
