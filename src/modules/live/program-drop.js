// ------------------------------------------------------------------------------------------------
// A program dragged from an instrument onto its LIVE button becomes a piece of a setlist.
// ------------------------------------------------------------------------------------------------

import { currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { interceptProgramDrop } from "../storage/program-drag.js";
import { vLive } from "./live-page.js";
import { hit, pointerDrag } from "./pointer-drag.js";
import { programName, programRef } from "./programs.js";
import { NAME_MAX, addPiece, dropTargetSet } from "./setlist-model.js";
import { change } from "./setlist-store.js";

const SCREEN_OF = { mono: 0, pad: 1, poly: 2, bass: 3 };

/**
 * Takes a drop of program i (kind "mono", "pad", "poly" or "bass") on the element el: true when el is a
 * LIVE button, so the program was added to the setlist.
 */
function dropOnLive(kind, i, el) {
  if (!el || !el.closest("[data-live-drop]")) return false;
  const inst = SCREEN_OF[kind],
    name = programName(inst, i);
  if (!name) return true;
  const set = change((state) => {
    const k = dropTargetSet(state);
    if (k < 0) return null;
    addPiece(state, k, name.toUpperCase().slice(0, NAME_MAX), programRef(inst, i));
    state.cur = k;
    return state.sets[k].name;
  });
  if (!set) {
    toast(t("setlist.allLocked"), 3000);
    return true;
  }
  vLive.open();
  toast(t("setlist.added", name, set), 2500);
  return true;
}

// Besides the programs that can be moved around (storage/program-drag.js): the BASS presets and the
// programs listed in the menu of the display, the only list the drumpad has.
const LISTS = [
  { item: "#bpresets .bp", index: (b) => [...b.parentNode.children].indexOf(b) },
  { item: ".progdd .pdit[data-i]", index: (b) => +b.dataset.i },
];
const KINDS = ["mono", "pad", "poly", "bass"];

/** At start: listens to the programs dragged onto LIVE. */
export function init() {
  interceptProgramDrop(dropOnLive);
  document.addEventListener("pointerdown", (e) => {
    const list = LISTS.find((l) => e.target.closest?.(l.item));
    if (!list || e.pointerType === "touch") return;
    const b = e.target.closest(list.item),
      i = list.index(b),
      kind = KINDS[currentScreen];
    pointerDrag(e, b, {
      move: (under) => hit(under, "[data-live-drop]")?.classList.add("slover"),
      drop: (under) => dropOnLive(kind, i, hit(under, "[data-live-drop]")),
    });
  });
}
