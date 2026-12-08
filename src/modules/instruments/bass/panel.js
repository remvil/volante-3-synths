// ------------------------------------------------------------------------------------------------
// Bass panel: knobs, preset list, keyboard, octave, wheel and default CC.
// ------------------------------------------------------------------------------------------------

import { audioCtx, initAudio } from "../../audio/engine.js";
import { keyboard } from "../../components/keyboard.js";
import { knob } from "../../components/knob.js";
import { wheel } from "../../components/wheel.js";
import { formatHz, formatPercent, formatTime } from "../../core/util.js";
import {
  bassEngine,
  bassKey,
  bassNotesDown,
  bassParams,
  bassRelease,
  bassState,
  loadBassPreset,
  onBassParamsChanged,
  renderBassLcd,
} from "./engine.js";
import { BASS_DEFAULTS, BASS_PRESETS } from "./presets.js";
import { regWheel } from "../synth/wheels.js";
import { $ } from "../../ui/dom.js";
import { t } from "../../../i18n/index.js";

/** Adds a knob for bassParams[key] to the bass panel. */
export const addBassKnob = (label, key, o) =>
  knob(
    $("#bknobs"),
    Object.assign(
      {
        label,
        get: () => bassParams[key],
        set: (v) => {
          bassParams[key] = v;
        },
        def: BASS_DEFAULTS[key],
        after: onBassParamsChanged,
      },
      o,
    ),
  );

/** Draws the list of the 20 bass presets, with the current one lit. */
export function renderBassPresets() {
  const g = $("#bpresets");
  g.innerHTML = "";
  BASS_PRESETS.forEach(([n], i) => {
    const b = document.createElement("button");
    b.className = "bp" + (i === bassState.cur ? " on" : "");
    b.innerHTML = "<i>" + String(i + 1).padStart(2, "0") + "</i>";
    b.appendChild(document.createTextNode(n));
    b.title = n;
    b.onclick = () => {
      initAudio();
      loadBassPreset(i);
    };
    g.appendChild(b);
  });
}

export let bassKeyboardEl;

export let bOct = 0;

/** How many keys the bass keyboard shows on this screen. */
export const bassVisibleKeyCount = () =>
  innerWidth >= 1200 ? 49 : matchMedia("(orientation:landscape)").matches ? 37 : 25;

/** Lowest note of the bass keyboard, with the octave shift. */
export const bassLowestKeyNote = () => 24 + bOct * 12;

export let bassKeyboard;

/** Draws the bass on-screen keyboard. */
export const buildBassKeyboard = () => bassKeyboard.build();

/** Lights or turns off key n of the bass keyboard. */
export const markBassKey = (n, on) => bassKeyboard.mark(n, on);

export let bLastNK;

/** Shows the bass octave and redraws the keyboard. */
export const renderBassOctave = () => {
  $("#bOctV").textContent = (bOct > 0 ? "+" : "") + bOct;
  buildBassKeyboard();
};

export let bassPitchWheel;

// MIDI di base per il basso
export const DEFAULT_CC_BASS = {
  21: "bknobs:Taglio:0",
  22: "bknobs:Risonanza:0",
  23: "bknobs:Inviluppo:0",
  24: "bknobs:Decad.:0",
  25: "bknobs:Glide:0",
  26: "bknobs:Drive:0",
  27: "bknobs:Volume:0",
  7: "bknobs:Volume:0",
};

/** At start: builds the bass panel, the keyboard, the octave buttons and the pitch wheel. */
export function init() {
  addBassKnob(t("synth.cutoff"), "cut", { min: 40, max: 4000, exp: 1, fmt: formatHz });
  addBassKnob(t("poly.resonance"), "res", { min: 0, max: 20, fmt: (v) => v.toFixed(1) });
  addBassKnob(t("synth.envelope"), "env", { min: 0, max: 5, fmt: (v) => t("fmt.octaves", v.toFixed(1)) });
  addBassKnob(t("synth.decay"), "dec", { min: 0.03, max: 2, pow: 2, fmt: formatTime });
  addBassKnob("Glide", "glide", { min: 0, max: 0.5, pow: 2, fmt: formatTime });
  addBassKnob("Drive", "drive", { min: 0, max: 1, fmt: formatPercent });
  addBassKnob("Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
  renderBassPresets();
  renderBassLcd();
  $("#bPrev").onclick = () => loadBassPreset(bassState.cur - 1);
  $("#bNext").onclick = () => loadBassPreset(bassState.cur + 1);
  $("#bStop").onclick = () => {
    bassNotesDown.slice().forEach((n) => markBassKey(n, false));
    bassNotesDown.length = 0;
    if (bassEngine) bassRelease();
  };
  // tastiera: 3 ottave in orizzontale sul telefono, 4 sul computer
  bassKeyboardEl = $("#bkbd");
  bassKeyboard = keyboard(bassKeyboardEl, {
    count: bassVisibleKeyCount,
    lowest: bassLowestKeyNote,
    on: (n) => bassKey(n, true),
    off: (n) => bassKey(n, false),
    held: () => bassNotesDown,
  });
  buildBassKeyboard();
  bLastNK = bassVisibleKeyCount();
  addEventListener("resize", () => {
    const n = bassVisibleKeyCount();
    if (n !== bLastNK) {
      bLastNK = n;
      buildBassKeyboard();
    }
  });
  $("#bOctDn").onclick = () => {
    if (bOct > -1) {
      bOct--;
      renderBassOctave();
    }
  };
  $("#bOctUp").onclick = () => {
    if (bOct < 2) {
      bOct++;
      renderBassOctave();
    }
  };
  bassPitchWheel = wheel($("#bPitchW"), true, (v) => {
    if (bassEngine) bassEngine.bend.offset.setTargetAtTime(v * 200, audioCtx.currentTime, 0.008);
  });
  regWheel("bknobs:Ruota pitch:0", "Ruota pitch", $("#bPitchW"), bassPitchWheel);
}
