// ------------------------------------------------------------------------------------------------
// Drumpad PROGRAMS view: list, load, rename, duplicate, clear, previous and next.
// ------------------------------------------------------------------------------------------------

import { clone } from "../../core/util.js";
import { padStopAll } from "./audio.js";
import { renderPad, setProg, setView } from "./edit.js";
import { lcdMsg } from "./pads.js";
import {
  drumPrograms,
  hasSound,
  newProg,
  progSel,
  renaming,
  saveDrumPrograms,
  setProgSel,
  setRenaming,
  view,
} from "./programs.js";
import { padBufferKey, padBuffers, sampleDbDelete, sampleDbGet, sampleDbPut } from "./samples.js";
import { $ } from "../../ui/dom.js";
import { t } from "../../../i18n/index.js";

/** Short description of program pr for the list: how many pads have a sound, or VUOTO. */
export function progInfo(pr) {
  const n = pr.pads.filter(hasSound).length;
  return n ? n + " PAD" : "VUOTO";
}

/** Draws the list of the 10 drumpad programs, with the selected and the loaded one. */
export function renderProgs() {
  const L = $("#plist");
  L.innerHTML = "";
  drumPrograms.progs.forEach((pr, i) => {
    const b = document.createElement("button");
    b.className = "prow" + (i === progSel ? " sel" : "");
    b.innerHTML =
      '<span class="n">' +
      String(i + 1).padStart(2, "0") +
      '</span><span class="nm"></span><span class="inf"></span>';
    b.querySelector(".inf").textContent = (i === drumPrograms.cur ? "▶ " : "") + progInfo(pr);
    if (renaming && i === progSel) {
      const inp = document.createElement("input");
      inp.maxLength = 12;
      inp.value = pr.name;
      b.querySelector(".nm").replaceWith(inp);
      const done = () => {
        if (!renaming) return;
        setRenaming(false);
        pr.name = (inp.value.trim() || pr.name).toUpperCase().slice(0, 12);
        saveDrumPrograms();
        renderPad();
      };
      inp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") done();
        e.stopPropagation();
      });
      inp.addEventListener("blur", done);
      setTimeout(() => inp.focus(), 0);
    } else b.querySelector(".nm").textContent = pr.name;
    b.onclick = () => {
      if (renaming) return;
      setProgSel(i);
      renderProgs();
    };
    L.appendChild(b);
  });
}

export let clearArmedAt = 0;

/** At start: wires the buttons of the PROGRAMMI view (load, rename, duplicate, clear) and ◀ ▶. */
export function init() {
  $("#prLoad").onclick = () => {
    setProg(progSel);
    setView("play");
  };
  $("#prRen").onclick = () => {
    setRenaming(true);
    renderProgs();
  };
  $("#prDup").onclick = async () => {
    const dst = drumPrograms.progs.findIndex((pr, i) => i !== progSel && !pr.pads.some(hasSound));
    if (dst < 0) {
      lcdMsg("NESSUN PROGRAMMA LIBERO");
      return;
    }
    const src = drumPrograms.progs[progSel],
      cp = clone(src);
    cp.name = (src.name + " 2").slice(0, 12);
    drumPrograms.progs[dst] = cp;
    for (let i = 0; i < 8; i++) {
      if (src.pads[i].file && !src.pads[i].demo) {
        const d = await sampleDbGet(padBufferKey(progSel, i));
        if (d) await sampleDbPut(padBufferKey(dst, i), d);
        if (padBuffers[padBufferKey(progSel, i)])
          padBuffers[padBufferKey(dst, i)] = padBuffers[padBufferKey(progSel, i)];
      }
    }
    setProgSel(dst);
    saveDrumPrograms();
    lcdMsg("COPIATO IN P" + String(dst + 1).padStart(2, "0"));
    renderPad();
  };
  $("#prClr").onclick = () => {
    if (Date.now() - clearArmedAt > 2500) {
      clearArmedAt = Date.now();
      $("#prClr").textContent = "CONFERMA?";
      setTimeout(() => ($("#prClr").textContent = t("pad.empty")), 2500);
      return;
    }
    clearArmedAt = 0;
    $("#prClr").textContent = t("pad.empty");
    if (progSel === drumPrograms.cur) padStopAll();
    for (let i = 0; i < 8; i++) {
      delete padBuffers[padBufferKey(progSel, i)];
      sampleDbDelete(padBufferKey(progSel, i));
    }
    drumPrograms.progs[progSel] = newProg(progSel);
    saveDrumPrograms();
    lcdMsg("P" + String(progSel + 1).padStart(2, "0") + " SVUOTATO");
    renderPad();
  };
  // pulsanti principali
  $("#pPrev").onclick = () => setProg((drumPrograms.cur + 9) % 10);
  $("#pNext").onclick = () => setProg((drumPrograms.cur + 1) % 10);
  $("#pEdit").onclick = () => setView("edit");
  $("#lcdBtn").onclick = () => {
    if (view === "progs") setView("play");
    else setView("progs");
  };
  $("#pDone").onclick = () => setView("play");
  $("#pClose").onclick = () => setView("play");
  $("#pStop").onclick = padStopAll;
}
