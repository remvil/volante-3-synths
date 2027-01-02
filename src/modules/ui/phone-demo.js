// ------------------------------------------------------------------------------------------------
// Phone demo view: on a small touch screen held sideways, the MINI with only what a demo needs.
// It has no sound logic: keys, knobs and buttons drive the controls of the full app.
// The strip of knobs and its pages are in phone-pages.js.
// ------------------------------------------------------------------------------------------------

import { keyboard } from "../components/keyboard.js";
import { pager } from "./phone-pages.js";
import { afterRenderMonoBanks, vProgName0 } from "../instruments/synth/banks.js";
import { afterMarkKey } from "../instruments/synth/keyboard.js";
import { heldNotes, keyOff, keyOn } from "../instruments/synth/notes.js";
import { octaveShift } from "../instruments/synth/state.js";
import { $ } from "./dom.js";
import { afterScreenChange, currentScreen } from "./screens.js";
import { t } from "../../i18n/index.js";

const SMALL = "(pointer: coarse) and (orientation: landscape) and (max-height: 500px)";

let closed = false;

/** At start: builds the view and shows it when the screen is small. */
export function init() {
  const view = document.createElement("div");
  view.id = "phoneDemo";
  view.innerHTML =
    '<div class="pdHead"><b>VOLANTE<span>-MINI</span></b>' +
    '<button class="pdPrev">◀</button><div class="pdName"></div><button class="pdNext">▶</button>' +
    '<button class="pdFull">⋯</button></div>' +
    '<div class="pdPages"></div>' +
    '<div class="pdPlay"><div class="pdSide"><button class="pdUp">OTT +</button>' +
    '<button class="pdDown">OTT −</button><button class="pdHold">HOLD</button></div>' +
    '<div class="kbd"></div></div>';
  const back = document.createElement("button");
  back.id = "phoneDemoBack";
  back.textContent = "DEMO";
  document.body.append(view, back);
  const q = (s) => view.querySelector(s);

  pager(q(".pdPages"));

  const lowest = () => 48 + octaveShift * 12;
  const kb = keyboard(q(".kbd"), {
    count: () => 24,
    lowest,
    on: keyOn,
    off: keyOff,
    held: () => heldNotes,
  });
  kb.build();
  afterMarkKey((n, on) => kb.mark(n, on));

  const name = () => (q(".pdName").textContent = vProgName0 ? vProgName0() : "");
  name();
  afterRenderMonoBanks(name);

  // each button presses the one of the full app, so there is one behavior only
  const press = (cls, id, after) => {
    q(cls).onclick = () => {
      $(id).click();
      after && after();
    };
  };
  press(".pdPrev", "#sPrev");
  press(".pdNext", "#sNext");
  press(".pdUp", "#octUp", kb.build);
  press(".pdDown", "#octDn", kb.build);
  press(".pdHold", "#hold");
  const hold = $("#hold");
  new MutationObserver(() => q(".pdHold").classList.toggle("on", hold.classList.contains("on"))).observe(hold, {
    attributes: true,
    attributeFilter: ["class"],
  });
  q(".pdPrev").setAttribute("aria-label", t("aria.previousProgram"));
  q(".pdNext").setAttribute("aria-label", t("aria.nextProgram"));
  q(".pdFull").setAttribute("aria-label", t("nav.fullApp"));

  const media = matchMedia(SMALL);
  const update = () => {
    const small = media.matches && currentScreen === 0;
    view.classList.toggle("open", small && !closed);
    back.classList.toggle("open", small && closed);
    if (view.classList.contains("open")) {
      kb.build();
      name();
    }
  };
  q(".pdFull").onclick = () => {
    closed = true;
    update();
  };
  back.onclick = () => {
    closed = false;
    update();
  };
  media.addEventListener("change", update);
  afterScreenChange(update);
  update();
}
