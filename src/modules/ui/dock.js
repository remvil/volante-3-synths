// ------------------------------------------------------------------------------------------------
// The dock at the bottom (keyboard and wheels): lock and page padding.
// ------------------------------------------------------------------------------------------------

import { $ } from "./dom.js";

export let dock;

export let locked = true;

export function updateBodyPadding() {
  document.body.style.paddingBottom = locked ? dock.offsetHeight + 10 + "px" : "";
}

export const renderDockLock = () => {
  dock.classList.toggle("fixed", locked);
  $("#lock").classList.toggle("on", locked);
  updateBodyPadding();
};

export function init() {
  dock = $("#dock");
  try {
    locked = localStorage.getItem("v3lock") !== "0";
  } catch (_) {}
  $("#lock").onclick = () => {
    locked = !locked;
    try {
      localStorage.setItem("v3lock", locked ? "1" : "0");
    } catch (_) {}
    renderDockLock();
  };
  if (window.ResizeObserver) new ResizeObserver(updateBodyPadding).observe(dock);
  addEventListener("resize", updateBodyPadding);
}
