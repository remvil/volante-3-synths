// ------------------------------------------------------------------------------------------------
// Poli 8 programs and banks: list, save, save to, factory reset, previous and next.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { initAudio } from "../../audio/engine.js";
import {
  POLY_BANK_COUNT,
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
import { $ } from "../../ui/dom.js";
import { toast } from "../../ui/toast.js";
import { t, tName } from "../../../i18n/index.js";

export let yProgOps;

export let polySaveToMode = false,
  yFacArm = 0;

/** Names of the Poli 8 banks: CLASSICI 1–5, then I MIEI SUONI, I MIEI SUONI 2… */
export const polyBankNames = () =>
  Array.from({ length: POLY_BANK_COUNT }, (_, k) =>
    k < POLY_FACTORY_BANKS
      ? t("fmt.classicsBank", k + 1)
      : k === POLY_FACTORY_BANKS
        ? t("poly.myBank")
        : t("fmt.myBankN", k - POLY_FACTORY_BANKS + 1),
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
        polySaveToMode = false;
        $("#ySaveTo").classList.remove("on");
        storePolyProgram(i);
        return;
      }
      loadPolyProgram(i);
    };
    g.appendChild(b);
  }
  const nm = $("#yName");
  if (document.activeElement !== nm && !polySaveToMode) nm.value = polyProgramName(polyState.cur);
}

/** Saves the current sound as Poli 8 program i, with the name typed in the box. */
export function storePolyProgram(i) {
  const n = ($("#yName").value.trim() || polyProgramName(polyState.cur)).toUpperCase().slice(0, 14);
  polyState.user[i] = { n, p: Object.assign({}, polyParams) };
  polyState.cur = i;
  setYEdited(false);
  delete polyState.edit;
  savePolyState();
  renderPolyLcd();
  renderPolyPrograms();
  toast(t("fmt.programSaved", polyProgramLabel(i), n));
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
  yProgOps = {
    name: (i) => polyProgramName(i),
    bankName: (k) => polyBankNames()[k],
    swap(i, j) {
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
