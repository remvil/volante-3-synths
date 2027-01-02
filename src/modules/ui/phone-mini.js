// ------------------------------------------------------------------------------------------------
// The MINI in the phone demo view: what drives it and its pages of controls.
// ------------------------------------------------------------------------------------------------

import { afterRenderMonoBanks, vProgName0 } from "../instruments/synth/banks.js";
import { afterMarkKey } from "../instruments/synth/keyboard.js";
import { heldNotes, keyOff, keyOn } from "../instruments/synth/notes.js";
import { octaveShift } from "../instruments/synth/state.js";
import { add, knobs, mirrorButton } from "./phone-pages.js";
import { t } from "../../i18n/index.js";

// attack, decay, sustain, release of an envelope
const adsr = (env) => ["Attacco", "Decad.", "Sostegno", "Rilascio"].map((k) => env + ":" + k + ":0");

function oscillator(page, i) {
  const row = document.querySelectorAll("#oscs .oscrow")[i];
  // on a computer the app moves the switches to the mixer, so they are not looked for in the row
  mirrorButton(page, document.querySelectorAll(".rocker")[i], "pdSwitch");
  const waves = add(page, "div", "pdWaves");
  row.querySelectorAll(".seg button").forEach((b) => mirrorButton(waves, b, ""));
  knobs(page, ["oscs:Piedi:" + i, "oscs:Intonaz.:" + i, "oscs:Livello:" + i]);
}

function envelopes(page) {
  page.classList.add("pdAdsr");
  add(page, "span", "pdCap", t("synth.filter"));
  knobs(page, adsr("fenv"));
  add(page, "span", "pdCap", "Volume");
  knobs(page, adsr("aenv"));
}

export const MINI = {
  screen: 0,
  name: "MINI",
  prev: "#sPrev",
  next: "#sNext",
  octaveDown: "#octDn",
  octaveUp: "#octUp",
  toggles: [["HOLD", "#hold"]],
  lowest: () => 48 + octaveShift * 12,
  on: keyOn,
  off: keyOff,
  held: () => heldNotes,
  afterMark: (fn) => afterMarkKey(fn),
  soundName: () => (vProgName0 ? vProgName0() : ""),
  afterSound: (fn) => afterRenderMonoBanks(fn),
  pages: () => [
    [
      "LIVE",
      (page) =>
        knobs(page, [
          "filt:Taglio:0",
          "filt:Enfasi:0",
          "aenv:Attacco:0",
          "aenv:Rilascio:0",
          "perf:Glide:0",
          "echo:R-ECHO:0",
        ]),
    ],
    ["OSC 1", (page) => oscillator(page, 0)],
    ["OSC 2", (page) => oscillator(page, 1)],
    ["OSC 3", (page) => oscillator(page, 2)],
    [
      t("synth.filter"),
      (page) =>
        knobs(
          page,
          ["Taglio", "Enfasi", "Drive", "Inviluppo", "Tastiera"].map((k) => "filt:" + k + ":0"),
        ),
    ],
    ["ADSR", envelopes],
  ],
};
