// ------------------------------------------------------------------------------------------------
// FX jack and menu between REC and MASTER on every screen, and the EFFETTI window with the three
// dashboards.
// ------------------------------------------------------------------------------------------------

import { applyGlobals, fxRack } from "../audio/engine.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { volanteFx } from "./index.js";
import { bassParams, onBassParamsChanged, setBassParams } from "../instruments/bass/engine.js";

import { onPolyParamsChanged, polyParams, setPolyParams } from "../instruments/poly8/engine.js";
import { setSynthParams, synthParams } from "../instruments/synth/state.js";
import { armKnobForLearn } from "../midi/learn-arm.js";
import { learnMode } from "../midi/map.js";
import { sourceText, t } from "../../i18n/index.js";
import { makeDetachable } from "../ui/detach.js";
import { $, knobRegistry, renders } from "../ui/dom.js";
import { currentScreen, afterScreenChange } from "../ui/screens.js";

export let vFx;

/**
 * At start: builds the EFFETTI window with the three dashboards, the FX jack with its menu in every
 * screen, and saves the shared echoes ("v3fx").
 */
export function init() {
  const FX = volanteFx;

  // ---------- shared settings (R-ECHO and TAMBURO), saved in v3fx ----------
  let saved = {};
  try {
    saved = readJSON("v3fx", null) || {};
  } catch (_) {}
  const shared = {
    rEcho: Object.assign({}, FX.R_ECHO_DEFAULTS, saved.rEcho || {}),
    drum: Object.assign({}, FX.DRUM_DEFAULTS, saved.drum || {}),
  };
  let saveT = 0;
  function saveShared() {
    clearTimeout(saveT);
    saveT = setTimeout(() => {
      try {
        writeJSON("v3fx", shared);
      } catch (_) {}
    }, 300);
  }
  const engineOf = (which) => (fxRack ? (which === "rEcho" ? fxRack.rEcho : fxRack.drum) : null);
  function setShared(which, k, v) {
    shared[which][k] = v;
    const e = engineOf(which);
    if (e) {
      e.set(k, v);
      shared[which][k] = e.params[k];
    }
    saveShared();
  }

  // ---------- instruments ----------
  const INSTR = {
    0: {
      key: "synth",
      name: "MINI",
      get: () => synthParams,
      put: (p) => (setSynthParams(p), applyGlobals()),
    },
    2: {
      key: "poly",
      name: "POLI",
      get: () => polyParams,
      put: (p) => (setPolyParams(p), onPolyParamsChanged()),
    },
    3: {
      key: "bass",
      name: "BASS",
      get: () => bassParams,
      put: (p) => (setBassParams(p), onBassParamsChanged()),
    },
  };
  // the instrument shown in the instrument tab: the one on screen (the last one, on the drumpad)
  let cur = 0;
  const I = () => INSTR[cur];
  const strip = () => FX.stripSettings(I().get());
  const setStrip = (key, v) => I().put(FX.withStrip(I().get(), key, v));

  // ---------- MIDI Learn: the panel controls go in knobRegistry like Volante's knobs ----------
  function register(prefix) {
    return (label, ctl) => {
      const base = prefix + ":" + sourceText(label); // Italian in every language, like the knobs
      let kid = base + ":0",
        n = 0;
      while (knobRegistry[kid]) kid = base + ":" + ++n;
      const min = ctl.min,
        max = ctl.max;
      const o = {
        label,
        min,
        max,
        step: ctl.step,
        def: ctl.def,
        get: ctl.get,
        set: ctl.set,
        fmt: ctl.fmt,
        after: () => {
          ctl.render();
          ctl.after && ctl.after();
        },
      };
      const toN = (v) => (v - min) / (max - min),
        fromN = (x) => {
          const v = min + (max - min) * x;
          return ctl.step ? Math.round(v / ctl.step) * ctl.step : v;
        };
      knobRegistry[kid] = { o, toN, fromN, render: ctl.render, w: ctl.el };
      renders.push(ctl.render);
      return kid;
    };
  }
  const learnCtx = (prefix) => ({
    register: register(prefix),
    learning: () => typeof learnMode !== "undefined" && learnMode,
    arm: (kid) => armKnobForLearn(kid),
  });

  // ---------- window ----------
  const css = document.createElement("style");
  css.textContent =
    "#fxWin{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9000;width:min(1240px,97vw);max-height:86vh;overflow:auto;background:#141517;border:1px solid #3a3e44;border-radius:12px;box-shadow:0 14px 50px #000e;display:none;padding:0 12px 12px}" +
    "#fxWin.show{display:block}" +
    "#fxWin .fxh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 2px;background:#141517;flex-wrap:wrap}" +
    "#fxWin .fxh b{font:600 15px Oswald,'Arial Narrow',sans-serif;letter-spacing:.16em;color:#e9e4d4;margin-right:auto}" +
    // the line of .fxh (css/stile.css) between the tabs and the two buttons at the top right
    "#fxWin .fxh::after{order:1}#fxWin .fxh .vdetach,#fxWin .fxh .vclose{order:2}" +
    "#fxWin .fxtab{min-height:36px;padding:0 14px;border-radius:6px;border:1px solid #0006;background:#2c3035;color:#e9e4d4;font:500 14px Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;cursor:pointer}" +
    "#fxWin .fxtab.on{background:#f2b33d;color:#1b1407}" +
    "#fxWin .fxp{display:none}#fxWin .fxp.show{display:block}" +
    "#fxWin .fxnote{color:#a9a28f;font:15px Barlow,system-ui,sans-serif;margin:16px 4px}" +
    "#fxWin [data-kid].armed{outline:2px dashed #f2b33d;outline-offset:3px;border-radius:8px}";
  document.head.appendChild(css);

  const win = document.createElement("div");
  win.id = "fxWin";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", t("fx.window"));
  win.innerHTML =
    '<div class="fxh"><b>' +
    t("pad.effects") +
    "</b>" +
    '<button type="button" class="fxtab" data-t="strip">' +
    t("fx.instrument") +
    "</button>" +
    '<button type="button" class="fxtab" data-t="recho">R-ECHO</button>' +
    '<button type="button" class="fxtab" data-t="drum">' +
    t("fx.drum") +
    "</button>" +
    '<button type="button" class="fxtab" id="fxClose">' +
    t("nav.close") +
    "</button></div>" +
    '<div class="fxp" data-p="strip"><p class="fxnote" id="fxPadNote">' +
    t("fx.padNote") +
    "</p></div>" +
    '<div class="fxp" data-p="recho"></div>' +
    '<div class="fxp" data-p="drum"></div>';
  document.body.appendChild(win);
  const panelHost = (p) => win.querySelector('.fxp[data-p="' + p + '"]');

  // ---------- the three dashboards ----------
  function tapOf(which, key) {
    return () => {
      const e = engineOf(which);
      if (!e) return null;
      const d = e.tap();
      if (d != null) {
        shared[which][key] = e.params[key];
        saveShared();
      }
      return d;
    };
  }
  const rEchoPanel = FX.mountREchoPanel(
    panelHost("recho"),
    Object.assign(
      {
        get: (k) => shared.rEcho[k],
        set: (k, v) => setShared("rEcho", k, v),
        def: (k) => FX.R_ECHO_DEFAULTS[k],
        analyser: () => (fxRack ? fxRack.rEcho.analyser : null),
        tap: tapOf("rEcho", "rate"),
      },
      learnCtx("fxREcho"),
    ),
  );
  const drumPanel = FX.mountDrumPanel(
    panelHost("drum"),
    Object.assign(
      {
        get: (k) => shared.drum[k],
        set: (k, v) => setShared("drum", k, v),
        def: (k) => FX.DRUM_DEFAULTS[k],
        analyser: () => (fxRack ? fxRack.drum.analyser : null),
        tap: tapOf("drum", "speed"),
      },
      learnCtx("fxDrum"),
    ),
  );
  const isSend = (k) => k === "send1" || k === "send2";
  const stripBox = document.createElement("div");
  panelHost("strip").appendChild(stripBox);
  const ensPanel = FX.mountEnsemblePanel(
    stripBox,
    Object.assign(
      {
        get: (k) => (isSend(k) ? strip()[k] : strip().ensP[k]),
        set: (k, v) => setStrip(isSend(k) ? k : "ensP." + k, v),
        def: (k) => (isSend(k) ? 0 : FX.ENSEMBLE_DEFAULTS[k]),
        analyser: () => (fxRack && strip().ens ? fxRack.strip(I().key).ensemble.analyser : null),
      },
      learnCtx("fxStrip"),
    ),
    { power: { get: () => strip().ens, set: (on) => setStrip("ens", !!on) }, sends: true },
  );
  const refreshAll = () => [rEchoPanel, drumPanel, ensPanel].forEach((p) => p.refresh());

  // ---------- tabs ----------
  let tab = "strip";
  function showTab(which) {
    tab = which;
    win.querySelectorAll(".fxtab[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === which));
    win.querySelectorAll(".fxp").forEach((p) => p.classList.toggle("show", p.dataset.p === which));
    showStrip();
  }
  function showStrip() {
    const s = currentScreen,
      has = !!INSTR[s];
    if (has) cur = s;
    stripBox.style.display = has ? "" : "none";
    win.querySelector("#fxPadNote").style.display = has ? "none" : "";
    win.querySelector('.fxtab[data-t="strip"]').textContent = has ? INSTR[s].name : t("fx.instrument");
    const sub = ensPanel.el.querySelector('[data-r="sub"]');
    if (sub) sub.textContent = t("fmt.fxEnsOn", I().name);
    refreshAll();
  }
  function open(which) {
    showTab(which || tab);
    win.classList.add("show");
    if (sep.detached()) sep.focus();
  }
  // CHIUDI (✕): if the window is in a window of its own, that window closes too
  const close = () => {
    if (sep.detached()) sep.attach();
    win.classList.remove("show");
  };
  win.querySelector(".fxh").onclick = (e) => {
    const b = e.target.closest(".fxtab[data-t]");
    if (b) showTab(b.dataset.t);
  };
  win.querySelector("#fxClose").onclick = close;
  // the ✕ at the top right, the button to move the window out of Volante just before it
  const sep = makeDetachable(win, win.querySelector(".fxh"), {
    name: "effects",
    title: t("detach.fxTitle"),
    close: win.querySelector("#fxClose"),
    className: "fxtab",
    width: 1280,
    height: 820,
    onAttach: (closedByUser) => {
      if (closedByUser) win.classList.remove("show");
      refreshAll();
    },
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && win.classList.contains("show")) close();
  });
  vFx = { open, close, shared: () => shared, refresh: refreshAll };

  // ---------- jack + dropdown, between REC and MASTER in every screen ----------
  // The jack is a female socket: empty (open, dark) while the instrument on screen has no effect
  // connected, plugged (amber plug with cable) when ENSEMBLE or a send to R-ECHO / TAMBURO is on.
  // Click: dropdown BASE (the instrument strip) / R-ECHO / TAMBURO; each choice opens the movable window.
  const jackSvg =
    '<svg viewBox="0 0 60 44" width="54" height="40" aria-hidden="true">' +
    '<defs><radialGradient id="fxjh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000"/><stop offset=".7" stop-color="#050506"/><stop offset="1" stop-color="#2a2c30"/></radialGradient>' +
    '<linearGradient id="fxjm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8e9ec"/><stop offset=".5" stop-color="#9a9da4"/><stop offset="1" stop-color="#5a5d63"/></linearGradient></defs>' +
    // hex nut + ring of the female socket
    '<polygon points="22,3 36,3 43,22 36,41 22,41 15,22" fill="url(#fxjm)" stroke="#2a2c30" stroke-width="1.5"/>' +
    '<circle cx="29" cy="22" r="13" fill="#3b3e44" stroke="#17181a" stroke-width="1.5"/>' +
    // empty socket: open hole with a contact lug inside
    '<g class="fxj-open"><circle cx="29" cy="22" r="9.5" fill="url(#fxjh)" stroke="#000" stroke-width="1"/>' +
    '<rect x="27" y="26" width="4" height="7" rx="1" fill="#b08a3a" opacity=".8"/></g>' +
    // plugged: the plug fills the hole, the cable leaves to the right
    '<g class="fxj-plug"><path d="M38 22 C48 22 50 32 58 32" fill="none" stroke="#17181a" stroke-width="5" stroke-linecap="round"/>' +
    '<path d="M38 22 C48 22 50 32 58 32" fill="none" stroke="#f2b33d" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="29" cy="22" r="9.5" fill="url(#fxjm)" stroke="#222" stroke-width="1"/>' +
    '<circle cx="29" cy="22" r="6.5" fill="#d9dade" stroke="#6b6f76"/>' +
    '<circle cx="29" cy="22" r="3.2" fill="#f2b33d" stroke="#6a4a0c"/></g></svg>';
  const jackCss = document.createElement("style");
  jackCss.textContent =
    ".fxjack{position:relative;flex:none;margin-left:6px;align-self:center}" +
    ".fxjack>button{display:flex;align-items:center;gap:5px;min-height:40px;padding:0 4px;border-radius:6px;border:1px solid #0006;background:#141210;color:#d9cfb6;font:500 10px Oswald,'Arial Narrow',sans-serif;letter-spacing:.12em;cursor:pointer}" +
    ".fxjack .fxj-plug{display:none}.fxjack.on .fxj-plug{display:block}.fxjack.on .fxj-open{display:none}.fxjack.on>button{box-shadow:0 0 8px #f2b33d66}" +
    ".fxjack.open>button{background:#3a3e44}" +
    ".fxmenu{display:none;position:absolute;right:0;top:calc(100% + 4px);z-index:9100;min-width:190px;padding:6px;background:#141517;border:1px solid #3a3e44;border-radius:8px;box-shadow:0 10px 30px #000d}" +
    ".fxjack.open .fxmenu{display:block}" +
    ".fxmenu button{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:0 10px;border:0;border-radius:5px;background:transparent;color:#e9e4d4;font:500 13px Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;text-align:left;cursor:pointer}" +
    ".fxmenu button:hover{background:#2c3035}" +
    ".fxmenu i{width:9px;height:9px;border-radius:50%;background:#3a3e44;box-shadow:inset 0 0 2px #000}" +
    ".fxmenu button.on i{background:#f2b33d;box-shadow:0 0 6px #f2b33d}" +
    ".fxmenu em{margin-left:auto;font-style:normal;padding:2px 6px;border-radius:4px;color:#a9a28f}.fxmenu em:hover{background:#3a3e44;color:#f2b33d}.fxmenu hr{border:0;border-top:1px solid #2a2c30;margin:4px 0}";
  document.head.appendChild(jackCss);

  const jacks = [];
  function updateJacks() {
    const s = INSTR[currentScreen] ? FX.stripSettings(INSTR[currentScreen].get()) : null;
    const connected = !!s && s.on;
    const lit = [!!s && s.on, !!s && s.on && s.send1 > 0, !!s && s.on && s.send2 > 0];
    jacks.forEach((j) => {
      j.root.classList.toggle("on", connected);
      j.root.querySelector("button").title = connected ? t("check.jackSome") : t("check.jackNone");
      j.items.forEach((it, i) => it.classList.toggle("on", lit[i]));
    });
  }
  const closeMenus = () => jacks.forEach((j) => j.root.classList.remove("open"));
  function mkJack() {
    const root = document.createElement("div");
    root.className = "fxjack";
    root.innerHTML =
      '<button type="button" aria-haspopup="menu">' +
      jackSvg +
      "</button>" +
      '<div class="fxmenu" role="menu"></div>';
    const menu = root.querySelector(".fxmenu"),
      items = [];
    [
      ["strip", "BASE"],
      ["recho", "R-ECHO"],
      ["drum", t("fx.drum")],
    ].forEach(([tab, label], i) => {
      if (i === 1) menu.appendChild(document.createElement("hr"));
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("role", "menuitem");
      b.innerHTML =
        "<i></i><span>" +
        label +
        "</span>" +
        (tab === "strip" ? '<em title="' + t("check.openPanel") + '">⚙</em>' : "");
      b.onclick = (e) => {
        e.stopPropagation();
        if (tab === "strip") {
          // BASE: click is the gate of the instrument on screen: off = no ensemble and no sends (the gear opens its panel)
          if (e.target.closest("em")) {
            closeMenus();
            return open("strip");
          }
          if (!INSTR[currentScreen]) return open("strip");
          cur = currentScreen;
          setStrip("on", !strip().on);
          updateJacks();
          if (win.classList.contains("show")) showStrip();
          return;
        }
        closeMenus();
        open(tab);
      };
      menu.appendChild(b);
      items.push(b);
    });
    root.querySelector("button").onclick = (e) => {
      e.stopPropagation();
      const was = root.classList.contains("open");
      closeMenus();
      root.classList.toggle("open", !was);
    };
    jacks.push({ root, items });
    return root;
  }
  document.querySelectorAll(".recb").forEach((rec) => {
    const m = rec.nextElementSibling;
    if (m && m.classList.contains("mfad")) m.insertAdjacentElement("beforebegin", mkJack());
  });
  document.addEventListener("click", closeMenus);
  setInterval(updateJacks, 500);
  updateJacks();

  // the window moves: drag it by its title bar
  (function () {
    const h = win.querySelector(".fxh");
    let sx,
      sy,
      ox,
      oy,
      drag = false;
    h.addEventListener("pointerdown", (e) => {
      // in a window of its own (ui/detach.js) it fills the window: nothing to drag
      if (e.target.closest("button") || win.classList.contains("vdetached")) return;
      const r = win.getBoundingClientRect();
      win.style.transform = "none";
      win.style.left = r.left + "px";
      win.style.top = r.top + "px";
      win.style.bottom = "auto";
      sx = e.clientX;
      sy = e.clientY;
      ox = r.left;
      oy = r.top;
      drag = true;
      h.setPointerCapture(e.pointerId);
    });
    h.addEventListener("pointermove", (e) => {
      if (!drag) return;
      win.style.left = Math.max(0, Math.min(innerWidth - 80, ox + e.clientX - sx)) + "px";
      win.style.top = Math.max(0, Math.min(innerHeight - 40, oy + e.clientY - sy)) + "px";
    });
    h.addEventListener("pointerup", () => (drag = false));
    h.style.cursor = "move";
  })();
  // changing screen while the window is open shows the strip of the new instrument
  afterScreenChange(() => {
    updateJacks();
    if (win.classList.contains("show")) showStrip();
  });
}
