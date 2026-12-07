// ------------------------------------------------------------------------------------------------
// Synth banks under the sections and Poli 8 display with the wave (wide view).
// ------------------------------------------------------------------------------------------------

import { analyser } from "../audio/engine.js";

import { setVActT, vActT } from "./scope.js";
import { fitAll } from "./wide-view.js";
import { currentScreen } from "./screens.js";

/**
 * At start: in the wide view, puts the Synth banks under the sections and the wave in the Poli 8
 * display.
 */
export function init() {
  const $ = (q) => document.querySelector(q);
  const pre = $("#presets"),
    dock = $("#dock");
  let home = null;
  function placeBank() {
    if (!pre || !dock) return;
    const desk = document.body.classList.contains("desk");
    if (desk) {
      if (!home) home = [pre.parentNode, pre.nextSibling];
      if (pre.nextElementSibling !== dock) {
        dock.insertAdjacentElement("beforebegin", pre);
      }
      pre.classList.add("mdock");
    } else if (home) {
      pre.classList.remove("mdock");
      if (pre.parentNode !== home[0] || pre.nextSibling !== home[1])
        home[0].insertBefore(pre, home[1] && home[1].parentNode === home[0] ? home[1] : null);
    }
    if (fitAll) requestAnimationFrame(fitAll);
  }
  new MutationObserver(placeBank).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => setTimeout(placeBank, 0));
  placeBank();
  const lcd = $("#ylcd");
  if (!lcd) return;
  const cv = document.createElement("canvas");
  cv.id = "ylScope";
  lcd.insertBefore(cv, lcd.firstChild);
  const g = cv.getContext("2d");
  let buf = null;
  (function fr() {
    requestAnimationFrame(fr);
    if (typeof currentScreen === "undefined" || currentScreen !== 2 || document.hidden) return;
    let an = null;
    try {
      an = analyser;
    } catch (_) {}
    if (!an) return;
    if (!buf || buf.length !== an.fftSize) buf = new Uint8Array(an.fftSize);
    an.getByteTimeDomainData(buf);
    let pk = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const d = Math.abs(buf[i] - 128);
      if (d > pk) pk = d;
    }
    if (pk > 3) setVActT(performance.now());
    const act = performance.now() - (vActT || 0) < 1500;
    lcd.classList.toggle("wave", act);
    if (!act) return;
    const w = (cv.width = cv.clientWidth * devicePixelRatio),
      h = (cv.height = cv.clientHeight * devicePixelRatio);
    let st = 0;
    for (let i = 1; i < buf.length / 2; i++)
      if (buf[i - 1] < 128 && buf[i] >= 128) {
        st = i;
        break;
      }
    g.strokeStyle = "#ffb35a";
    g.shadowColor = "#ffb35a";
    g.shadowBlur = 8;
    g.lineWidth = 1.6 * devicePixelRatio;
    g.beginPath();
    const n = buf.length / 2;
    for (let i = 0; i < n; i++) {
      const x = (i / n) * w,
        y = h / 2 + ((buf[st + i] - 128) / 128) * h * 0.45;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  })();
}
