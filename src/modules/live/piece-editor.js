// ------------------------------------------------------------------------------------------------
// The window that edits a piece: name, instrument, program (by bank, with a search), setlist.
// ------------------------------------------------------------------------------------------------

import { currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { escapeHtml } from "./postit-card.js";
import {
  currentProgram,
  instrumentNames,
  locate,
  programGroups,
  programName,
  programRef,
} from "./programs.js";
import { NAME_MAX, addPiece, currentSet, deletePiece, movePieceToSet } from "./setlist-model.js";
import { change, setlists } from "./setlist-store.js";

/** Opens the window on a piece of the current setlist; with no piece, on a new one. */
export function openPieceEditor(piece) {
  if (currentSet(setlists).lock) return toast(t("setlist.locked"), 3000);
  const ref = piece && piece.ref,
    index = ref ? locate(ref) : -1;
  const draft = {
    name: piece ? piece.name : "",
    // a new piece starts from the instrument in use and the program loaded on it
    inst: ref ? ref.inst : currentScreen,
    i: ref ? index : currentProgram(currentScreen),
    set: setlists.cur,
    menu: false,
    search: "",
  };
  const bg = document.createElement("div");
  bg.className = "slmodal";
  bg.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Escape") bg.remove();
  };
  bg.onkeyup = (e) => e.stopPropagation();
  document.body.appendChild(bg);
  const number = piece
    ? currentSet(setlists).pieces.indexOf(piece) + 1
    : currentSet(setlists).pieces.length + 1;

  const first = () => programGroups(draft.inst)[0]?.items[0]?.i ?? -1;
  // a piece whose program is gone stays without one until the player picks it
  if (!piece && !programName(draft.inst, draft.i)) draft.i = first();

  function save() {
    if (draft.i < 0) return toast(t("setlist.pickProgram"), 2500);
    const name = draft.name.trim().toUpperCase() || programName(draft.inst, draft.i).toUpperCase();
    const data = { name: name.slice(0, NAME_MAX), ref: programRef(draft.inst, draft.i) };
    change((state) => {
      if (!piece) return addPiece(state, draft.set, data.name, data.ref);
      Object.assign(piece, data);
      movePieceToSet(state, piece.id, draft.set);
    });
    bg.remove();
  }

  function draw() {
    bg.innerHTML =
      '<div class="slwin" role="dialog" aria-modal="true" tabindex="-1"><h4></h4>' +
      '<label class="slfld"><span></span><input class="slname" maxlength="' +
      NAME_MAX +
      '"></label><div class="slfld"><span></span><div class="slchips inst"></div></div>' +
      '<div class="slfld"><span></span><button type="button" class="slpick"></button></div>' +
      '<div class="slfld sets"><span></span><div class="slchips"></div></div><div class="slrow"></div></div>';
    const win = bg.firstChild,
      labels = win.querySelectorAll(".slfld > span");
    win.querySelector("h4").textContent = t("setlist.editPiece", number);
    labels[0].textContent = t("setlist.pieceName");
    labels[1].textContent = t("setlist.instrument");
    labels[2].textContent = t("setlist.program", instrumentNames()[draft.inst]);
    labels[3].textContent = t("setlist.setlist");
    const name = win.querySelector(".slname");
    name.value = draft.name;
    name.placeholder = draft.i < 0 ? "" : programName(draft.inst, draft.i).toUpperCase();
    name.oninput = () => (draft.name = name.value);
    // a key handler must not return false: that would cancel the typing
    name.onkeydown = (e) => {
      if (e.key === "Enter") save();
    };

    const chip = (parent, text, on, fn) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn" + (on ? " on" : "");
      b.textContent = text;
      b.onclick = fn;
      parent.appendChild(b);
      return b;
    };
    instrumentNames().forEach((n, k) =>
      chip(win.querySelector(".inst"), n, k === draft.inst, () => {
        draft.inst = k;
        draft.i = first();
        draft.search = "";
        draw();
      }),
    );
    const pick = win.querySelector(".slpick");
    pick.innerHTML = "<span></span><span>▾</span>";
    pick.firstChild.textContent = draft.i < 0 ? t("setlist.pickProgram") : programName(draft.inst, draft.i);
    pick.setAttribute("aria-expanded", draft.menu);
    pick.onclick = () => {
      draft.menu = !draft.menu;
      draw();
    };
    if (draft.menu) menu(pick.parentNode);
    // redrawn: the focus stays in the window, so that ESC works and the keys do not play
    else if (bg.isConnected) setTimeout(() => bg.contains(document.activeElement) || win.focus(), 0);
    setlists.sets.forEach((s, k) => {
      const b = chip(win.querySelector(".sets .slchips"), s.name, k === draft.set, () => {
        draft.set = k;
        draw();
      });
      b.disabled = s.lock;
    });
    const row = win.querySelector(".slrow");
    chip(row, t("keyboards.cancel"), false, () => bg.remove());
    if (piece)
      chip(row, t("setlist.delete"), false, () => {
        change((s) => deletePiece(s, piece.id));
        bg.remove();
      }).classList.add("del");
    chip(row, t("poly.save"), true, save);
  }

  function menu(field) {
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
      draft.i = +b.dataset.i;
      draft.menu = false;
      draw();
    };
    fill();
    field.appendChild(box);
    setTimeout(() => {
      search.focus();
      const on = list.querySelector(".slit.on");
      if (on) list.scrollTop = on.offsetTop - list.offsetTop - list.clientHeight / 2;
    }, 0);
  }

  draw();
  bg.firstChild.focus();
  if (!piece) setTimeout(() => bg.querySelector(".slname").focus(), 0);
}
