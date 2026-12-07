// ------------------------------------------------------------------------------------------------
// Short messages at the bottom of the screen (toast).
// ------------------------------------------------------------------------------------------------

import { $ } from "./dom.js";

export let toastTimer;

export function toast(t, ms = 2400) {
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), ms);
}
