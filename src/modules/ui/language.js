// ------------------------------------------------------------------------------------------------
// Language of the interface: the fixed texts of the page and the language picker under POWER ON.
//
// The code writes its texts with t("key") (src/i18n/index.js). The texts written in src/index.html
// carry their key in data-i18n (and data-i18n-title, -aria-label, -placeholder for attributes):
// staticTexts() puts them in the chosen language once, before the panels are built.
// ------------------------------------------------------------------------------------------------

import { writeText } from "../core/storage.js";
import * as i18n from "../../i18n/index.js";
import { $ } from "./dom.js";

const ATTRS = ["title", "aria-label", "placeholder"];

/** At start, before everything else: the texts of src/index.html in the chosen language. */
export function staticTexts(root = document) {
  const lang = i18n.getLanguage();
  document.documentElement.lang = lang;
  if (lang === i18n.SOURCE) return;
  root.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = i18n.t(el.dataset.i18n);
  });
  ATTRS.forEach((a) =>
    root.querySelectorAll("[data-i18n-" + a + "]").forEach((el) => {
      el.setAttribute(a, i18n.t(el.getAttribute("data-i18n-" + a)));
    }),
  );
}

/** At start: the language picker under POWER ON. Choosing a language saves it and reloads the page. */
export function init() {
  const st = $("#start");
  if (!st) return;
  const lang = i18n.getLanguage();
  const box = document.createElement("div");
  box.className = "lang";
  box.setAttribute("role", "group");
  box.setAttribute("aria-label", "Lingua / Language");
  box.innerHTML = Object.values(i18n.LANGUAGES)
    // IT, EN…: the code of the language; the full name is in the tooltip
    .map(
      (L) =>
        '<button type="button" data-l="' +
        L.code +
        '" title="' +
        L.name +
        '" aria-label="' +
        L.name +
        '" aria-pressed="' +
        (L.code === lang) +
        '"' +
        (L.code === lang ? ' class="on"' : "") +
        ">" +
        L.code.toUpperCase() +
        "</button>",
    )
    .join("");
  st.querySelector("button").insertAdjacentElement("afterend", box);
  box.onclick = (e) => {
    e.stopPropagation();
    const b = e.target.closest("button");
    if (!b || b.dataset.l === lang) return;
    writeText("v3lang", b.dataset.l);
    location.reload();
  };
}
