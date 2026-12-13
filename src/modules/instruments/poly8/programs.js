// ------------------------------------------------------------------------------------------------
// Poli 8 programs and banks: list, save, save to, factory reset, previous and next.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { initAudio } from "../../audio/engine.js";
import {
  POLY_BANK_COUNT,
  setPolyBankState,
  isEmptyPolyProgram,
  loadPolyProgram,
  polyParams,
  polyProgramLabel,
  polyProgramName,
  polyProgramParams,
  polyState,
  renderPolyLcd,
  savePolyState,
  setYEdited,
} from "./engine.js";
import { POLY_FACTORY_BANKS } from "./layout.js";
import {
  addPolyBank,
  placeInFreeSlots,
  canAddPolyBank,
  deletePolyBank,
  firstFreePolySlot,
  isFactoryBank,
  isFactorySlot,
  movePolyBank,
  renamePolyBank,
} from "./bank-ops.js";
import { $ } from "../../ui/dom.js";
import { toast } from "../../ui/toast.js";
import { t, tName } from "../../../i18n/index.js";

export let yProgOps;

export let polySaveToMode = false,
  yFacArm = 0;

/** Names of the Poli 8 banks: CLASSICI 1–5, then the own ones (renamed, or I MIEI SUONI, I MIEI SUONI 2…). */
export const polyBankNames = () =>
  Array.from({ length: POLY_BANK_COUNT }, (_, k) =>
    k < POLY_FACTORY_BANKS
      ? t("fmt.classicsBank", k + 1)
      : (polyState.banks && polyState.banks[k - POLY_FACTORY_BANKS]) ||
        (k === POLY_FACTORY_BANKS ? t("poly.myBank") : t("fmt.myBankN", k - POLY_FACTORY_BANKS + 1)),
  );

export let polyBank;

const renderPolyProgramsHook = createHook();

/** Draws the Poli 8 program list; then the after-hooks (instruments/poly8/views.js). */
export function renderPolyPrograms() {
  drawPolyPrograms();
  renderPolyProgramsHook.run();
}

/** Draws the Poli 8 banks and the 8 programs of the current bank. */
function drawPolyPrograms() {
  const bk = $("#ybanks");
  bk.innerHTML = "";
  polyBankNames().forEach((n, k) => {
    const b = document.createElement("button");
    b.title = t("check.dragBankToCopy");
    b.textContent = k + 1 + " " + n;
    b.classList.toggle("on", k === polyBank);
    b.onclick = () => {
      polyBank = k;
      renderPolyPrograms();
    };
    bk.appendChild(b);
  });
  const g = $("#yprogs");
  g.innerHTML = "";
  g.classList.toggle("saveto", polySaveToMode);
  for (let i = polyBank * 8; i < polyBank * 8 + 8; i++) {
    const b = document.createElement("button");
    b.className = "yp" + (i === polyState.cur ? " on" : "") + (polyState.user[i] ? " user" : "");
    b.dataset.pk = "poly";
    b.dataset.pi = i;
    b.title = t("check.dragProgramToSwap");
    b.innerHTML = "<i>" + polyProgramLabel(i) + "</i>";
    b.appendChild(document.createTextNode(tName(polyProgramName(i))));
    b.onclick = () => {
      initAudio();
      if (polySaveToMode) {
        savePolyProgramTo(i);
        return;
      }
      loadPolyProgram(i);
    };
    g.appendChild(b);
  }
  const nm = $("#yName");
  if (document.activeElement !== nm && !polySaveToMode) nm.value = polyProgramName(polyState.cur);
}

/**
 * Saves the current sound as Poli 8 program i, with the name typed in the box. The classics are
 * locked: saving on one of them goes to the first free slot of the own banks (a new bank if all are
 * full).
 */
export function storePolyProgram(i) {
  const n = ($("#yName").value.trim() || polyProgramName(polyState.cur)).toUpperCase().slice(0, 14);
  const redirected = isFactorySlot(i);
  if (redirected) {
    i = firstFreePolySlot(polyState);
    if (i < 0) {
      const r = addPolyBank(polyState);
      if (!r) return toast(t("msg.ownBanksFull"), 3500);
      setPolyBankState(r.state);
      i = r.bank * 8;
    }
  }
  polyState.user[i] = { n, p: Object.assign({}, polyParams) };
  polyState.cur = i;
  polyBank = Math.floor(i / 8);
  setPolyBankState(polyState);
  setYEdited(false);
  delete polyState.edit;
  savePolyState();
  renderPolyLcd();
  renderPolyPrograms();
  toast(
    redirected ? t("fmt.savedToFree", polyProgramLabel(i), n) : t("fmt.programSaved", polyProgramLabel(i), n),
    redirected ? 3500 : undefined,
  );
}

/**
 * SALVA IN…: saves on slot i of an own bank and leaves the "save to" mode. On a classic it says so
 * and stays in the mode, waiting for an own slot. Returns true when saved.
 */
export function savePolyProgramTo(i) {
  if (isFactorySlot(i)) {
    toast(t("msg.pickOwnSlot"), 3000);
    return false;
  }
  polySaveToMode = false;
  $("#ySaveTo").classList.remove("on");
  storePolyProgram(i);
  return true;
}

// spostare e copiare programmi (trascinando): vedi vPD in fondo
export const polyProgramSnapshot = (i) => ({
  n: polyProgramName(i),
  p: Object.assign({}, polyProgramParams(i)),
});

/** Puts program p ({ n, p }) in slot i; null empties a slot of bank 6 or restores the factory sound. */
function putPolyProgram(i, p) {
  if (p) polyState.user[i] = p;
  else delete polyState.user[i];
}

/**
 * Applies a new bank state (bank-ops.js): recounts the banks, saves and redraws. When the current
 * program was deleted, loads the one it became.
 */
function applyPolyBankState(ns, reload) {
  setPolyBankState(ns);
  polyBank = Math.min(polyBank, POLY_BANK_COUNT - 1);
  if (reload) return loadPolyProgram(polyState.cur);
  savePolyState();
  renderPolyLcd();
  renderPolyPrograms();
}

/**
 * Own banks of the Poli 8, for the bank manager (ui/bank-manager.js). Each returns false when it
 * cannot do it (a classic, or no room).
 */
export const polyBankOps = {
  count: () => POLY_BANK_COUNT,
  name: (k) => polyBankNames()[k],
  isFactory: isFactoryBank,
  canAdd: () => canAddPolyBank(polyState),
  /** Adds an own bank named `name` with `programs` (8 × { n, p } or null); returns its index. */
  add(name = null, programs = []) {
    const r = addPolyBank(polyState, name, programs);
    if (!r) return false;
    applyPolyBankState(r.state);
    return r.bank;
  },
  /** A copy of bank k (also a classic) as a new own bank. */
  duplicate(k) {
    const progs = [];
    for (let p = 0; p < 8; p++) {
      const i = k * 8 + p;
      progs.push(isEmptyPolyProgram(i) ? null : polyProgramSnapshot(i));
    }
    return this.add(
      isFactoryBank(k) ? null : polyState.banks && polyState.banks[k - POLY_FACTORY_BANKS],
      progs,
    );
  },
  /** The 8 programs of bank k as { n, p } (null for an empty slot). */
  programs(k) {
    return Array.from({ length: 8 }, (_, p) =>
      isEmptyPolyProgram(k * 8 + p) ? null : polyProgramSnapshot(k * 8 + p),
    );
  },
  remove(k) {
    if (isFactoryBank(k)) return false;
    const gone = Math.floor(polyState.cur / 8) === k;
    applyPolyBankState(deletePolyBank(polyState, k), gone);
    return true;
  },
  move(a, b) {
    if (isFactoryBank(a) || isFactoryBank(b)) return false;
    applyPolyBankState(movePolyBank(polyState, a, b));
    return true;
  },
  /** Puts programs (8 or fewer, { n, p }) in the first free own slots; false when no room. */
  place(list) {
    const ns = placeInFreeSlots(polyState, list);
    if (!ns) return false;
    applyPolyBankState(ns);
    return true;
  },
  /** True when own bank k has no name of its own. */
  isUnnamed: (k) => !isFactoryBank(k) && !(polyState.banks && polyState.banks[k - POLY_FACTORY_BANKS]),
  /**
   * An import: `added` own banks to create (their names), `renames` as [bank, name] and `puts` as
   * [slot, program]. All or nothing: false when there is no room.
   */
  importSounds({ added, renames, puts }) {
    let s = polyState;
    for (const name of added) {
      const r = addPolyBank(s, name);
      if (!r) return false;
      s = r.state;
    }
    for (const [k, name] of renames) s = renamePolyBank(s, k, name);
    const user = Object.assign({}, s.user);
    let reload = false;
    for (const [i, p] of puts) {
      if (isFactorySlot(i)) continue;
      user[i] = p;
      reload = reload || i === s.cur;
    }
    applyPolyBankState(Object.assign({}, s, { user }), reload);
    return true;
  },
  rename(k, name) {
    if (isFactoryBank(k)) return false;
    applyPolyBankState(renamePolyBank(polyState, k, name));
    return true;
  },
};

/** Sets polyBank from another module. */
export function setPolyBank(value) {
  return (polyBank = value);
}

/** Sets polySaveToMode from another module. */
export function setPolySaveToMode(value) {
  return (polySaveToMode = value);
}

/** Calls fn after the program list is drawn (instruments/poly8/views.js: program display of the STILE views). */
export const afterRenderPolyPrograms = (fn) => renderPolyProgramsHook.add(fn);

/**
 * At start: wires save, save to, factory reset, ◀ ▶ of the Poli 8 programs and the operations used
 * to drag them.
 */
export function init() {
  polyBank = Math.floor(polyState.cur / 8);
  $("#ySave").onclick = () => storePolyProgram(polyState.cur);
  const locked = () => {
    toast(t("msg.factoryBankLocked"), 3000);
    return false;
  };
  yProgOps = {
    name: (i) => polyProgramName(i),
    bankName: (k) => polyBankNames()[k],
    swap(i, j) {
      if (isFactorySlot(j)) return locked();
      // a classic dragged onto an own slot is copied there: the classics never change
      if (isFactorySlot(i)) return this.copy(i, j) === false ? false : "copied";
      // an empty slot of bank 6 stays empty: it is not turned into a program called "—"
      const a = isEmptyPolyProgram(i) ? null : polyProgramSnapshot(i),
        b = isEmptyPolyProgram(j) ? null : polyProgramSnapshot(j);
      putPolyProgram(i, b);
      putPolyProgram(j, a);
      if (polyState.cur === i) polyState.cur = j;
      else if (polyState.cur === j) polyState.cur = i;
      savePolyState();
      renderPolyLcd();
      renderPolyPrograms();
    },
    copy(i, j) {
      if (isFactorySlot(j)) return locked();
      putPolyProgram(j, isEmptyPolyProgram(i) ? null : polyProgramSnapshot(i));
      savePolyState();
      renderPolyLcd();
      renderPolyPrograms();
    },
    bank(k) {
      polyBank = k;
      renderPolyPrograms();
    },
    copyBank(a, b) {
      if (isFactoryBank(b)) return locked();
      for (let k = 0; k < 8; k++) {
        const i = a * 8 + k;
        putPolyProgram(b * 8 + k, isEmptyPolyProgram(i) ? null : polyProgramSnapshot(i));
      }
      savePolyState();
      renderPolyLcd();
      renderPolyPrograms();
    },
  };
  $("#ySaveTo").onclick = () => {
    polySaveToMode = !polySaveToMode;
    $("#ySaveTo").classList.toggle("on", polySaveToMode);
    renderPolyPrograms();
    if (polySaveToMode) toast(t("msg.tapTheProgramTo"), 3000);
  };
  $("#yFactory").onclick = () => {
    if (Date.now() - yFacArm > 2500) {
      yFacArm = Date.now();
      $("#yFactory").textContent = "CONFERMA?";
      setTimeout(() => ($("#yFactory").textContent = t("poly.factory")), 2500);
      return;
    }
    yFacArm = 0;
    $("#yFactory").textContent = t("poly.factory");
    delete polyState.user[polyState.cur];
    loadPolyProgram(polyState.cur);
    toast(t("msg.factorySoundRestored"));
  };
  $("#yPrev").onclick = () => loadPolyProgram(polyState.cur - 1);
  $("#yNext").onclick = () => loadPolyProgram(polyState.cur + 1);
}
