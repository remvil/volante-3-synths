// ------------------------------------------------------------------------------------------------
// Manopola: il controllo rotondo che si gira trascinando in su o in giù.
//
// Si usa così:
//   knob(contenitore, {
//     label: "TAGLIO",          nome scritto sotto
//     min: 20, max: 20000,      valori possibili
//     exp: true,                scala logaritmica (per frequenze e tempi); pow: n per una curva
//     step: 1,                  arrotonda a multipli (facoltativo)
//     def: 2000,                valore del doppio tocco
//     get: () => valore,        legge il valore attuale
//     set: (v) => {...},        scrive il valore nuovo
//     fmt: (v) => "testo",      come mostrarlo sotto la manopola
//     after: () => {...},       facoltativo: da fare dopo ogni cambio
//   });
//
// Ogni manopola si registra in knobRegistry con un identificatore come
// "filt:Taglio:0" (contenitore : nome : numero). MIDI Learn, pagina LIVE e
// display delle tastiere la ritrovano con quell'identificatore.
//
// Usa dal codice non ancora diviso in moduli: knobRegistry, renders, clamp,
// learnMode, armKnobForLearn, initAudio. Diventeranno import quando anche quelle
// parti saranno moduli.
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import { initAudio } from "../audio/engine.js";
import { learnMode } from "../midi/map.js";
import { armKnobForLearn } from "../midi/learn-arm.js";
import { knobRegistry, renders } from "../ui/dom.js";
import { sourceText } from "../../i18n/index.js";

/**
 * Crea una manopola dentro `parent` e la registra in knobRegistry.
 * @param {HTMLElement} parent contenitore in cui aggiungerla
 * @param {object} o opzioni (vedi sopra)
 */
export function knob(parent, o) {
  const w = document.createElement("div");
  w.className = "knob";
  let ticks = "";
  for (let i = 0; i < 11; i++)
    ticks += '<i class="tk" style="transform:rotate(' + (-135 + 27 * i) + 'deg)"></i>';
  w.innerHTML =
    '<div class="kwrap">' +
    ticks +
    '<div class="dial"><div class="cap"></div><div class="ptr"></div></div></div><div class="kl">' +
    o.label +
    '</div><div class="kv"></div>';
  parent.appendChild(w);
  const wrap = w.firstChild,
    dial = wrap.querySelector(".dial"),
    kv = w.lastChild,
    { min, max } = o,
    pw = o.pow || 1;
  const toN = (v) =>
    o.exp ? Math.log(v / min) / Math.log(max / min) : Math.pow((v - min) / (max - min), 1 / pw);
  const fromN = (n) => {
    let v = o.exp ? min * Math.pow(max / min, n) : min + (max - min) * Math.pow(n, pw);
    return o.step ? Math.round(v / o.step) * o.step : v;
  };
  const render = () => {
    const n = clamp(toN(o.get()), 0, 1);
    dial.style.setProperty("--r", -135 + 270 * n + "deg");
    kv.textContent = o.fmt(o.get());
  };
  let sy,
    sn,
    lastTap = 0;
  wrap.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    initAudio();
    if (learnMode) {
      armKnobForLearn(w.dataset.kid);
      return;
    }
    wrap.setPointerCapture(e.pointerId);
    sy = e.clientY;
    sn = clamp(toN(o.get()), 0, 1);
    w.classList.add("act");
    const tm = performance.now();
    if (tm - lastTap < 300) {
      o.set(o.def);
      render();
      o.after && o.after();
    }
    lastTap = tm;
  });
  wrap.addEventListener("pointermove", (e) => {
    if (!wrap.hasPointerCapture(e.pointerId)) return;
    const sens = e.pointerType === "mouse" ? 180 : 150;
    o.set(fromN(clamp(sn + (sy - e.clientY) / sens, 0, 1)));
    render();
    o.after && o.after();
  });
  const end = () => w.classList.remove("act");
  wrap.addEventListener("pointerup", end);
  wrap.addEventListener("pointercancel", end);
  // the id uses the Italian label in every language: it is saved in the MIDI links and in LIVE
  const kb = ((parent.id ? parent : parent.closest("[id]")) || { id: "x" }).id + ":" + sourceText(o.label);
  let kid = kb + ":0",
    kd = 0;
  while (knobRegistry[kid]) kid = kb + ":" + ++kd;
  w.dataset.kid = kid;
  knobRegistry[kid] = { o, toN, fromN, render, w };
  renders.push(render);
  render();
  return render;
}
