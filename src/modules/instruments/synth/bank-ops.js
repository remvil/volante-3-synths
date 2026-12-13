// ------------------------------------------------------------------------------------------------
// MINI banks as pure operations on the saved state ({ cur, slots, banks }): the 5 factory banks
// plus up to 11 own banks, 8 sounds each. `banks` holds the names of the own banks (null: default
// name). Nothing here touches the DOM or saves.
// ------------------------------------------------------------------------------------------------

export const MONO_FACTORY_BANKS = 5;
/** Program Change reaches 128 programs: never more than 16 banks. */
export const MONO_MAX_BANKS = 16;

/** An empty slot of an own bank: it plays the default sound. */
export const emptyMonoSlot = () => ({ n: "—", p: {}, s: null });

export const isEmptyMonoSlot = (s) => !s || (!s.s && !Object.keys(s.p || {}).length);

/** True when a saved state has a whole number of banks, between the factory ones and the maximum. */
export const isMonoState = (s) =>
  !!s &&
  Array.isArray(s.slots) &&
  s.slots.length % 8 === 0 &&
  s.slots.length >= MONO_FACTORY_BANKS * 8 &&
  s.slots.length <= MONO_MAX_BANKS * 8;

export const monoBankCount = (s) => s.slots.length / 8;

export const canAddMonoBank = (s) => monoBankCount(s) < MONO_MAX_BANKS;

const names = (s) =>
  Array.from({ length: monoBankCount(s) - MONO_FACTORY_BANKS }, (_, k) => (s.banks && s.banks[k]) || null);

const clean = (name) => (name || "").trim().toUpperCase().slice(0, 18) || null;

/** Splits the slots in banks of 8. */
const rows = (s) => Array.from({ length: monoBankCount(s) }, (_, k) => s.slots.slice(k * 8, k * 8 + 8));

/** Adds an own bank at the end; returns { state, bank } or null when there is no room. */
export function addMonoBank(s, name = null, programs = []) {
  if (!canAddMonoBank(s)) return null;
  const bank = monoBankCount(s);
  const added = Array.from({ length: 8 }, (_, p) => programs[p] || emptyMonoSlot());
  return {
    state: Object.assign({}, s, { slots: s.slots.concat(added), banks: names(s).concat([clean(name)]) }),
    bank,
  };
}

/** Reorders the banks as `order` (old indexes); the current sound follows, or becomes 1·1. */
function reorder(s, order, bankNames) {
  const all = rows(s);
  const to = order.indexOf(Math.floor(s.cur / 8));
  return Object.assign({}, s, {
    slots: order.flatMap((k) => all[k]),
    cur: to < 0 ? 0 : to * 8 + (s.cur % 8),
    banks: bankNames,
  });
}

/** Deletes own bank k with its sounds; the banks after it move up one place. */
export function deleteMonoBank(s, k) {
  if (k < MONO_FACTORY_BANKS) return s;
  const order = rows(s)
    .map((_, i) => i)
    .filter((i) => i !== k);
  const n = names(s);
  n.splice(k - MONO_FACTORY_BANKS, 1);
  return reorder(s, order, n);
}

/** Moves own bank a to the place of own bank b, with its sounds and its name. */
export function moveMonoBank(s, a, b) {
  if (a < MONO_FACTORY_BANKS || b < MONO_FACTORY_BANKS || a === b) return s;
  const order = rows(s).map((_, i) => i);
  order.splice(b, 0, order.splice(a, 1)[0]);
  const n = names(s);
  return reorder(
    s,
    order,
    order.slice(MONO_FACTORY_BANKS).map((k) => n[k - MONO_FACTORY_BANKS]),
  );
}

/** Renames own bank k (an empty name goes back to the default one). */
export function renameMonoBank(s, k, name) {
  if (k < MONO_FACTORY_BANKS) return s;
  const n = names(s);
  n[k - MONO_FACTORY_BANKS] = clean(name);
  return Object.assign({}, s, { banks: n });
}
