// ------------------------------------------------------------------------------------------------
// The confirmation dialog shared by the whole app: a message, ANNULLA and CONFERMA.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";

/**
 * Asks to confirm: yes() or no() runs after the choice. ENTER confirms, ESC cancels.
 * msg is HTML: text written by the user must be escaped by the caller.
 */
export function askConfirm(msg, yes, no = () => {}) {
  const o = document.createElement("div");
  o.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:#000a;display:flex;align-items:center;justify-content:center";
  o.innerHTML =
    '<div style="background:#1c1814;border:1px solid #6a5a4a;border-radius:10px;padding:18px 20px;max-width:380px;color:#e9e1cf;font:14px/1.5 \'IBM Plex Mono\',monospace;box-shadow:0 10px 40px #000"><div style="margin-bottom:14px">' +
    msg +
    '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-n>' +
    t("keyboards.cancel") +
    '</button><button class="btn on" data-y>' +
    t("msg.confirm") +
    "</button></div></div>";
  const done = (f) => {
    o.remove();
    removeEventListener("keydown", kd, true);
    f();
  };
  const kd = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      done(no);
    } else if (e.key === "Enter") {
      e.preventDefault();
      done(yes);
    }
  };
  o.querySelector("[data-n]").onclick = () => done(no);
  o.querySelector("[data-y]").onclick = () => done(yes);
  addEventListener("keydown", kd, true);
  document.body.appendChild(o);
  o.querySelector("[data-y]").focus();
}
