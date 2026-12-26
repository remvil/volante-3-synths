// ------------------------------------------------------------------------------------------------
// DASHBOARD LIVE on the LIVE page: shows there the SHORTCUT LIVE of the instrument being played.
// The controls are moved (not copied) from the instrument and put back, so their links stay.
// ------------------------------------------------------------------------------------------------

import { readText, writeText } from "../core/storage.js";
import { knobRegistry } from "../ui/dom.js";
import { afterScreenChange, currentScreen } from "../ui/screens.js";
import { t } from "../../i18n/index.js";
import { afterLiveClose, afterLiveOpen, isLiveOpen } from "./live-page.js";
import { instrumentNames, currentProgram, programName } from "./programs.js";

const BASS = ["Taglio", "Risonanza", "Inviluppo", "Decad.", "Glide", "Drive", "Volume"].map(
  (n) => "bknobs:" + n + ":0",
);
// [control, label shown on the dashboard when the one of the instrument is not clear alone]
const SAMP = [
  ["pvolK:Volume:0"],
  ["fxF:Taglio:0"],
  ["fxF:Enfasi:0"],
  ["fxF:Drive:0"],
  ["fxE:Mix:0", "live.dashEcho"],
  ["fxE:Ripetiz.:0"],
  ["fxR:Mix:0", "live.dashReverb"],
  ["fxR:Durata:0"],
];

let host,
  button,
  rows,
  on = false,
  restore = [];

/** Puts an element inside `parent` and remembers how to send it back. */
function borrow(el, parent) {
  const mark = document.createComment("live-dashboard");
  el.replaceWith(mark);
  parent.appendChild(el);
  restore.push(() => mark.replaceWith(el));
}

function putBack() {
  restore.reverse().forEach((undo) => undo());
  restore = [];
  host.innerHTML = "";
}

function knobsPanel(list) {
  const sec = document.createElement("section");
  sec.className = "live";
  sec.innerHTML = '<div class="lvh"><b></b><span></span></div><div class="lvk slknobs"></div>';
  sec.querySelector("b").textContent = t("nav.liveShortcut");
  host.appendChild(sec);
  const box = sec.querySelector(".lvk");
  list.forEach(([id, label], i) => {
    const knob = knobRegistry[id];
    if (!knob) return;
    const cell = document.createElement("div");
    cell.className = "lvc";
    cell.innerHTML = "<i>" + (i + 1) + "</i>";
    box.appendChild(cell);
    borrow(knob.w, cell);
    if (!label) return;
    const text = knob.w.querySelector(".kl"),
      before = text.textContent;
    text.textContent = t(label);
    restore.push(() => (text.textContent = before));
  });
  return sec;
}

function draw() {
  putBack();
  button.classList.toggle("on", on);
  button.setAttribute("aria-pressed", on);
  if (!on || !isLiveOpen()) return;
  const s = currentScreen;
  let sec = rows[s];
  if (sec) {
    borrow(sec, host);
    const hidden = sec.classList.contains("lvhide");
    sec.classList.remove("lvhide");
    restore.push(() => sec.classList.toggle("lvhide", hidden));
  } else sec = knobsPanel(s === 3 ? BASS.map((id) => [id]) : SAMP);
  const title = sec.querySelector(".lvh span"),
    before = title.textContent;
  title.textContent = instrumentNames()[s] + " · " + programName(s, currentProgram(s));
  restore.push(() => (title.textContent = before));
}

/** The DASHBOARD LIVE button of the LIVE page. */
export const dashboardButton = () => {
  if (button) return button;
  button = document.createElement("button");
  button.type = "button";
  button.className = "btn sldashbtn";
  button.textContent = "DASHBOARD LIVE";
  button.title = t("check.showHideShortcut");
  button.onclick = () => {
    on = !on;
    writeText("v3lvPage", on ? "1" : "0");
    draw();
  };
  return button;
};

/** At start: prepares the place of the dashboard, under the bar of the setlists. */
export function init() {
  // screens 0 (MINI) and 2 (POLI) have their own SHORTCUT LIVE, the others only knobs
  const all = [...document.querySelectorAll(".live")].filter((el) => !el.closest("#liveScreen")),
    poly = all.find((el) => el.closest("#polyScreen"));
  rows = { 0: all.find((el) => el !== poly), 2: poly };
  on = readText("v3lvPage") === "1";
  host = document.createElement("div");
  host.className = "sldash";
  document.querySelector("#liveScreen .slbar").insertAdjacentElement("afterend", host);
  dashboardButton();
  afterLiveOpen(draw);
  afterLiveClose(putBack);
  afterScreenChange(() => isLiveOpen() && draw());
}
