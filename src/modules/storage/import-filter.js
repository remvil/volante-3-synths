// ------------------------------------------------------------------------------------------------
// Which sounds of an imported file are left out, because the person already has them.
// Pure: no DOM, no storage. Banks are [{ instrument, name, programs, bank? }] (bank-files.js).
// ------------------------------------------------------------------------------------------------

import { POLY_DEFAULTS } from "../instruments/poly8/defaults.js";
import { POLY_CLASSIC_PROGRAMS } from "../instruments/poly8/factory-classics.js";

export const soundKey = (inst, p) => JSON.stringify([inst, p.n, p.p, p.s || null]);

/** Name a file gives to a Poli 8 classics bank, in either language: they are part of the app. */
const CLASSICS_BANK = /^CLASSIC[IS] [1-5]$/i;

const sorted = (o) =>
  JSON.stringify(
    Object.keys(o)
      .sort()
      .map((k) => [k, o[k]]),
  );
const fullKey = (name, params) => name + sorted(Object.assign({}, POLY_DEFAULTS, params));
/** The classics as keys; worked out when asked, after the modules have started. */
const classicKeys = () => new Set(POLY_CLASSIC_PROGRAMS.filter(Boolean).map(([n, p]) => fullKey(n, p)));

/** Keeps the banks that still have a sound, with `keep(bank, program, place)` applied to each. */
const filterBanks = (banks, keep) =>
  banks
    .map((b) => ({ ...b, programs: b.programs.map((p, j) => (p && keep(b, p, j) ? p : null)) }))
    .filter((b) => b.programs.some(Boolean));

/**
 * Without the unchanged Poli 8 classics that come from a classics bank. A classic that was changed,
 * or copied into a bank with another name, is the person's own sound and stays.
 */
export function withoutClassics(banks) {
  const classics = classicKeys();
  return filterBanks(
    banks,
    (b, p) => !(b.instrument === "poly8" && CLASSICS_BANK.test(b.name) && classics.has(fullKey(p.n, p.p))),
  );
}

/**
 * The player's own sounds of a backup: without the unchanged factory sounds of the MINI (told by
 * `isMiniFactory(slot, program)`) and without the keys in `seen`, which is filled along the way.
 */
export const ownSounds = (banks, seen, isMiniFactory) =>
  filterBanks(banks, (b, p, j) => {
    if (b.instrument === "mini" && isMiniFactory(b.bank * 8 + j, p)) return false;
    const key = soundKey(b.instrument, p);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
