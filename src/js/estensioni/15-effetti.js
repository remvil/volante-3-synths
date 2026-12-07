// ===== V2.9.0 · effects: R-ECHO, drum echo (TAMBURO), ENSEMBLE =====
// ------------------------------------------------------------------------------------------------
// FX button next to BACKUP in every screen. It opens the EFFETTI window with three tabs, each one the
// dashboard designed in the prototypes (src/modules/effects/*/panel.js):
// - instrument tab (SYNTH, POLI 8 or BASSO, the one on screen): ENSEMBLE in series, on/off, and the
//   sends ECO 1 to R-ECHO and ECO 2 to TAMBURO. Saved in the instrument's program (params.fx).
// - R-ECHO and TAMBURO: the shared echoes. Saved on their own in v3fx (and in the backup).
// Every knob, slider and the MODE dial are registered in knobRegistry, so MIDI Learn works on them.
// The audio side is src/modules/effects/rack.js (fxRack, created in core/02-audio.js).
//
// Uses from other files:
//   core/02-audio.js: fxRack, applyGlobals.
//   core/05-interfaccia.js: $, knobRegistry, renders.
//   core/08-midi.js: learnMode, armKnobForLearn.
//   core/06-drumpad.js: currentScreen, setScreen.
//   core/09-poli8.js: polyParams, onPolyParamsChanged.
//   core/11-basso.js: bassParams, onBassParamsChanged.
//   core/01-stato.js: synthParams.
//   modules/bridge.js: volanteFx.
//
// Changes variables of other files: synthParams, polyParams, bassParams (with a new fx object),
// setScreen (wrapped, to follow the instrument on screen).
// ------------------------------------------------------------------------------------------------
(function () {
  const FX = volanteFx;

  // ---------- shared settings (R-ECHO and TAMBURO), saved in v3fx ----------
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem("v3fx") || "null") || {};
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
        localStorage.setItem("v3fx", JSON.stringify(shared));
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
      name: "SYNTH",
      get: () => synthParams,
      put: (p) => ((synthParams = p), applyGlobals()),
    },
    2: {
      key: "poly",
      name: "POLI 8",
      get: () => polyParams,
      put: (p) => ((polyParams = p), onPolyParamsChanged()),
    },
    3: {
      key: "bass",
      name: "BASSO",
      get: () => bassParams,
      put: (p) => ((bassParams = p), onBassParamsChanged()),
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
      const base = prefix + ":" + label;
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
    ".fxHead{margin-left:6px;align-self:center;font-size:11px;padding:4px 9px;letter-spacing:.08em}" +
    "#fxWin{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:9000;width:min(1240px,97vw);max-height:86vh;overflow:auto;background:#141517;border:1px solid #3a3e44;border-radius:12px;box-shadow:0 14px 50px #000e;display:none;padding:0 12px 12px}" +
    "#fxWin.show{display:block}" +
    "#fxWin .fxh{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:8px;padding:10px 2px;background:#141517;flex-wrap:wrap}" +
    "#fxWin .fxh b{font:600 15px Oswald,'Arial Narrow',sans-serif;letter-spacing:.16em;color:#e9e4d4;margin-right:auto}" +
    "#fxWin .fxtab{min-height:36px;padding:0 14px;border-radius:6px;border:1px solid #0006;background:#2c3035;color:#e9e4d4;font:500 14px Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;cursor:pointer}" +
    "#fxWin .fxtab.on{background:#f2b33d;color:#1b1407}" +
    "#fxWin .fxp{display:none}#fxWin .fxp.show{display:block}" +
    "#fxWin .fxnote{color:#a9a28f;font:15px Barlow,system-ui,sans-serif;margin:16px 4px}" +
    "#fxWin [data-kid].armed{outline:2px dashed #f2b33d;outline-offset:3px;border-radius:8px}";
  document.head.appendChild(css);

  const win = document.createElement("div");
  win.id = "fxWin";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Effetti");
  win.innerHTML =
    '<div class="fxh"><b>EFFETTI</b>' +
    '<button type="button" class="fxtab" data-t="strip">STRUMENTO</button>' +
    '<button type="button" class="fxtab" data-t="recho">R-ECHO</button>' +
    '<button type="button" class="fxtab" data-t="drum">TAMBURO</button>' +
    '<button type="button" class="fxtab" id="fxClose">CHIUDI</button></div>' +
    '<div class="fxp" data-p="strip"><p class="fxnote" id="fxPadNote">Il drumpad ha i suoi effetti (filtro, drive, riverbero, eco): li trovi nella sua schermata.</p></div>' +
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
  function showTab(t) {
    tab = t;
    win.querySelectorAll(".fxtab[data-t]").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    win.querySelectorAll(".fxp").forEach((p) => p.classList.toggle("show", p.dataset.p === t));
    showStrip();
  }
  function showStrip() {
    const s = currentScreen,
      has = !!INSTR[s];
    if (has) cur = s;
    stripBox.style.display = has ? "" : "none";
    $("#fxPadNote").style.display = has ? "none" : "";
    win.querySelector('.fxtab[data-t="strip"]').textContent = has ? INSTR[s].name : "STRUMENTO";
    const sub = ensPanel.el.querySelector('[data-r="sub"]');
    if (sub) sub.textContent = "coro triplo in serie su " + I().name + " · mandate agli echi";
    refreshAll();
  }
  function open() {
    showTab(tab);
    win.classList.add("show");
  }
  const close = () => win.classList.remove("show");
  win.querySelector(".fxh").onclick = (e) => {
    const b = e.target.closest(".fxtab[data-t]");
    if (b) showTab(b.dataset.t);
  };
  $("#fxClose").onclick = close;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && win.classList.contains("show")) close();
  });
  window.vFx = { open, close, shared: () => shared, refresh: refreshAll };

  // ---------- FX button in every screen, next to BACKUP ----------
  const mk = () => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn fxHead";
    b.textContent = "FX";
    b.title = "Effetti: R-ECHO, TAMBURO, ENSEMBLE";
    b.onclick = (e) => {
      e.stopPropagation();
      win.classList.contains("show") ? close() : open();
    };
    return b;
  };
  ["#toSynth", "#yToSynth", "#bToSynth", "header .navseg"].forEach((sel) => {
    const el = document.querySelector(sel),
      seg = el && (el.classList.contains("seg") ? el : el.closest(".seg"));
    if (!seg) return;
    const after =
      seg.nextElementSibling && seg.nextElementSibling.classList.contains("bkHead")
        ? seg.nextElementSibling
        : seg;
    after.insertAdjacentElement("afterend", mk());
  });
  // changing screen while the window is open shows the strip of the new instrument
  const _setScreen = setScreen;
  setScreen = function (s) {
    _setScreen(s);
    if (win.classList.contains("show")) showStrip();
  };
})();
