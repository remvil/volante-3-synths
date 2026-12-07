// ------------------------------------------------------------------------------------------------
// The 8 pads on screen: drawing, drag to swap, flash, LCD messages.
// ------------------------------------------------------------------------------------------------

import { padRelease, padStop, triggerPad } from "./audio.js";
import { renderPad } from "./edit.js";
import { curProg, drumPrograms, saveDrumPrograms, setLcdHold, setSelectedPad, view } from "./programs.js";
import { padBufferKey, padBuffers, sampleDbDelete, sampleDbGet, sampleDbPut } from "./samples.js";
import { $ } from "../../ui/dom.js";

export const padEls = [];

export let padEl;

// --- trascinare i pad per scambiarli (solo in EDIT) ---
export let dragFrom = -1,
  dragSX = 0,
  dragSY = 0,
  dragOn = false,
  dragTo = -1;

/** Swaps pads a and b of the current program, with their samples in memory and in IndexedDB. */
export async function swapPads(a, b) {
  const pr = curProg(),
    pi = drumPrograms.cur;
  if (pr.pads[a].demo && pr.pads[a].demoIdx == null) pr.pads[a].demoIdx = a;
  if (pr.pads[b].demo && pr.pads[b].demoIdx == null) pr.pads[b].demoIdx = b;
  padStop(a, 0.02);
  padStop(b, 0.02);
  [pr.pads[a], pr.pads[b]] = [pr.pads[b], pr.pads[a]];
  const ka = padBufferKey(pi, a),
    kb = padBufferKey(pi, b),
    ba = padBuffers[ka],
    bb = padBuffers[kb];
  if (bb) padBuffers[ka] = bb;
  else delete padBuffers[ka];
  if (ba) padBuffers[kb] = ba;
  else delete padBuffers[kb];
  setSelectedPad(b);
  saveDrumPrograms();
  renderPad();
  lcdMsg("PAD " + (a + 1) + " ⇄ PAD " + (b + 1));
  const da = await sampleDbGet(ka),
    dbb = await sampleDbGet(kb);
  if (dbb) await sampleDbPut(ka, dbb);
  else await sampleDbDelete(ka);
  if (da) await sampleDbPut(kb, da);
  else await sampleDbDelete(kb);
}

/** Flashes pad i for a moment when it is hit. */
export function flash(i) {
  const b = padEls[i];
  b.classList.add("hit");
  clearTimeout(b._t);
  b._t = setTimeout(() => b.classList.remove("hit"), 110);
}

/** Marks pad i as playing (on) or not. */
export function setOn(i, on) {
  padEls[i].classList.toggle("on", on);
}

/** Shows message t on the third line of the drumpad LCD for 1.8 seconds. */
export function lcdMsg(t) {
  setLcdHold(true);
  $("#lcdC").textContent = t;
  clearTimeout(lcdMsg.t);
  lcdMsg.t = setTimeout(() => {
    setLcdHold(false);
    renderPad();
  }, 1800);
}

/** At start: builds the 8 pads, with hits and drag to swap them. */
export function init() {
  padEl = $("#padScreen");
  for (let i = 0; i < 8; i++) {
    const b = document.createElement("button");
    b.className = "pp";
    b.setAttribute("aria-label", "Pad " + (i + 1));
    b.innerHTML =
      '<span class="ptp"><span class="pn">' +
      (i + 1) +
      '</span><span class="pled"></span><span class="pm"></span></span><span class="plab"></span>';
    $("#pgrid").appendChild(b);
    padEls.push(b);
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      setSelectedPad(i);
      triggerPad(i);
      renderPad();
    });
    const rel = () => padRelease(i);
    b.addEventListener("pointerup", rel);
    b.addEventListener("pointercancel", rel);
  }
  padEls.forEach((b, i) =>
    b.addEventListener("pointerdown", (e) => {
      if (view !== "edit") return;
      dragFrom = i;
      dragSX = e.clientX;
      dragSY = e.clientY;
      dragOn = false;
      dragTo = -1;
    }),
  );
  document.addEventListener("pointermove", (e) => {
    if (dragFrom < 0) return;
    if (!dragOn && Math.hypot(e.clientX - dragSX, e.clientY - dragSY) > 12) {
      dragOn = true;
      padEls[dragFrom].classList.add("drag");
      padStop(dragFrom, 0.05);
    }
    if (!dragOn) return;
    const t = document.elementFromPoint(e.clientX, e.clientY),
      k = t && t.closest && t.closest(".pp"),
      to = k ? padEls.indexOf(k) : -1;
    if (to !== dragTo) {
      padEls.forEach((x) => x.classList.remove("drop"));
      dragTo = to;
      if (to >= 0 && to !== dragFrom) padEls[to].classList.add("drop");
    }
  });
  document.addEventListener("pointerup", () => {
    if (dragFrom < 0) return;
    const a = dragFrom,
      b = dragTo,
      go = dragOn && b >= 0 && b !== a;
    padEls.forEach((x) => x.classList.remove("drag", "drop"));
    dragFrom = -1;
    dragOn = false;
    dragTo = -1;
    if (go) swapPads(a, b);
  });
}
