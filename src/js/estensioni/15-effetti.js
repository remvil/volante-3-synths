// ===== V2.9.0 · effects: R-ECHO, drum echo (TAMBURO), ENSEMBLE =====
// ------------------------------------------------------------------------------------------------
// FX button next to BACKUP in every screen. It opens the EFFETTI window with three tabs:
// - STRUMENTO: the strip of the instrument on screen (Synth, Poli 8, Basso): ECO 1 send to R-ECHO,
//   ECO 2 send to TAMBURO, ENSEMBLE on/off with its controls. Saved in the instrument's program.
// - R-ECHO and TAMBURO: the shared echoes. Saved on their own in v3fx (and in the backup).
// The knobs are Volante knobs, so MIDI Learn and the LIVE page can use them.
// The audio side is src/moduli/effects/rack.js (fxRack, created in core/02-audio.js).
//
// Uses from other files:
//   core/02-audio.js: fxRack, applyGlobals.
//   core/05-interfaccia.js: $, knobRegistry, renders.
//   core/06-drumpad.js: currentScreen.
//   core/09-poli8.js: polyParams, onPolyParamsChanged.
//   core/11-basso.js: bassParams, onBassParamsChanged.
//   core/01-stato.js: synthParams.
//   moduli/ponte.js: knob, volanteFx.
//
// Changes variables of other files: synthParams, polyParams, bassParams (with a new fx object).
// ------------------------------------------------------------------------------------------------
(function () {
  const FX = volanteFx;
  const pct = (v) => Math.round(v * 100) + "%";
  const db = (v) => {
    const d = Math.round((v - 0.5) * 24);
    return (d > 0 ? "+" : "") + d + " dB";
  };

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
  function setShared(which, k, v) {
    shared[which][k] = v;
    if (fxRack) {
      const e = which === "rEcho" ? fxRack.rEcho : fxRack.drum;
      e.set(k, v);
      shared[which][k] = e.params[k];
    }
    saveShared();
  }

  // ---------- instruments: their params and what to call after a change ----------
  const INSTR = {
    0: {
      id: "fxSynth",
      name: "SYNTH",
      get: () => synthParams,
      put: (p) => {
        synthParams = p;
        applyGlobals();
      },
    },
    2: {
      id: "fxPoly",
      name: "POLI 8",
      get: () => polyParams,
      put: (p) => {
        polyParams = p;
        onPolyParamsChanged();
      },
    },
    3: {
      id: "fxBass",
      name: "BASSO",
      get: () => bassParams,
      put: (p) => {
        bassParams = p;
        onBassParamsChanged();
      },
    },
  };
  const strip = (s) => FX.stripSettings(INSTR[s].get());
  const setStrip = (s, key, v) => INSTR[s].put(FX.withStrip(INSTR[s].get(), key, v));

  // ---------- window ----------
  const css = document.createElement("style");
  css.textContent =
    ".fxHead{margin-left:6px;align-self:center;font-size:11px;padding:4px 9px;letter-spacing:.08em}" +
    "#fxWin{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9000;width:min(980px,96vw);max-height:80vh;overflow:auto;background:#1b1612;border:1px solid #6a5a48;border-radius:10px;box-shadow:0 10px 40px #000c;color:#efe8d8;font-family:Oswald,sans-serif;display:none}" +
    "#fxWin.show{display:block}" +
    "#fxWin .fxh{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #3a3028;flex-wrap:wrap}" +
    "#fxWin .fxh b{letter-spacing:.14em;color:#ffb35a;font-size:15px;margin-right:auto}" +
    "#fxWin .fxtab.on{background:#7a4a14;border-color:#ff8a2a;color:#fff}" +
    "#fxWin .fxp{display:none;padding:12px 14px}#fxWin .fxp.show{display:block}" +
    "#fxWin .fxrow{display:flex;flex-wrap:wrap;gap:6px 4px;align-items:flex-end}" +
    "#fxWin .fxsec{margin:10px 0 4px;font-size:11px;letter-spacing:.14em;color:#c9b89c;opacity:.8}" +
    "#fxWin .fxbtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}" +
    "#fxWin .fxbtns .on{background:#7a4a14;border-color:#ff8a2a;color:#fff}" +
    "#fxWin .fxnote{font-size:12px;opacity:.7;margin:4px 0}" +
    "#fxWin .fxmeta{font-size:12px;color:#ffb35a;margin-left:6px}";
  document.head.appendChild(css);

  const win = document.createElement("div");
  win.id = "fxWin";
  win.setAttribute("role", "dialog");
  win.setAttribute("aria-label", "Effetti");
  win.innerHTML =
    '<div class="fxh"><b>EFFETTI</b>' +
    '<button type="button" class="btn fxtab" data-t="strip">STRUMENTO</button>' +
    '<button type="button" class="btn fxtab" data-t="recho">R-ECHO</button>' +
    '<button type="button" class="btn fxtab" data-t="drum">TAMBURO</button>' +
    '<button type="button" class="btn" id="fxClose">CHIUDI</button></div>' +
    '<div class="fxp" data-p="strip"><p class="fxnote" id="fxPadNote">Il drumpad ha i suoi effetti (filtro, drive, riverbero, eco): li trovi nella sua schermata.</p></div>' +
    '<div class="fxp" data-p="recho"></div>' +
    '<div class="fxp" data-p="drum"></div>';
  document.body.appendChild(win);
  const panel = (p) => win.querySelector('.fxp[data-p="' + p + '"]');
  let tab = "strip";
  function showTab(t) {
    tab = t;
    win.querySelectorAll(".fxtab").forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    win.querySelectorAll(".fxp").forEach((p) => p.classList.toggle("show", p.dataset.p === t));
    showStrip();
  }
  function showStrip() {
    const s = currentScreen;
    Object.keys(INSTR).forEach(
      (k) => (document.getElementById(INSTR[k].id).style.display = +k === s ? "" : "none"),
    );
    $("#fxPadNote").style.display = INSTR[s] ? "none" : "";
    win.querySelector('.fxtab[data-t="strip"]').textContent = INSTR[s] ? INSTR[s].name : "STRUMENTO";
  }
  function open() {
    showTab(tab);
    win.classList.add("show");
  }
  const close = () => win.classList.remove("show");
  win.querySelector(".fxh").onclick = (e) => {
    const b = e.target.closest(".fxtab");
    if (b) showTab(b.dataset.t);
  };
  $("#fxClose").onclick = close;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && win.classList.contains("show")) close();
  });
  window.vFx = { open, close, shared: () => shared };

  // ---------- building blocks ----------
  const row = (host, id) => {
    const r = document.createElement("div");
    r.className = "fxrow";
    if (id) r.id = id;
    host.appendChild(r);
    return r;
  };
  const section = (host, text) => {
    const h = document.createElement("div");
    h.className = "fxsec";
    h.textContent = text;
    host.appendChild(h);
  };
  // buttons that show a state; refreshed with the knobs (renders) when a program changes
  function buttons(host, items, isOn, onClick) {
    const box = document.createElement("div");
    box.className = "fxbtns";
    items.forEach(([label, value]) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = label;
      b.onclick = () => {
        onClick(value);
        paint();
      };
      b._v = value;
      box.appendChild(b);
    });
    const paint = () => box.querySelectorAll("button").forEach((b) => b.classList.toggle("on", !!isOn(b._v)));
    renders.push(paint);
    paint();
    host.appendChild(box);
    return box;
  }

  // ---------- STRUMENTO: one block per instrument, only the one on screen is visible ----------
  Object.keys(INSTR).forEach((k) => {
    const s = +k,
      I = INSTR[s],
      box = document.createElement("div");
    box.id = I.id;
    panel("strip").appendChild(box);
    section(box, "MANDATE AGLI ECHI");
    const r1 = row(box, I.id + "S");
    const sendKnob = (label, key) =>
      knob(r1, {
        label,
        min: 0,
        max: 1,
        def: 0,
        get: () => strip(s)[key],
        set: (v) => setStrip(s, key, v),
        fmt: pct,
      });
    sendKnob("ECO 1", "send1");
    sendKnob("ECO 2", "send2");
    section(box, "ENSEMBLE");
    buttons(
      box,
      [
        ["ENSEMBLE", "ens"],
        ["I", "I"],
        ["II", "II"],
        ["I+II", "I+II"],
      ],
      (v) => (v === "ens" ? strip(s).ens : strip(s).ens && strip(s).ensP.mode === v),
      (v) => {
        if (v === "ens") setStrip(s, "ens", !strip(s).ens);
        else {
          setStrip(s, "ensP.mode", v);
          if (!strip(s).ens) setStrip(s, "ens", true);
        }
      },
    );
    const r2 = row(box, I.id + "E");
    const ensKnob = (label, key, fmt) =>
      knob(r2, {
        label,
        min: 0,
        max: 1,
        def: FX.ENSEMBLE_DEFAULTS[key],
        get: () => strip(s).ensP[key],
        set: (v) => setStrip(s, "ensP." + key, v),
        fmt: fmt || pct,
      });
    ensKnob("PROFONDITÀ", "depth");
    ensKnob("VELOCITÀ", "rate");
    ensKnob("AMPIEZZA", "width");
    ensKnob("TONO", "tone");
    ensKnob("LIVELLO", "level");
    ensKnob("FRUSCIO", "noise");
  });

  // ---------- R-ECHO ----------
  {
    const host = panel("recho"),
      R = "rEcho",
      get = (k) => () => shared[R][k],
      set = (k) => (v) => setShared(R, k, v);
    const meta = document.createElement("span");
    meta.className = "fxmeta";
    const paintMeta = () => {
      const p = shared[R],
        T = FX.rEchoHeadTime(p.rate),
        r = p.ratio === "old" ? [1, 1.86, 2.74] : [1, 2, 3];
      meta.textContent = "testine " + r.map((x) => Math.round(T * x * 1000)).join(" · ") + " ms";
    };
    renders.push(paintMeta);
    section(host, "ECO");
    const r1 = row(host, "fxREcho");
    const k = (label, key, o) =>
      knob(
        r1,
        Object.assign(
          {
            label,
            min: 0,
            max: 1,
            def: FX.R_ECHO_DEFAULTS[key],
            get: get(key),
            set: set(key),
            fmt: pct,
            after: paintMeta,
          },
          o,
        ),
      );
    k("MODO", "mode", { min: 1, max: 12, step: 1, fmt: (v) => v + " · " + FX.rEchoMode(v) });
    k("VELOCITÀ", "rate", { fmt: (v) => Math.round(FX.rEchoHeadTime(v) * 1000) + " ms" });
    k("RIPETIZIONI", "repeat", { fmt: (v) => FX.rEchoRepeats(v) + " · " + pct(v) });
    k("ECO", "echo");
    k("RIVERBERO", "spring");
    k("INGRESSO", "inLvl");
    k("USCITA", "outLvl");
    buttons(
      host,
      [
        ["1·2·3", "reg"],
        ["D'EPOCA", "old"],
        ["BYPASS", "bypass"],
        ["TAP", "tap"],
      ],
      (v) => (v === "bypass" ? shared[R].bypass : v === "tap" ? false : shared[R].ratio === v),
      (v) => {
        if (v === "bypass") setShared(R, "bypass", !shared[R].bypass);
        else if (v === "tap") {
          if (fxRack && fxRack.rEcho.tap() != null) {
            shared[R].rate = fxRack.rEcho.params.rate;
            saveShared();
            renders.forEach((f) => f());
          }
        } else setShared(R, "ratio", v);
        paintMeta();
      },
    ).appendChild(meta);
    section(host, "SUONO DEL NASTRO");
    const r2 = row(host, "fxREchoT");
    const k2 = (label, key, o) =>
      knob(
        r2,
        Object.assign(
          { label, min: 0, max: 1, def: FX.R_ECHO_DEFAULTS[key], get: get(key), set: set(key), fmt: pct },
          o,
        ),
      );
    k2("DRIVE", "drive");
    k2("SATURAZIONE", "sat");
    k2("WOW E FLUTTER", "wow");
    k2("AMPIEZZA ECO", "width");
    k2("EQ BASSI", "bass", { fmt: db });
    k2("EQ ACUTI", "treble", { fmt: db });
    k2("USURA NASTRO", "wear");
    k2("FRUSCIO", "hiss");
    paintMeta();
  }

  // ---------- TAMBURO ----------
  {
    const host = panel("drum"),
      D = "drum",
      get = (k) => () => shared[D][k],
      set = (k) => (v) => setShared(D, k, v);
    section(host, "TESTINE");
    buttons(
      host,
      [
        ["T1", "h1"],
        ["T2", "h2"],
        ["T3", "h3"],
        ["T4", "h4"],
        ["TAP", "tap"],
      ],
      (v) => v !== "tap" && shared[D][v],
      (v) => {
        if (v !== "tap") setShared(D, v, !shared[D][v]);
        else if (fxRack && fxRack.drum.tap() != null) {
          shared[D].speed = fxRack.drum.params.speed;
          saveShared();
          renders.forEach((f) => f());
        }
      },
    );
    const r1 = row(host, "fxDrum");
    const k = (label, key, o) =>
      knob(
        r1,
        Object.assign(
          { label, min: 0, max: 1, def: FX.DRUM_DEFAULTS[key], get: get(key), set: set(key), fmt: pct },
          o,
        ),
      );
    k("VELOCITÀ", "speed", { fmt: (v) => Math.round(FX.drumHeadTime(v) * 1000) + " ms" });
    k("RIPETIZIONI", "repeat", { fmt: (v) => FX.drumRepeats(v) + " · " + pct(v) });
    k("SWELL", "swell");
    k("LIVELLO", "level");
    k("DRIVE", "drive");
    k("TONO", "tone");
    k("MOTORE", "wobble");
    k("AMPIEZZA", "width");
  }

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
