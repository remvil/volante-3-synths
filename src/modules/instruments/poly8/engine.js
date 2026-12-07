// ------------------------------------------------------------------------------------------------
// Poli 8 state ("v3poly"), the AudioWorklet engine (polyNode, see src/audio/poli8-worklet.js),
// loading programs and the LCD.
// ------------------------------------------------------------------------------------------------

import { audioCtx, comp, delay, fxRack, initAudio } from "../../audio/engine.js";
import { readJSON, writeJSON } from "../../core/storage.js";
import { POLY_DEFAULTS } from "./defaults.js";
import { POLY_FACTORY_PROGRAMS } from "./factory-programs.js";
import { yDown } from "./keyboard.js";
import { renderPolyPrograms, setPolyBank } from "./programs.js";
import { refreshSlDisplay } from "../../midi/sl-mk3.js";
import { $, renders } from "../../ui/dom.js";
import { toast } from "../../ui/toast.js";

export let polyState = { cur: 0, user: {} };

export let savePolyStateTimer;

/** Saves the Poli 8 state ("v3poly") 300 ms after the last change. */
export const savePolyState = () => {
  clearTimeout(savePolyStateTimer);
  savePolyStateTimer = setTimeout(() => {
    try {
      writeJSON("v3poly", polyState);
    } catch (_) {}
  }, 300);
};

/**
 * Parameters of Poli 8 program i (0–39): defaults, factory program, then the user's version if
 * saved.
 */
export const polyProgramParams = (i) =>
  Object.assign({}, POLY_DEFAULTS, POLY_FACTORY_PROGRAMS[i][1], polyState.user[i] ? polyState.user[i].p : {});

/** Name of Poli 8 program i: the user's one if saved, otherwise the factory one. */
export const polyProgramName = (i) => (polyState.user[i] ? polyState.user[i].n : POLY_FACTORY_PROGRAMS[i][0]);

/** Bank and number of Poli 8 program i, like "2·5". */
export const polyProgramLabel = (i) => Math.floor(i / 8) + 1 + "·" + ((i % 8) + 1);

export let yEdited = !!polyState.edit;

export let polyParams;

export let polyNode = null,
  polyOutput = null,
  polyEcho = null;

/**
 * Starts the Poli 8 engine (AudioWorklet from src/audio/poli8-worklet.js) the first time it is
 * needed.
 */
export async function polyInit() {
  if (polyNode || polyInit.busy) return;
  polyInit.busy = true;
  initAudio();
  try {
    if (!audioCtx.audioWorklet) throw new Error("no worklet");
    const src = document.getElementById("polyWorkletSrc").textContent;
    const tries = [
      () => URL.createObjectURL(new Blob([src], { type: "application/javascript" })),
      () => "data:application/javascript;base64," + btoa(unescape(encodeURIComponent(src))),
      () => "poly-worklet.js",
    ];
    let ok = false,
      err;
    for (const t of tries) {
      try {
        await audioCtx.audioWorklet.addModule(t());
        ok = true;
        break;
      } catch (e) {
        err = e;
      }
    }
    if (!ok) throw err;
    polyNode = new AudioWorkletNode(audioCtx, "volante-poly", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    polyOutput = audioCtx.createGain();
    polyEcho = audioCtx.createGain();
    polyNode.connect(polyOutput);
    polyOutput.connect(fxRack ? fxRack.strip("poly").input : comp);
    polyOutput.connect(polyEcho);
    polyEcho.connect(delay);
    sendPolyParams();
  } catch (e) {
    console.warn(e);
    toast("Il polifonico non può partire in questo browser", 4500);
  }
  polyInit.busy = false;
}

/**
 * Sends the current Poli 8 parameters (polyParams) to the engine, to the output and to the effects
 * strip.
 */
export function sendPolyParams() {
  if (!polyNode) return;
  polyNode.port.postMessage({ t: "p", p: Object.assign({}, polyParams) });
  const t = audioCtx.currentTime;
  polyOutput.gain.setTargetAtTime(polyParams.vol, t, 0.02);
  polyEcho.gain.setTargetAtTime(0, t, 0.02); // old tape echo, deprecated
  if (fxRack) fxRack.strip("poly").apply(polyParams);
}

/** After a Poli 8 control moves: sends, marks the program as edited (MOD) and saves. */
export function onPolyParamsChanged() {
  sendPolyParams();
  yEdited = true;
  polyState.edit = Object.assign({}, polyParams);
  savePolyState();
  renderPolyLcd();
}

/**
 * Loads Poli 8 program i (0–39, wraps around): stops the notes, redraws everything, updates the SL
 * display.
 */
export function loadPolyProgram(i) {
  polyState.cur = ((i % 40) + 40) % 40;
  setPolyBank(Math.floor(polyState.cur / 8));
  polyParams = polyProgramParams(polyState.cur);
  yEdited = false;
  delete polyState.edit;
  savePolyState();
  if (polyNode) polyNode.port.postMessage({ t: "panic" });
  yDown.clear();
  document.querySelectorAll("#ykbd .down").forEach((k) => k.classList.remove("down"));
  renders.forEach((f) => f());
  sendPolyParams();
  renderPolyLcd();
  renderPolyPrograms();
  refreshSlDisplay(true);
}

/** Writes number, name, MOD and UNI of the current program on the Poli 8 LCD. */
export function renderPolyLcd() {
  $("#ylA").textContent = polyProgramLabel(polyState.cur);
  $("#ylB").textContent = polyProgramName(polyState.cur);
  $("#ylC").textContent = [yEdited ? "MOD" : "", polyParams.uni ? "UNI" : ""].filter(Boolean).join(" · ");
}

/** Sets polyParams from another module. */
export function setPolyParams(value) {
  return (polyParams = value);
}

/** Sets yEdited from another module. */
export function setYEdited(value) {
  return (yEdited = value);
}

/** At start: loads the saved Poli 8 state and the parameters of the current program. */
export function init() {
  try {
    const s = readJSON("v3poly", null);
    if (s && typeof s.cur === "number") polyState = Object.assign({ cur: 0, user: {} }, s);
  } catch (_) {}
  polyParams = polyState.edit
    ? Object.assign({}, POLY_DEFAULTS, polyState.edit)
    : polyProgramParams(polyState.cur);
}
