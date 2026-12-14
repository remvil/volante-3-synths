// ------------------------------------------------------------------------------------------------
// A program dragged from an instrument onto its LIVE button becomes a piece of a setlist.
// ------------------------------------------------------------------------------------------------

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

// Bass presets and drumpad programs are not moved around like the others: they are dragged from here.
const OTHER_LISTS = [
  { list: "#bpresets", item: ".bp", inst: "bass" },
  { list: "#plist", item: ".prow", inst: "pad" },
];

/** At start: listens to the programs dragged onto LIVE. */
export function init() {
  interceptProgramDrop(dropOnLive);
  OTHER_LISTS.forEach(({ list, item, inst }) => {
    const box = document.querySelector(list);
    box?.addEventListener("pointerdown", (e) => {
      const b = e.target.closest(item);
      if (!b || b.querySelector("input") || e.pointerType === "touch") return;
      const i = [...box.querySelectorAll(item)].indexOf(b);
      pointerDrag(e, b, {
        move: (under) => hit(under, "[data-live-drop]")?.classList.add("slover"),
        drop: (under) => dropOnLive(inst, i, hit(under, "[data-live-drop]")),
      });
    });
  });
}
