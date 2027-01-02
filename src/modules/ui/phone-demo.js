// ------------------------------------------------------------------------------------------------
// Phone demo view: on a small touch screen held sideways, MINI and POLI with only what a demo needs.
// It has no sound logic: keys, knobs and buttons drive the controls of the full app. What differs
// between the two instruments is in phone-mini.js and phone-poly.js.
// ------------------------------------------------------------------------------------------------

import { keyboard } from "../components/keyboard.js";
import { $ } from "./dom.js";
import { MINI } from "./phone-mini.js";
import { add, pager } from "./phone-pages.js";
import { POLI } from "./phone-poly.js";
import { afterScreenChange, currentScreen, setScreen } from "./screens.js";
import { t } from "../../i18n/index.js";

const SMALL = "(pointer: coarse) and (orientation: landscape) and (max-height: 500px)";

const INSTRUMENTS = [MINI, POLI];

let closed = false;

// a button that presses the one of the full app, so there is one behavior only
const press = (button, id, after) =>
  (button.onclick = () => {
    $(id).click();
    after && after();
  });

/** Builds the view of instrument `it` in `view`; returns what draws it again. */
function build(view, it) {
  const box = add(view, "div", "pdInst pd" + it.name);
  const head = add(box, "div", "pdHead");
  add(head, "b", "", "VOLANTE").appendChild(document.createElement("span")).textContent = "-" + it.name;
  const prev = add(head, "button", "pdPrev", "◀");
  const name = add(head, "div", "pdName");
  const next = add(head, "button", "pdNext", "▶");
  INSTRUMENTS.forEach((other) => {
    const b = add(head, "button", "pdGo" + (other === it ? " on" : ""), other.name);
    b.onclick = () => setScreen(other.screen);
  });
  const full = add(head, "button", "pdFull", "⋯");
  prev.setAttribute("aria-label", t("aria.previousProgram"));
  next.setAttribute("aria-label", t("aria.nextProgram"));
  full.setAttribute("aria-label", t("nav.fullApp"));

  pager(add(box, "div", "pdPages"), it.pages());

  const play = add(box, "div", "pdPlay");
  const side = add(play, "div", "pdSide");
  const up = add(side, "button", "pdUp", "OTT +");
  const down = add(side, "button", "pdDown", "OTT −");
  const kb = keyboard(add(play, "div", "kbd"), {
    count: () => 24,
    lowest: it.lowest,
    on: it.on,
    off: it.off,
    held: it.held,
  });
  it.afterMark((n, on) => kb.mark(n, on));

  const rename = () => (name.textContent = it.soundName());
  it.afterSound(rename);
  press(prev, it.prev);
  press(next, it.next);
  press(up, it.octaveUp, kb.build);
  press(down, it.octaveDown, kb.build);
  it.toggles.forEach(([label, id]) => {
    const b = add(side, "button", "pd" + label[0] + label.slice(1).toLowerCase(), label);
    const source = $(id);
    press(b, id);
    const render = () => b.classList.toggle("on", source.classList.contains("on"));
    new MutationObserver(render).observe(source, { attributes: true, attributeFilter: ["class"] });
    render();
  });

  return {
    it,
    box,
    full,
    draw() {
      kb.build();
      rename();
    },
  };
}

/** At start: builds the views and shows them when the screen is small. */
export function init() {
  const view = add(document.body, "div", "");
  view.id = "phoneDemo";
  const back = add(document.body, "button", "", "DEMO");
  back.id = "phoneDemoBack";
  const parts = INSTRUMENTS.map((it) => build(view, it));

  const media = matchMedia(SMALL);
  const update = () => {
    const part = parts.find((p) => p.it.screen === currentScreen);
    const small = media.matches && !!part;
    view.classList.toggle("open", small && !closed);
    back.classList.toggle("open", small && closed);
    parts.forEach((p) => p.box.classList.toggle("open", p === part));
    if (small && !closed) part.draw();
  };
  parts.forEach(
    (p) =>
      (p.full.onclick = () => {
        closed = true;
        update();
      }),
  );
  back.onclick = () => {
    closed = false;
    update();
  };
  media.addEventListener("change", update);
  afterScreenChange(update);
  update();
}
