// ------------------------------------------------------------------------------------------------
// Short messages at the bottom of the screen (toast).
// ------------------------------------------------------------------------------------------------

import { $ } from "./dom.js";
import { t } from "../../i18n/index.js";

export let toastTimer;

const hideToast = () => $("#toast").classList.remove("show");

/** The ✕ that closes the message before its time. */
function closeButton() {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "tclose";
  b.textContent = "✕";
  b.setAttribute("aria-label", t("nav.close"));
  b.onclick = (e) => {
    e.stopPropagation();
    clearTimeout(toastTimer);
    hideToast();
  };
  return b;
}

/** Shows `message` for ms milliseconds, with a ✕ to close it. */
export function toast(message, ms = 2400) {
  const el = $("#toast");
  const text = document.createElement("span");
  text.textContent = message;
  el.replaceChildren(text, closeButton());
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, ms);
}
