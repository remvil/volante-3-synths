// ------------------------------------------------------------------------------------------------
// The MAPPING view of the LIVE page: the control slots in place of the setlist, and the way back.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { liveElement, vLive } from "./live-page.js";

let mapping = false;

/** True while the control slots are shown in place of the setlist. */
export const isMapping = () => mapping;

function set(on) {
  mapping = on;
  liveElement().classList.toggle("mapping", on);
}

function show(on) {
  set(on);
  vLive.open(); // draws again what is now shown, display included
}

/** Shows the control slots in place of the setlist. */
export const openMapping = () => show(true);

/** At start: adds the way back to the setlist. The LIVE page always starts from the setlist. */
export function init() {
  const page = liveElement(),
    back = document.createElement("button");
  back.type = "button";
  back.className = "btn slback";
  back.textContent = t("setlist.back");
  back.onclick = () => show(false);
  page.querySelector(".lvsub").prepend(back);
  // going to an instrument also leaves the view
  page.querySelector(".lvnavseg").addEventListener("click", () => set(false));
}
