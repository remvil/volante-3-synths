// ------------------------------------------------------------------------------------------------
// Oscilloscope of the output (drawScope) and level LED.
// ------------------------------------------------------------------------------------------------

import { analyser } from "../audio/engine.js";
import { vProgName0 } from "../instruments/synth/banks.js";
import { playing, stepUiQueue } from "../instruments/synth/sequencer.js";
import { highlightStep } from "../instruments/synth/steps.js";
import { now } from "../instruments/synth/voice.js";
import { $ } from "./dom.js";

export let vActT;

/** Draws the oscilloscope of the output on every frame, and lights the step that plays on time. */
export function drawScope() {
  const c = $("#scope"),
    g = c.getContext("2d"),
    buf = new Uint8Array(analyser.fftSize);
  const fr = () => {
    const t = now();
    while (stepUiQueue.length && stepUiQueue[0].t <= t) {
      const q = stepUiQueue.shift();
      if (q.i >= 0) highlightStep(q.i);
      ledT = performance.now();
    }
    $("#tled").classList.toggle("on", playing && performance.now() - ledT < 70);
    const w = (c.width = c.clientWidth * devicePixelRatio),
      h = (c.height = c.clientHeight * devicePixelRatio);
    g.strokeStyle = "#ffffff08";
    g.lineWidth = 1;
    for (let x = 0; x < w; x += w / 10) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    analyser.getByteTimeDomainData(buf);
    let s = 0;
    for (let i = 1; i < buf.length / 2; i++)
      if (buf[i - 1] < 128 && buf[i] >= 128) {
        s = i;
        break;
      }
    let pk = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const d = Math.abs(buf[i] - 128);
      if (d > pk) pk = d;
    }
    if (pk > 3) vActT = performance.now();
    const act = performance.now() - (vActT || 0) < 1500,
      pn = vProgName0 ? vProgName0() : "";
    g.strokeStyle = "#5dff9a";
    g.fillStyle = "#5dff9a";
    g.shadowColor = "#5dff9a";
    g.shadowBlur = 8;
    if (act || !pn) {
      g.lineWidth = 1.6 * devicePixelRatio;
      g.beginPath();
      const n = buf.length / 2;
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w,
          y = h / 2 + ((buf[s + i] - 128) / 128) * h * 0.45;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      if (pn) {
        g.shadowBlur = 0;
        g.globalAlpha = 0.6;
        g.font = "500 " + 10 * devicePixelRatio + "px 'IBM Plex Mono',monospace";
        g.textBaseline = "top";
        g.textAlign = "left";
        g.fillText(pn, 6 * devicePixelRatio, 3 * devicePixelRatio);
        g.globalAlpha = 1;
      }
    } else {
      g.font = "600 " + 20 * devicePixelRatio + "px 'IBM Plex Mono',monospace";
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillText(pn, w / 2, h / 2 + 1 * devicePixelRatio);
    }
    g.shadowBlur = 0;
    requestAnimationFrame(fr);
  };
  fr();
}

export let ledT = 0;

/** Sets vActT from another module. */
export function setVActT(value) {
  return (vActT = value);
}
