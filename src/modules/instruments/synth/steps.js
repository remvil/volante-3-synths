// ------------------------------------------------------------------------------------------------
// The 8 sequencer steps on screen (renderPads, highlightStep) and the RND, CLR and DEF buttons.
// ------------------------------------------------------------------------------------------------

import { createHook } from "../../core/hooks.js";
import { initAudio } from "../../audio/engine.js";
import { clone, noteName } from "../../core/util.js";
import { DEFAULT_STEPS } from "./defaults.js";
import { playing } from "./sequencer.js";
import { rec, sel, seqSettings, setSel, setSteps, steps, tool, transpose } from "./state.js";
import { now, releaseVoice, startVoice } from "./voice.js";
import { $ } from "../../ui/dom.js";

export const pads = [];

const renderPadsHook = createHook(),
  highlightStepHook = createHook();

/** Draws the 8 steps; then the after-hooks (instruments/synth/banks.js: row of steps). */
export function renderPads() {
  drawPads();
  renderPadsHook.run();
}

/** Draws the 8 sequencer steps: note, accent, slide, selected, current, out of length. */
function drawPads() {
  pads.forEach((p, i) => {
    const s = steps[i];
    p.className =
      "pad" +
      (s.on ? "" : " off") +
      (i === sel && (rec || tool === "sel") ? " sel" : "") +
      (i >= seqSettings.len ? " out" : "") +
      (i === curStep ? " cur" : "");
    p.innerHTML =
      '<i class="pl"></i><b>' +
      (s.on ? noteName(s.n) : "—") +
      "</b><em>" +
      (s.acc ? "●" : "") +
      (s.sl ? " ⌒" : "") +
      "</em>";
  });
}

export let curStep = -1;

/** Lights step i while it plays (-1: none); then the after-hooks (instruments/synth/banks.js: row of steps). */
export function highlightStep(i) {
  lightStep(i);
  highlightStepHook.run(i);
}

function lightStep(i) {
  if (i === curStep) return;
  curStep = i;
  pads.forEach((p, k) => p.classList.toggle("cur", k === i));
}

export const MINOR = [0, 3, 5, 7, 10, 12, 15];

/** Calls fn after the steps are drawn. */
export const afterRenderPads = (fn) => renderPadsHook.add(fn);

/** Calls fn(i) after step i is lit. */
export const afterHighlightStep = (fn) => highlightStepHook.add(fn);

/** At start: builds the 8 steps (tap to edit with the chosen tool) and wires RND, CLR and DEF. */
export function init() {
  for (let i = 0; i < 8; i++) {
    const p = document.createElement("button");
    p.className = "pad";
    $("#pads").appendChild(p);
    pads.push(p);
    p.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      initAudio();
      const s = steps[i];
      if (tool === "sel") {
        setSel(i);
        if (!rec && !playing && s.on) {
          startVoice(s.n + transpose, now(), { acc: s.acc });
          releaseVoice(s.n + transpose, now() + 0.2);
        }
      } else if (tool === "on") s.on = s.on ? 0 : 1;
      else if (tool === "acc") s.acc = s.acc ? 0 : 1;
      else if (tool === "sl") s.sl = s.sl ? 0 : 1;
      renderPads();
    });
  }
  $("#rnd").onclick = () => {
    const root = steps[0].n;
    steps.forEach((s, i) => {
      s.n =
        i === 0
          ? root
          : root + MINOR[Math.floor(Math.random() * MINOR.length)] - (Math.random() < 0.25 ? 12 : 0);
      s.on = i === 0 || Math.random() > 0.2 ? 1 : 0;
      s.acc = Math.random() < 0.25 ? 1 : 0;
      s.sl = Math.random() < 0.15 ? 1 : 0;
    });
    renderPads();
  };
  $("#clr").onclick = () => {
    steps.forEach((s) => {
      s.on = 0;
      s.acc = 0;
      s.sl = 0;
    });
    renderPads();
  };
  $("#def").onclick = () => {
    setSteps(clone(DEFAULT_STEPS));
    renderPads();
  };
}
