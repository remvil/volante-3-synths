// ------------------------------------------------------------------------------------------------
// LIVE dashboard: shows and hides the SHORTCUT LIVE.
// ------------------------------------------------------------------------------------------------

import { fitAll } from "../ui/wide-view.js";
import { t } from "../../i18n/index.js";

/** At start: adds the button that shows or hides the SHORTCUT LIVE bars ("v3lvShow"). */
export function init() {
  const $ = (q) => document.querySelector(q);
  const bars = [...document.querySelectorAll(".mbar")];
  if (!bars.length) return;
  let on = true;
  try {
    on = localStorage.getItem("v3lvShow") !== "0";
  } catch (_) {}
  const btns = [];
  function apply(anim) {
    document.querySelectorAll(".desk .live,.live").forEach((l) => {
      if (l.closest("#liveScreen")) return;
      l.classList.toggle("lvhide", !on);
    });
    btns.forEach((b) => {
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    [120, 520].forEach((t) =>
      setTimeout(() => {
        fitAll && fitAll();
      }, t),
    );
  }
  bars.forEach((bar) => {
    const b = document.createElement("button");
    b.className = "btn lvtog";
    b.textContent = "DASHBOARD LIVE";
    b.title = t("check.showHideShortcut");
    b.onclick = () => {
      on = !on;
      try {
        localStorage.setItem("v3lvShow", on ? "1" : "0");
      } catch (_) {}
      apply(true);
    };
    bar.appendChild(b);
    btns.push(b);
  });
  const k = document.createElement("style");
  k.textContent = ".desk .live{transition:none}";
  document.head.appendChild(k);
  apply(false);
  requestAnimationFrame(() => requestAnimationFrame(() => k.remove()));
}
