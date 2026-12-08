// ------------------------------------------------------------------------------------------------
// Panels that can leave the main window. A button at the top right of the panel, next to the ✕
// that closes it, moves it into a window of its own; the same button, or closing that window,
// brings it back. It stays the same
// page: same audio, same MIDI, same saved data. Size and position of each window are kept
// ("v3detach"). At start every panel is in the main window.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { toast } from "./toast.js";

const KEY = "v3detach";
// two overlapping squares: "open in another window"
const ICON =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6">' +
  '<rect x="1.5" y="5.5" width="9" height="9" rx="1"/><path d="M5.5 5.5v-3a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3"/></svg>';
// ✕: close
const CLOSE_ICON =
  '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
  '<path d="M3 3l10 10M13 3L3 13"/></svg>';
// inside the window the panel fills it, whatever its position and size in the main window
const WINDOW_CSS =
  "html,body{margin:0;height:100%;background:#080706;overflow:hidden}" +
  ".vdetached{position:fixed!important;inset:0!important;left:0!important;top:0!important;width:auto!important;" +
  "height:auto!important;max-width:none!important;max-height:none!important;margin:0!important;" +
  "border-radius:0!important;box-shadow:none!important;transform:none!important}";
const windows = new Set();
let ready = false;

// once: button style, and the windows close with the main page (Ricarica, app closed)
function setup() {
  if (ready) return;
  ready = true;
  const s = document.createElement("style");
  s.textContent =
    ".vdetach,.vclose{display:inline-flex;align-items:center;justify-content:center;line-height:1;min-width:36px}" +
    ".vdetach[aria-pressed=true]{background:currentColor!important}" +
    ".vdetach[aria-pressed=true] svg{color:#1b1407}";
  document.head.appendChild(s);
  addEventListener("pagehide", () => windows.forEach((w) => w.close()));
}

/** Turns a panel's close button into the ✕ icon (the button keeps its id and its click). */
export function makeCloseButton(b) {
  setup();
  b.classList.add("vclose");
  b.innerHTML = CLOSE_ICON;
  const s = t("detach.close");
  b.title = s;
  b.setAttribute("aria-label", s);
}

/**
 * Makes a panel detachable. Options: close (the ✕ button: it goes last in the title bar, the
 * detach button just before it), className (classes for the detach button, to look like the other
 * buttons of the bar), name (window name, key of the saved size), title (window title), width and
 * height (first size), onDetach(), onAttach(closedByUser) (closedByUser: the window was closed, not
 * the button). Returns { detached(), attach(), focus() }.
 */
export function makeDetachable(panel, bar, opt) {
  setup();
  let win = null,
    mark = null,
    geomT = 0;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "vdetach" + (opt.className ? " " + opt.className : "");
  b.innerHTML = ICON;
  if (opt.close) {
    makeCloseButton(opt.close);
    bar.appendChild(opt.close);
    bar.insertBefore(b, opt.close);
  } else bar.appendChild(b);
  function label() {
    const s = t(win ? "detach.back" : "detach.out");
    b.title = s;
    b.setAttribute("aria-label", s);
    b.setAttribute("aria-pressed", win ? "true" : "false");
  }
  label();
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    if (win) back(false);
    else out();
  });

  function saveGeom(w) {
    try {
      const all = readJSON(KEY, {}) || {};
      all[opt.name] = { w: w.outerWidth, h: w.outerHeight, x: w.screenX, y: w.screenY };
      writeJSON(KEY, all);
    } catch (_) {}
  }
  function out() {
    const g = (readJSON(KEY, {}) || {})[opt.name] || {};
    let feat = "popup=yes,width=" + (g.w || opt.width || 680) + ",height=" + (g.h || opt.height || 520);
    if (g.x != null) feat += ",left=" + g.x + ",top=" + g.y;
    const w = window.open("", "volante-" + opt.name, feat);
    if (!w) {
      toast(t("detach.blocked"), 4500);
      return;
    }
    const d = w.document;
    d.open();
    d.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title></title></head><body></body></html>');
    d.close();
    d.documentElement.lang = document.documentElement.lang;
    d.title = opt.title;
    // the same styles and fonts of the main page
    document.head.querySelectorAll("style").forEach((s) => d.head.appendChild(d.importNode(s, true)));
    const st = d.createElement("style");
    st.textContent = WINDOW_CSS;
    d.head.appendChild(st);
    mark = document.createComment("detached: " + opt.name);
    panel.parentNode.insertBefore(mark, panel);
    panel.classList.add("vdetached");
    d.body.appendChild(panel);
    win = w;
    windows.add(w);
    // keys pressed in the window reach the main page (notes from the computer keyboard, space…)
    ["keydown", "keyup"].forEach((ty) =>
      w.addEventListener(ty, (e) => {
        if (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return;
        const c = new KeyboardEvent(ty, {
          key: e.key,
          code: e.code,
          repeat: e.repeat,
          shiftKey: e.shiftKey,
          ctrlKey: e.ctrlKey,
          altKey: e.altKey,
          metaKey: e.metaKey,
          bubbles: true,
          cancelable: true,
        });
        document.body.dispatchEvent(c);
        if (c.defaultPrevented) e.preventDefault();
      }),
    );
    w.addEventListener("resize", () => {
      clearTimeout(geomT);
      geomT = setTimeout(() => saveGeom(w), 400);
    });
    w.addEventListener("pagehide", () => {
      if (win === w) back(true);
    });
    label();
    w.focus();
    if (opt.onDetach) opt.onDetach();
  }
  function back(closedByUser) {
    const w = win;
    win = null;
    windows.delete(w);
    clearTimeout(geomT);
    saveGeom(w);
    panel.classList.remove("vdetached");
    if (mark && mark.parentNode) mark.parentNode.replaceChild(panel, mark);
    else document.body.appendChild(panel);
    mark = null;
    if (!closedByUser)
      try {
        w.close();
      } catch (_) {}
    label();
    if (opt.onAttach) opt.onAttach(closedByUser);
  }
  return {
    detached: () => !!win,
    attach: () => win && back(false),
    focus: () => win && win.focus(),
  };
}
