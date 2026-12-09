// ------------------------------------------------------------------------------------------------
// Drumpad effects panel: filter, drive, echo, reverb.
// ------------------------------------------------------------------------------------------------

import { knob } from "../../components/knob.js";
import { seg } from "../../components/segmented.js";
import { formatHz, formatPercent, formatTime } from "../../core/util.js";
import { applyPadFx } from "./audio.js";
import { setView } from "./edit.js";
import { PAD_FX_DEFAULTS, drumPrograms, saveDrumPrograms } from "./programs.js";
import { renderScenes } from "./scenes.js";
import { $, renders } from "../../ui/dom.js";
import { t } from "../../../i18n/index.js";

/** Lights the ON switch of the drumpad effects (set at start). */
export let renderPadFxSwitch = () => {};

/** Adds a knob for drumPrograms.fx[key] to the effects view; moving it leaves the scene. */
export const addPadFxKnob = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => drumPrograms.fx[key],
        set: (v) => {
          drumPrograms.fx[key] = v;
        },
        def: PAD_FX_DEFAULTS[key],
        after: () => {
          applyPadFx(key === "rdec" || key === "rtone" ? "d" : false);
          if (drumPrograms.fx.scene) {
            drumPrograms.fx.scene = null;
            renderScenes();
          }
          saveDrumPrograms();
        },
      },
      o,
    ),
  );

/**
 * At start: builds the drumpad effects view: filter type, knobs of filter, echo and reverb, ON
 * switch.
 */
export function init() {
  seg(
    $("#fxType"),
    [
      ["lowpass", "LP"],
      ["highpass", "HP"],
      ["bandpass", "BP"],
    ],
    () => drumPrograms.fx.ftype,
    (v) => {
      drumPrograms.fx.ftype = v;
      drumPrograms.fx.fcut = v === "lowpass" ? 20000 : v === "highpass" ? 30 : 1200;
      applyPadFx();
      saveDrumPrograms();
      renders.forEach((f) => f());
    },
  );
  addPadFxKnob("#fxF", t("synth.cutoff"), "fcut", { min: 30, max: 20000, exp: 1, fmt: formatHz });
  addPadFxKnob("#fxF", t("synth.emphasis"), "fres", { min: 0.3, max: 18, pow: 2, fmt: (v) => v.toFixed(1) });
  addPadFxKnob("#fxF", "Drive", "drive", { min: 0, max: 1, pow: 2, fmt: formatPercent });
  addPadFxKnob("#fxE", "Mix", "emix", { min: 0, max: 1, fmt: formatPercent });
  addPadFxKnob("#fxE", "Tempo", "etime", { min: 0.04, max: 1.2, fmt: formatTime });
  addPadFxKnob("#fxE", t("synth.repeats"), "efb", { min: 0, max: 0.9, fmt: formatPercent });
  addPadFxKnob("#fxR", "Mix", "rmix", { min: 0, max: 1, fmt: formatPercent });
  addPadFxKnob("#fxR", t("pad.time"), "rdec", { min: 0.3, max: 8, pow: 2, fmt: (v) => v.toFixed(1) + "s" });
  addPadFxKnob("#fxR", t("pad.tone"), "rtone", { min: 800, max: 14000, exp: 1, fmt: formatHz });
  addPadFxKnob("#fxR", "Pre-del.", "rpre", { min: 0, max: 0.25, fmt: formatTime });
  renderPadFxSwitch = () => {
    $("#fxOn").classList.toggle("on", !!drumPrograms.fx.on);
    $("#fxOn").textContent = drumPrograms.fx.on ? t("pad.effectsOn") : "EFFETTI OFF";
  };
  $("#fxOn").onclick = () => {
    drumPrograms.fx.on = drumPrograms.fx.on ? 0 : 1;
    applyPadFx();
    saveDrumPrograms();
    renderPadFxSwitch();
  };
  renderPadFxSwitch();
  $("#pFx").onclick = () => setView("fx");
}
