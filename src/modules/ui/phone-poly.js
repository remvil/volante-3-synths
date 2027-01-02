// ------------------------------------------------------------------------------------------------
// The Poli 8 in the phone demo view: what drives it and its pages of controls.
// ------------------------------------------------------------------------------------------------

import { afterMarkPolyKey, polyKey, yDown, yOct } from "../instruments/poly8/keyboard.js";
import { yKbdSeg } from "../instruments/poly8/panel.js";
import { add, knobs, mirrorButton } from "./phone-pages.js";
import { $ } from "./dom.js";
import { t } from "../../i18n/index.js";

const ids = (section, names) => names.map((k) => section + ":" + k + ":0");
const adsr = (env) => ids(env, ["Attacco", "Decad.", "Sostegno", "Rilascio"]);

// the on/off switches of polyParams[key], found by key because the panel styles move them around
function switches(page, keys) {
  const box = add(page, "div", "pdSwitches");
  keys.forEach((k) => mirrorButton(box, document.querySelector('.ytog[data-yk="' + k + '"]'), "pdSwitch"));
}

const oscillator = (section, knobNames, switchKeys) => (page) => {
  knobs(page, ids(section, knobNames));
  switches(page, switchKeys);
};

function filter(page) {
  knobs(page, [...ids("pmix", ["Osc A", "Osc B", "Rumore"]), ...ids("pvcf", ["Taglio", "Risonanza", "Inviluppo"])]);
  const box = add(page, "div", "pdColumn");
  yKbdSeg.querySelectorAll("button").forEach((b) => mirrorButton(box, b, "pdSwitch"));
  box.setAttribute("aria-label", t("poly.keyboard"));
}

function envelopes(page) {
  page.classList.add("pdAdsr");
  add(page, "span", "pdCap", t("synth.filter"));
  knobs(page, adsr("pfe"));
  add(page, "span", "pdCap", "Volume");
  knobs(page, adsr("pae"));
}

export const POLI = {
  screen: 2,
  name: "POLI",
  prev: "#yPrev",
  next: "#yNext",
  octaveDown: "#yOctDn",
  octaveUp: "#yOctUp",
  toggles: [
    ["HOLD", "#yHold"],
    ["UNI", "#yUni"],
  ],
  lowest: () => 48 + yOct * 12,
  on: (n) => polyKey(n, true),
  off: (n) => polyKey(n, false),
  held: () => yDown,
  afterMark: (fn) => afterMarkPolyKey(fn),
  soundName: () => $("#ylA").textContent + "  " + $("#ylB").textContent.toUpperCase(),
  afterSound: (fn) => new MutationObserver(fn).observe($("#ylcd"), { subtree: true, childList: true }),
  pages: () => [
    [
      "LIVE",
      (page) => {
        page.classList.add("pdAdsr");
        knobs(
          page,
          ids("ylive", ["Taglio", "Risonanza", "Inviluppo", "Poly-Mod", "Freq B", "PW A", "LFO vel.", "Glide"]),
        );
      },
    ],
    ["OSC A", oscillator("poA", ["Freq", "Fine", "PW"], ["aSaw", "aTri", "aPulse", "aSync"])],
    ["OSC B", oscillator("poB", ["Freq", "Fine", "PW"], ["bSaw", "bTri", "bPulse", "bLo", "bKbd"])],
    [t("synth.filter"), filter],
    ["ADSR", envelopes],
    ["POLY-MOD", oscillator("ppm", ["Inv. filtro", "Osc B"], ["pmFA", "pmPW", "pmFl"])],
    [
      "LFO",
      oscillator(
        "plfo",
        ["Velocità", "Quantità", "Rumore"],
        ["lSaw", "lTri", "lSq", "lFl", "lFA", "lFB", "lPWA", "lPWB"],
      ),
    ],
  ],
};
