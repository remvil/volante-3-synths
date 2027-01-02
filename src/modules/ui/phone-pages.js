// ------------------------------------------------------------------------------------------------
// Pages of controls of the phone demo view: tabs and a sideways swipe move between them. Every
// control is a second view of one of the full app.
// ------------------------------------------------------------------------------------------------

import { mirrorKnob } from "../components/knob.js";
import { t } from "../../i18n/index.js";

const LIVE = [
  ["filt:Taglio:0", "synth.cutoff"],
  ["filt:Enfasi:0", "synth.emphasis"],
  ["aenv:Attacco:0", "synth.attack"],
  ["aenv:Rilascio:0", "synth.release"],
  ["perf:Glide:0", null, "Glide"],
  ["echo:R-ECHO:0", null, "R-ECHO"],
];

const FILTER = [
  ["filt:Taglio:0", "synth.cutoff"],
  ["filt:Enfasi:0", "synth.emphasis"],
  ["filt:Drive:0", null, "Drive"],
  ["filt:Inviluppo:0", "synth.envelope"],
  ["filt:Tastiera:0", "synth.keyboard"],
];

// attack, decay, sustain, release of an envelope ("fenv" or "aenv")
const adsr = (env) => [
  [env + ":Attacco:0", "synth.attack"],
  [env + ":Decad.:0", "synth.decay"],
  [env + ":Sostegno:0", "synth.sustain"],
  [env + ":Rilascio:0", "synth.release"],
];

const add = (parent, tag, cls, text) => {
  const el = parent.appendChild(document.createElement(tag));
  el.className = cls;
  if (text) el.textContent = text;
  return el;
};

const knobs = (page, list) =>
  list.forEach(([id, key, label]) => mirrorKnob(page, id, key ? t(key) : label));

// a button that presses `source` and shows it as on when `source` is
function mirrorButton(parent, source, cls) {
  const b = add(parent, "button", cls);
  b.innerHTML = source.innerHTML;
  if (source.title) b.setAttribute("aria-label", source.title);
  if (source.dataset.v) b.dataset.v = source.dataset.v;
  b.onclick = () => source.click();
  const render = () => b.classList.toggle("on", source.classList.contains("on"));
  new MutationObserver(render).observe(source, { attributes: true, attributeFilter: ["class"] });
  render();
}

function oscillator(page, i) {
  const row = document.querySelectorAll("#oscs .oscrow")[i];
  // on a computer the app moves the switches to the mixer, so they are not looked for in the row
  mirrorButton(page, document.querySelectorAll(".rocker")[i], "pdRocker");
  const waves = add(page, "div", "pdWaves");
  row.querySelectorAll(".seg button").forEach((b) => mirrorButton(waves, b, ""));
  knobs(page, [
    ["oscs:Piedi:" + i, "synth.range"],
    ["oscs:Intonaz.:" + i, "synth.tune"],
    ["oscs:Livello:" + i, "synth.level"],
  ]);
}

function envelopes(page) {
  page.classList.add("pdAdsr");
  add(page, "span", "pdCap", t("synth.filter"));
  knobs(page, adsr("fenv"));
  add(page, "span", "pdCap", "Volume");
  knobs(page, adsr("aenv"));
}

/** Builds the tabs and the pages in `box`; the full app panel must be built already. */
export function pager(box) {
  const tabs = add(box, "div", "pdTabs");
  const pages = [
    ["LIVE", (page) => knobs(page, LIVE)],
    ["OSC 1", (page) => oscillator(page, 0)],
    ["OSC 2", (page) => oscillator(page, 1)],
    ["OSC 3", (page) => oscillator(page, 2)],
    [t("synth.filter"), (page) => knobs(page, FILTER)],
    ["ADSR", envelopes],
  ].map(([name, build]) => {
    const page = add(box, "div", "pdPage");
    build(page);
    return { page, tab: add(tabs, "button", "", name) };
  });

  let current = 0;
  const show = (i) => {
    current = Math.max(0, Math.min(pages.length - 1, i));
    pages.forEach(({ page, tab }, k) => {
      page.classList.toggle("on", k === current);
      tab.classList.toggle("on", k === current);
    });
  };
  pages.forEach(({ tab }, i) => (tab.onclick = () => show(i)));

  // swipe on the controls only, so that sliding on the keys is left alone
  pages.forEach(({ page }) => {
    let from = null;
    page.addEventListener("pointerdown", (e) => (from = { x: e.clientX, y: e.clientY }), true);
    page.addEventListener(
      "pointerup",
      (e) => {
        if (!from) return;
        const dx = e.clientX - from.x;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(e.clientY - from.y))
          show(current + (dx < 0 ? 1 : -1));
        from = null;
      },
      true,
    );
  });
  show(0);
}
