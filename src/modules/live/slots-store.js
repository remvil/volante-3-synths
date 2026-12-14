// ------------------------------------------------------------------------------------------------
// The saved panels of the 16 LIVE control slots ("v3live"): one copy in memory.
// ------------------------------------------------------------------------------------------------

import { readJSON, writeJSON } from "../core/storage.js";
import { t } from "../../i18n/index.js";

// the default name is the user's data once created: it does not change with the language
const blank = (n) => ({ name: t("setlist.defaultName", n), n: 8, slots: Array(16).fill(null) });

let data = { cur: 0, panels: [blank(1)] };

/** The saved panels: { cur, panels: [{ name, n, slots: [{ id, type } | null] }] }. */
export const liveSlots = () => data;

/** The panel in use. */
export const currentPanel = () => data.panels[data.cur];

/** Saves the panels. */
export function saveSlots() {
  try {
    writeJSON("v3live", data);
  } catch (_) {}
}

/** Adds a panel, numbered after the highest number in use (so a deleted one is not repeated). */
export function addPanel() {
  let m = 0;
  data.panels.forEach((q) => {
    const x = /(\d+)\s*$/.exec(q.name || "");
    if (x) m = Math.max(m, +x[1]);
  });
  data.panels.push(blank(m + 1));
  data.cur = data.panels.length - 1;
}

/** Deletes the panel in use; the last one left becomes empty. */
export function deletePanel() {
  if (data.panels.length === 1) {
    data.panels = [blank(1)];
    data.cur = 0;
  } else {
    data.panels.splice(data.cur, 1);
    data.cur = Math.max(0, data.cur - 1);
  }
}

/** At start: loads the panels. */
export function init() {
  try {
    const j = readJSON("v3live", null);
    if (j && j.panels && j.panels.length) data = j;
  } catch (_) {}
}
