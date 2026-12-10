// ------------------------------------------------------------------------------------------------
// Poli 8 bank layout: where factory and user programs live, and the one-time move of saved data.
// ------------------------------------------------------------------------------------------------

/** Banks 1–5 hold the classics (programs 0–39); the player's own banks start at bank 6. */
export const POLY_FACTORY_BANKS = 5;

/** First program of the player's own banks. */
export const POLY_USER_START = POLY_FACTORY_BANKS * 8;

/** The player always has at least this many banks of their own. */
export const POLY_MIN_USER_BANKS = 2;

/** Version of the layout written in "v3poly" as `layout`. */
export const POLY_LAYOUT = 2;

/** Banks needed to show every program of `user` (indices to programs), never fewer than the minimum. */
export function polyBanksFor(user) {
  const top = Object.keys(user || {}).reduce((m, k) => Math.max(m, +k), -1);
  const userBanks = Math.max(POLY_MIN_USER_BANKS, Math.ceil((top + 1 - POLY_USER_START) / 8));
  return POLY_FACTORY_BANKS + userBanks;
}

/**
 * Pure: converts a saved Poli 8 state from the old layout (own sounds saved over factory slots 0–39,
 * and on test builds over the classics at 48–87) to layout 2. Those sounds move, in order, to the
 * first free slots from bank 6; slots 40–47 stay where they are. The current program follows its
 * sound. A state already at layout 2 comes back unchanged.
 */
export function migratePolyLayout(s) {
  if (!s || s.layout === POLY_LAYOUT) return s;
  const user = s.user || {};
  const out = {};
  const keep = (k) => k >= POLY_USER_START && k < POLY_USER_START + 8;
  Object.keys(user).forEach((k) => {
    if (keep(+k)) out[k] = user[k];
  });
  let cur = s.cur,
    free = POLY_USER_START;
  Object.keys(user)
    .map(Number)
    .filter((k) => !keep(k))
    .sort((a, b) => a - b)
    .forEach((k) => {
      while (out[free]) free++;
      out[free] = user[k];
      if (k === s.cur) cur = free;
    });
  return Object.assign({}, s, { cur, user: out, layout: POLY_LAYOUT });
}
