// ------------------------------------------------------------------------------------------------
// MIDI bar shared by Synth and Poli 8 (wide view).
// ------------------------------------------------------------------------------------------------

import { fitAll } from "./wide-view.js";

/** At start: in the wide view, puts the MIDI buttons of Synth and Poli 8 in one bar. */
export function init() {
  const $ = (q) => document.querySelector(q);
  const defs = [
    {
      s: 0,
      live: () => $("#presets") && $("#presets").nextElementSibling,
      left: ["#midiS", "#midiReset", '.kbdrow[data-s="0"]'],
      right: [],
    },
    {
      s: 2,
      live: () => $("#polyScreen .ytabs") && $("#polyScreen .ytabs").nextElementSibling,
      left: ["#midiY", "#yMidiReset", '.kbdrow[data-s="2"]'],
      right: ["#yOctWrap", "#yHold", "#yUni", "#yStop"],
    },
  ];
  // il gruppo OTT del Poli 8 e' sciolto nella riga: lo racchiudo per poterlo spostare
  const yd = $("#yOctDn");
  if (yd && !$("#yOctWrap")) {
    const w = document.createElement("span");
    w.id = "yOctWrap";
    w.className = "oct";
    const lab = yd.previousElementSibling;
    yd.parentNode.insertBefore(w, lab && lab.classList.contains("lab") ? lab : yd);
    [lab && lab.classList.contains("lab") ? lab : null, yd, $("#yOctV"), $("#yOctUp")].forEach(
      (e) => e && w.appendChild(e),
    );
  }
  defs.forEach((d) => {
    const live = d.live();
    if (!live || !live.classList.contains("live")) return;
    const bar = document.createElement("div");
    bar.className = "mbar";
    bar.dataset.s = d.s;
    const R = document.createElement("div");
    R.className = "mright";
    live.insertAdjacentElement("beforebegin", bar);
    bar.appendChild(R);
    d.bar = bar;
    d.R = R;
    d.home = new Map();
  });
  function place() {
    const desk = document.body.classList.contains("desk");
    defs.forEach((d) => {
      if (!d.bar) return;
      const items = [...d.left.map((q) => [q, d.bar, d.R]), ...d.right.map((q) => [q, d.R, null])];
      items.forEach(([q, host, before]) => {
        const e = $(q);
        if (!e) return;
        if (desk) {
          if (!d.home.has(e)) d.home.set(e, [e.parentNode, e.nextSibling]);
          if (e.parentNode !== host) host.insertBefore(e, before);
        } else if (d.home.has(e)) {
          const [p, n] = d.home.get(e);
          if (e.parentNode !== p) p.insertBefore(e, n && n.parentNode === p ? n : null);
        }
      });
    });
    if (fitAll) requestAnimationFrame(fitAll);
  }
  new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => setTimeout(place, 0));
  place();
}
