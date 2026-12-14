// ------------------------------------------------------------------------------------------------
// The saved setlists ("v3setlist"): one copy in memory, changed only through change().
// ------------------------------------------------------------------------------------------------

import { readJSON, writeJSON } from "../core/storage.js";
import { createHook } from "../core/hooks.js";
import { readState } from "./setlist-model.js";

export let setlists;

const changed = createHook();

/** Calls fn() after every change. */
export const afterSetlistChange = (fn) => changed.add(fn);

/** Runs fn(state), saves, then tells who draws the setlists. Returns what fn returned. */
export function change(fn) {
  const out = fn(setlists);
  writeJSON("v3setlist", setlists);
  changed.run();
  return out;
}

/** Saves without redrawing: for text being typed and a post-it being dragged. */
export function changeQuietly(fn) {
  const out = fn(setlists);
  writeJSON("v3setlist", setlists);
  return out;
}

/** At start: loads the setlists. */
export function init() {
  setlists = readState(readJSON("v3setlist", null));
}
