// ------------------------------------------------------------------------------------------------
// Drumpad effect scenes and the fade between them.
// ------------------------------------------------------------------------------------------------

import { audioCtx, holdParamAt, initAudio } from "../../audio/engine.js";
import { clone } from "../../core/util.js";
import { applyPadFx, padStop, padStopAll, padVoices } from "./audio.js";
import { renderPadFxSwitch } from "./effects.js";
import { lcdMsg } from "./pads.js";
import { PAD_SCENE_DEFAULTS, curProg, drumPrograms, padBus, saveDrumPrograms } from "./programs.js";
import { $, renders } from "../../ui/dom.js";
import { toast } from "../../ui/toast.js";
import { t, tName } from "../../../i18n/index.js";

export const sceneEls = {};

/** Lights the button of the active effect scene. */
export function renderScenes() {
  Object.entries(sceneEls).forEach(([n, b]) => b.classList.toggle("on", drumPrograms.fx.scene === n));
}

/** Applies effect scene n to the drumpad; quiet does not show it on the LCD. */
export function applyScene(n, quiet) {
  const sc = drumPrograms.scenes[n];
  if (!sc) return;
  const ir = sc.rdec !== drumPrograms.fx.rdec || sc.rtone !== drumPrograms.fx.rtone;
  Object.assign(drumPrograms.fx, clone(sc), { scene: n, on: 1 });
  curProg().scene = n;
  applyPadFx.slow = true;
  applyPadFx(ir ? "d" : false);
  renders.forEach((f) => f());
  renderPadFxSwitch();
  renderScenes();
  saveDrumPrograms();
  if (!quiet) lcdMsg("SCENA " + n);
}

// --- sfuma ---
export let sceneFadeTimer = null;

/** Stops a fade in progress and puts the drumpad volume back. */
export function fadeCancel() {
  if (!sceneFadeTimer) return;
  clearTimeout(sceneFadeTimer);
  sceneFadeTimer = null;
  $("#pFade").classList.remove("on");
  if (audioCtx) {
    holdParamAt(padBus.gain, audioCtx.currentTime);
    padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime, 0.02);
  }
}

/** At start: builds the scene buttons (tap to recall, hold to store) and the FADE button. */
export function init() {
  Object.keys(PAD_SCENE_DEFAULTS).forEach((n) => {
    const b = document.createElement("button");
    b.className = "btn";
    b.textContent = tName(n);
    sceneEls[n] = b;
    $("#sceneBtns").appendChild(b);
    let lp,
      long = false;
    b.addEventListener("pointerdown", () => {
      long = false;
      lp = setTimeout(() => {
        long = true;
        const c = clone(drumPrograms.fx);
        delete c.scene;
        delete c.on;
        drumPrograms.scenes[n] = c;
        drumPrograms.fx.scene = n;
        renderScenes();
        saveDrumPrograms();
        toast(t("fmt.sceneSaved", tName(n)));
      }, 800);
    });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
      b.addEventListener(ev, () => clearTimeout(lp)),
    );
    b.addEventListener("click", () => {
      if (long) return;
      initAudio();
      applyScene(n);
    });
    b.addEventListener("contextmenu", (e) => e.preventDefault());
  });
  renderScenes();
  $("#pFade").onclick = () => {
    initAudio();
    if (sceneFadeTimer) {
      fadeCancel();
      padStopAll();
      lcdMsg("STOP");
      return;
    }
    if (!Object.keys(padVoices).length) return;
    const t = audioCtx.currentTime,
      d = 3;
    holdParamAt(padBus.gain, t);
    padBus.gain.linearRampToValueAtTime(0, t + d);
    $("#pFade").classList.add("on");
    lcdMsg("SFUMA…");
    sceneFadeTimer = setTimeout(
      () => {
        sceneFadeTimer = null;
        $("#pFade").classList.remove("on");
        Object.keys(padVoices).forEach((k) => padStop(+k, 0.01));
        padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime + 0.05, 0.02);
      },
      d * 1000 + 30,
    );
  };
}
