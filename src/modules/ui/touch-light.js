// ------------------------------------------------------------------------------------------------
// The TOUCH light at the right end of SHORTCUT LIVE: it shows the pressure on the keys; LEARN links the aftertouch to a control;
// out of LEARN a tap opens its small panel (control, amount, LIBERA). See midi/aftertouch.js.
// ------------------------------------------------------------------------------------------------

import { clamp } from "../core/util.js";
import {
  TOUCH_DEFAULT_AMOUNT,
  afterTouchLevel,
  canTouch,
  setTouchLink,
  touchLevel,
  touchLink,
  touchedPosition,
} from "../midi/aftertouch.js";
import { interceptArmKnobForLearn, markArmedKnob } from "../midi/learn-arm.js";
import { learnMode, setLearnArmedId } from "../midi/map.js";
import { catalogName } from "./control-catalog.js";
import { knobRegistry } from "./dom.js";
import { afterScreenChange, currentScreen } from "./screens.js";
import { toast } from "./toast.js";
import { t } from "../../i18n/index.js";

const controlName = (id) => catalogName(id).split(" · ")[1].toUpperCase();
const percent = (v) => (v > 0 ? "+" : "") + Math.round(v * 100) + "%";

let armed = false, // LEARN: TOUCH was tapped, the next control is linked
  panel = null;

const lights = () => document.querySelectorAll(".slx [data-touch]");

function arm(on) {
  armed = on;
  lights().forEach((el) => el.classList.toggle("tgarmed", on));
}

function link(s, id) {
  const old = touchLink(s);
  setTouchLink(s, { id, amount: old ? old.amount : TOUCH_DEFAULT_AMOUNT });
  toast(t("fmt.touchLinked", controlName(id)), 3200);
  paint();
}

function free(s) {
  setTouchLink(s, null);
  toast(t("touch.isFree"), 2000);
  paint();
}

/** Every drawing of control id: the knob on the panel and the one in the live row. */
const knobsOf = (id) => document.querySelectorAll('.knob[data-kid="' + CSS.escape(id) + '"]');

let drawn = ""; // what the arcs show now: they are redrawn only when it changes

/** The orange arc on the linked knob: from where it stands to where a full press takes it. */
function paintArc(l) {
  const k = l && knobRegistry[l.id],
    from = k ? clamp(k.toN(k.o.get()), 0, 1) : 0,
    to = k ? touchedPosition(from, l.amount, 1) : 0,
    knobs = k ? [...knobsOf(l.id)] : [],
    key = k ? [l.id, from.toFixed(3), to.toFixed(3)].join("|") : "";
  if (key === drawn && knobs.every((w) => w.querySelector(".tarc"))) return;
  drawn = key;
  document.querySelectorAll(".tarc").forEach((a) => {
    a.closest(".knob").style.removeProperty("--touch");
    a.remove();
  });
  knobs.forEach((w) => {
    const a = document.createElement("i");
    a.className = "tarc";
    a.style.setProperty("--a", Math.min(from, to) * 270 + "deg");
    a.style.setProperty("--b", Math.max(from, to) * 270 + "deg");
    w.querySelector(".kwrap").appendChild(a);
  });
}

/** The pressure: lights the square and turns the pointer of the linked knob. */
function paintLevel() {
  const s = currentScreen,
    level = touchLevel(s),
    l = touchLink(s);
  // the light shows every press, also with TOUCH free
  lights().forEach((el) => {
    el.style.setProperty("--level", level);
    el.classList.toggle("lit", level > 0);
  });
  if (panel) panel.style.setProperty("--level", level);
  if (!l) return;
  const k = knobRegistry[l.id],
    from = clamp(k.toN(k.o.get()), 0, 1),
    turn = (touchedPosition(from, l.amount, level) - from) * 270 + "deg";
  knobsOf(l.id).forEach((w) => w.style.setProperty("--touch", turn));
}

function paint() {
  if (armed && !learnMode) arm(false);
  const l = touchLink(currentScreen);
  lights().forEach((el) => {
    const name = l ? controlName(l.id) : "TOUCH",
      amount = l ? percent(l.amount) : "";
    if (el.children[1].textContent !== name) el.children[1].textContent = name;
    if (el.children[2].textContent !== amount) el.children[2].textContent = amount;
    el.title = l ? "TOUCH → " + controlName(l.id) + " " + percent(l.amount) : t("touch.howTo");
    el.classList.toggle("has", !!l);
    el.classList.toggle("tgarmed", armed);
  });
  paintArc(l);
  if (!panel) return;
  if (learnMode) return closePanel();
  panel.querySelector(".tp-to").textContent = l ? controlName(l.id) : t("ui.free").toUpperCase();
  panel.querySelector(".tp-free").hidden = !l;
  panel.querySelector(".tp-amount").hidden = !l;
  panel.querySelector(".tp-how").hidden = !!l;
  if (!l) return;
  const range = panel.querySelector("input"),
    value = String(Math.round(l.amount * 100));
  if (range.value !== value) range.value = value;
  panel.querySelector("output").textContent = percent(l.amount);
}

function closePanel() {
  if (panel) panel.remove();
  panel = null;
}

function openPanel(light) {
  closePanel();
  const s = currentScreen;
  panel = document.createElement("div");
  panel.className = "touchpop";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "TOUCH");
  panel.innerHTML =
    '<div class="tp-row"><b>TOUCH →</b><span class="tp-to"></span><button class="btn sm tp-free">' +
    t("touch.free") +
    '</button><button class="btn sm tp-x" aria-label="' +
    t("nav.close") +
    '">✕</button></div>' +
    '<label class="tp-row tp-amount"><b>' +
    t("poly.amount") +
    '</b><input type="range" min="-100" max="100" step="1"><output></output></label>' +
    '<div class="tp-meter"><i></i></div><p class="tp-how">' +
    t("touch.howTo") +
    "</p>";
  panel.querySelector(".tp-x").onclick = closePanel;
  panel.querySelector(".tp-free").onclick = () => free(s);
  const range = panel.querySelector("input");
  range.oninput = () => {
    const l = touchLink(s);
    if (l) setTouchLink(s, { id: l.id, amount: +range.value / 100 });
    paint();
    paintLevel();
  };
  // the arrows move the slider, they do not play or change program
  panel.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closePanel();
    e.stopPropagation();
  });
  document.body.appendChild(panel);
  const r = light.getBoundingClientRect();
  panel.style.left = clamp(r.left, 8, innerWidth - panel.offsetWidth - 8) + "px";
  panel.style.top = Math.min(r.bottom + 8, innerHeight - panel.offsetHeight - 8) + "px";
  paint();
  paintLevel();
}

function onLight(light) {
  if (!learnMode) return panel ? closePanel() : openPanel(light);
  setLearnArmedId(null);
  markArmedKnob();
  arm(!armed);
  if (armed) toast(t("touch.tapControl"), 4500);
}

/** At start: LEARN, the panel and the drawing of the light. */
export function init() {
  interceptArmKnobForLearn((id) => {
    if (!armed) return false;
    if (!canTouch(currentScreen, id)) {
      toast(t("touch.notThis"), 3500);
      return true;
    }
    arm(false);
    link(currentScreen, id);
    return true;
  });
  document.addEventListener("click", (e) => {
    const light = e.target.closest(".slx [data-touch]");
    if (light) return onLight(light);
    // another place of the row was tapped: TOUCH stops waiting
    if (armed && e.target.closest(".slx [data-w],.slx [data-t]")) arm(false);
    if (panel && !e.target.closest(".touchpop")) closePanel();
  });
  document.addEventListener("keydown", (e) => {
    const light = e.target.closest && e.target.closest(".slx [data-touch]");
    if (light && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      onLight(light);
    } else if (e.key === "Escape") {
      arm(false);
      closePanel();
    }
  });
  document.addEventListener("dblclick", (e) => {
    if (learnMode && e.target.closest(".slx [data-touch]") && touchLink(currentScreen)) {
      arm(false);
      free(currentScreen);
    }
  });
  afterTouchLevel((s) => s === currentScreen && paintLevel());
  afterScreenChange(() => {
    arm(false);
    closePanel();
    paint();
  });
  // like the wheels: the row is rebuilt often and programs change from many places
  setInterval(() => !document.hidden && paint(), 150);
}
