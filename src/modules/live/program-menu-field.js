// ------------------------------------------------------------------------------------------------
// The program field of the piece window: the list of an instrument's programs, with a search.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { escapeHtml } from "./postit-card.js";
import { programGroups } from "./programs.js";

/**
 * Appends to `field` the list of the programs of `draft.inst`, with its search box. The search text
 * is kept in `draft.search`; `onPick(i)` gets the program chosen.
 */
export function programMenu(field, draft, onPick) {
  const box = document.createElement("div");
  box.className = "slmenu";
  box.innerHTML = '<input class="slsearch"><div class="sllist"></div>';
  const search = box.firstChild,
    list = box.lastChild;
  search.placeholder = t("setlist.search");
  search.value = draft.search;
  const fill = () => {
    const q = draft.search.toLowerCase();
    const html = programGroups(draft.inst).map((g) => {
      const items = g.items.filter((x) => x.name.toLowerCase().includes(q));
      if (!items.length) return "";
      return (
        '<div class="slgrp">' +
        escapeHtml(g.label) +
        "</div>" +
        items
          .map(
            (x) =>
              '<button type="button" class="slit' +
              (x.i === draft.i ? " on" : "") +
              '" data-i="' +
              x.i +
              '">' +
              escapeHtml(x.name) +
              "</button>",
          )
          .join("")
      );
    });
    list.innerHTML = html.join("") || '<div class="slgrp">' + escapeHtml(t("setlist.noProgram")) + "</div>";
  };
  search.oninput = () => {
    draft.search = search.value;
    fill();
  };
  // ENTER in the search takes the first program found
  search.onkeydown = (e) => {
    if (e.key === "Enter") list.querySelector(".slit")?.click();
  };
  list.onclick = (e) => {
    const b = e.target.closest(".slit");
    if (!b) return;
    onPick(+b.dataset.i);
  };
  fill();
  field.appendChild(box);
  setTimeout(() => {
    search.focus();
    const on = list.querySelector(".slit.on");
    if (on) list.scrollTop = on.offsetTop - list.offsetTop - list.clientHeight / 2;
  }, 0);
}
