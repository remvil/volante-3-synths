// ------------------------------------------------------------------------------------------------
// The LIVE page: its header (display, MIDI, instruments, REC, MASTER), opening and closing.
// What it shows is added by setlist-page.js and control-slots.js.
// ------------------------------------------------------------------------------------------------

import { initAudio, masterVolume } from "../audio/engine.js";
import { createHook } from "../core/hooks.js";
import { renderMasterFaders, setMasterVolume } from "../instruments/synth/panel.js";
import { toggleMidi } from "../midi/input.js";
import { armKnobForLearn } from "../midi/learn-arm.js";
import { learnMode } from "../midi/map.js";
import { $ } from "../ui/dom.js";
import { setScreen } from "../ui/screens.js";
import { t } from "../../i18n/index.js";

export let vLive;

const opened = createHook(),
  closed = createHook(),
  resetAsked = createHook();
let page,
  body,
  open = false;

/** The element of the LIVE page. */
export const liveElement = () => page;

/** The part of the page under the header, where the views add themselves. */
export const liveBody = () => body;

/** True while the LIVE page is open. */
export const isLiveOpen = () => open;

/** Calls fn() each time the LIVE page is opened. */
export const afterLiveOpen = (fn) => opened.add(fn);

/** Calls fn() each time the LIVE page is closed. */
export const afterLiveClose = (fn) => closed.add(fn);

/** Calls fn() when RESET MIDI is pressed on the LIVE page. */
export const onLiveMidiReset = (fn) => resetAsked.add(fn);

/** Writes the two lines of the display of the LIVE page. */
export function setLiveDisplay(top, bottom) {
  page.querySelector("#lvA").textContent = top;
  page.querySelector("#lvB").textContent = bottom;
}

function show(on) {
  open = on;
  document.body.classList.toggle("liveOn", on);
  if (on) opened.run();
  else closed.run();
}

// REC e MASTER anche sulla pagina LIVE: sono gli stessi di tutti gli strumenti
function recAndMaster(top) {
  const r0 = $(".recb");
  if (r0) {
    const r = document.createElement("button");
    r.className = "btn recb";
    r.textContent = r0.textContent;
    r.setAttribute("aria-label", r0.getAttribute("aria-label") || "REC");
    r.onclick = () => r0.click();
    top.appendChild(r);
  }
  const m0 = $(".mfad");
  if (!m0) return;
  const f = m0.cloneNode(true);
  f.classList.remove("act", "armed");
  top.appendChild(f);
  const tr = f.querySelector(".mtrack"),
    at = (e) => {
      const q = tr.getBoundingClientRect();
      setMasterVolume(((e.clientX - q.left) / q.width) * 1.2);
    };
  let lt = 0;
  f.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    initAudio();
    if (learnMode) {
      armKnobForLearn("mix:Master:0");
      document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
      return;
    }
    f.setPointerCapture(e.pointerId);
    f.classList.add("act");
    const now = performance.now();
    if (now - lt < 300) {
      setMasterVolume(1);
      lt = 0;
      return;
    }
    lt = now;
    at(e);
  });
  f.addEventListener("pointermove", (e) => {
    if (f.hasPointerCapture(e.pointerId)) {
      e.stopPropagation();
      at(e);
    }
  });
  const end = () => f.classList.remove("act");
  f.addEventListener("pointerup", end);
  f.addEventListener("pointercancel", end);
  f.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      setMasterVolume(masterVolume + 0.05);
      e.preventDefault();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      setMasterVolume(masterVolume - 0.05);
      e.preventDefault();
    }
  });
  renderMasterFaders();
}

/** At start: builds the LIVE page with its header, and the LIVE button in every instrument. */
export function init() {
  const el = document.createElement("div");
  el.id = "liveScreen";
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", t("check.livePage"));
  el.innerHTML =
    '<div class="cheek"></div><div class="pbody">' +
    '<div class="ptop" id="lvtop"><div class="pbrand"><b>VOLANTE<span>-LIVE</span></b><small><span>' +
    t("head.concertPanel") +
    "</span> · V2.10.1</small></div>" +
    '<div class="lcd" id="lvLcd"><span id="lvA"></span><span id="lvB"></span></div>' +
    '<button class="btn midib" id="midiL"><i></i><span>MIDI</span></button><button class="btn mreset" id="lvReset">' +
    t("msg.resetMidi") +
    "</button>" +
    '<div class="seg lvnavseg scrseg"><button data-s="0">MINI</button><button data-s="1">SAMP</button><button data-s="2">POLI</button><button data-s="3">' +
    t("nav.bass") +
    '</button></div><button class="btn lvnav on" aria-current="page">LIVE</button></div>' +
    '</div><div class="cheek"></div>';
  document.body.appendChild(el);
  page = el;
  body = el.querySelector(".pbody");
  recAndMaster(el.querySelector("#lvtop"));

  vLive = { open: () => show(true), close: () => show(false) };
  el.querySelectorAll(".lvnavseg button[data-s]").forEach(
    (b) =>
      (b.onclick = () => {
        show(false);
        setScreen(+b.dataset.s);
      }),
  );
  // tasto LIVE accanto a MINI · SAMP · POLI · BASS in ogni strumento
  ["#hToPad", "#toSynth", "#yToSynth", "#bToSynth"].forEach((s) => {
    const b0 = $(s);
    if (!b0) return;
    const seg = b0.parentNode,
      b = document.createElement("button");
    b.className = "btn lvnav" + (seg.classList.contains("pv-play") ? " pv-play" : "");
    b.textContent = "LIVE";
    b.dataset.liveDrop = "1";
    b.onclick = (e) => {
      e.stopPropagation();
      initAudio();
      show(true);
    };
    seg.insertAdjacentElement("afterend", b);
  });
  el.querySelector("#midiL").onclick = async () => {
    await toggleMidi();
  };
  el.querySelector("#lvReset").onclick = () => resetAsked.run();
}
