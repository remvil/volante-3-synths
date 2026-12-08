// ------------------------------------------------------------------------------------------------
// Synth transport and play controls: play mode, PLAY, BPM and TAP, MONO, HOLD, PANIC, octave,
// arpeggiator, step tool, REC of steps, transpose.
// ------------------------------------------------------------------------------------------------

import { voices } from "../../audio/engine.js";
import { seg } from "../../components/segmented.js";
import { clamp } from "../../core/util.js";
import { buildKbd } from "./keyboard.js";
import { panic, releaseUnheld } from "./notes.js";
import { playing, startClock, stopClock } from "./sequencer.js";
import {
  holdOn,
  octaveShift,
  playMode,
  rec,
  seqSettings,
  setHoldOn,
  setOctaveShift,
  setPlayMode,
  setRec,
  setTool,
  setTranspose,
  synthParams,
  tool,
  transpose,
} from "./state.js";
import { renderPads } from "./steps.js";
import { updateBodyPadding } from "../../ui/dock.js";
import { $, renders } from "../../ui/dom.js";
import { t } from "../../../i18n/index.js";

/**
 * Shows the row of the play mode (steps for SEQ, settings for ARP) and the PLAY button only in SEQ.
 */
export function renderPlayMode() {
  $("#seqRow").classList.toggle("show", playMode === "seq");
  $("#arpRow").classList.toggle("show", playMode === "arp");
  $("#play").style.display = playMode === "seq" ? "" : "none";
  updateBodyPadding();
}

/** Draws PLAY as ▶ or ■. */
export const renderPlayButton = () => {
  $("#play").textContent = playing ? "■" : "▶";
  $("#play").classList.toggle("on", playing);
};

/** Writes the BPM. */
export function renderBpm() {
  $("#bpmV").textContent = seqSettings.bpm;
}

/** Sets the BPM (40–240) and redraws. */
export const setBpm = (v) => {
  seqSettings.bpm = clamp(Math.round(v), 40, 240);
  renderBpm();
  renders.forEach((f) => f());
};

export let repeatTimer;

/** Runs fn on press, then again faster and faster while el is held. */
export const onPressRepeat = (el, fn) => {
  el.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fn();
    let d = 380;
    const go = () => {
      fn();
      d = Math.max(40, d * 0.8);
      repeatTimer = setTimeout(go, d);
    };
    repeatTimer = setTimeout(go, d);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
    el.addEventListener(ev, () => clearTimeout(repeatTimer)),
  );
};

export let tapTimes = [];

/** Draws the MONO / POLI button. */
export const renderMonoButton = () => {
  $("#mono").textContent = synthParams.mono ? "MONO" : "POLI";
  $("#mono").classList.toggle("on", synthParams.mono);
};

/** Shows the Synth octave and redraws the keyboard. */
export const renderOctave = () => {
  $("#octV").textContent = (octaveShift > 0 ? "+" : "") + octaveShift;
  buildKbd();
};

/** Shows the transpose of the sequencer (TR). */
export const renderTranspose = () => {
  $("#trV").textContent = "TR " + (transpose > 0 ? "+" : "") + transpose;
  $("#trV").classList.toggle("on", transpose !== 0);
};

/**
 * At start: wires play mode, PLAY, BPM and TAP, MONO, HOLD, PANIC, octave, arpeggiator, step tool,
 * REC and transpose.
 */
export function init() {
  seg(
    $("#modeSeg"),
    [
      ["keys", t("nav.keys")],
      ["arp", "ARP"],
      ["seq", "SEQ"],
    ],
    () => playMode,
    (m) => {
      if (m === playMode) return;
      panic();
      setPlayMode(m);
      renderPlayMode();
    },
  );
  $("#play").onclick = () => {
    playing ? stopClock() : startClock();
  };
  onPressRepeat($("#bpmDn"), () => setBpm(seqSettings.bpm - 1));
  onPressRepeat($("#bpmUp"), () => setBpm(seqSettings.bpm + 1));
  $("#tap").onclick = () => {
    const t = performance.now();
    tapTimes = tapTimes.filter((x) => t - x < 2500);
    tapTimes.push(t);
    if (tapTimes.length > 1) {
      const iv = (tapTimes[tapTimes.length - 1] - tapTimes[0]) / (tapTimes.length - 1);
      setBpm(60000 / iv);
    }
  };
  $("#mono").onclick = () => {
    voices.slice().forEach((v) => v.stop());
    synthParams.mono = !synthParams.mono;
    renderMonoButton();
  };
  $("#hold").onclick = () => {
    setHoldOn(!holdOn);
    $("#hold").classList.toggle("on", holdOn);
    if (!holdOn) releaseUnheld();
  };
  $("#panic").onclick = panic;
  $("#octDn").onclick = () => {
    if (octaveShift > -2) {
      setOctaveShift(octaveShift - 1);
      renderOctave();
    }
  };
  $("#octUp").onclick = () => {
    if (octaveShift < 2) {
      setOctaveShift(octaveShift + 1);
      renderOctave();
    }
  };
  seg(
    $("#arpSeg"),
    [
      ["up", "↑"],
      ["down", "↓"],
      ["ud", "↕"],
      ["rnd", "?"],
      ["ord", "1·2·3"],
    ],
    () => seqSettings.arpPat,
    (v) => (seqSettings.arpPat = v),
  );
  seg(
    $("#arpOctSeg"),
    [
      [1, "1"],
      [2, "2"],
      [3, "3"],
    ],
    () => seqSettings.arpOct,
    (v) => (seqSettings.arpOct = +v),
  );
  // sequencer
  seg(
    $("#toolSeg"),
    [
      ["sel", t("nav.note")],
      ["on", "ON"],
      ["acc", "ACC"],
      ["sl", "SLIDE"],
    ],
    () => tool,
    (v) => {
      setTool(v);
      renderPads();
    },
  );
  $("#rec").onclick = () => {
    setRec(!rec);
    $("#rec").classList.toggle("on", rec);
    renderPads();
  };
  $("#trV").onclick = () => {
    setTranspose(0);
    renderTranspose();
  };
}
