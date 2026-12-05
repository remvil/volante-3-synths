// ===== registro MIDI (diagnostica): un clic sulla scritta della versione mostra cosa arriva e dove va =====
// ------------------------------------------------------------------------------------------------
// Registro MIDI per la diagnostica (clic sulla versione), finestre trascinabili del registro e
// dell'onda in uscita.
//
// Usa da altri file:
//   core/02-audio.js: analyser, initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: currentScreen, drumPrograms, saveDrumPrograms.
//   core/08-midi.js: midiAccess, midiInit, midiInputs, midiMap, onMidi, saveMidiMap, toast.
//   core/10-display-sl-mk2.js: sendToSlMk2, setSlDisplay, slAllOutputs, slDisplayOn, slOutputs.
//   core/11-display-sl-mk3.js: sendToSlMk3, slMk3Active, slMk3Outputs.
//
// Cambia variabili o sostituisce funzioni di altri file: midiInit, onMidi, saveDrumPrograms,
//   saveMidiMap, sendToSlMk2, sendToSlMk3, setSlDisplay.
// ------------------------------------------------------------------------------------------------
(function () {
  const LOG = [],
    MAX = 500;
  let box = null;
  const ts = () => {
    const d = new Date();
    return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
  };
  const prof = (src) => {
    try {
      return window.vKbd ? vKbd.prof(src) : "";
    } catch (_) {
      return "";
    }
  };
  // dove finisce un controllo: prima il collegamento della tastiera, poi quello globale, poi quello dello strumento visibile
  function dove(p, ch, cc) {
    const k = ch + ":" + cc;
    const id =
      (p && midiMap["K" + p + "|" + k]) || midiMap["G|" + k] || midiMap[currentScreen + "|" + k] || null;
    if (!id) {
      const m = p === "MPK" && window.vKbd && vKbd.mpk && vKbd.mpk();
      const j = m && m.knobs ? m.knobs.findIndex((x) => x && x.ch === ch && x.cc === cc) : -1;
      if (j >= 0)
        return (
          "manopola " +
          (j + 1) +
          " della MPK → fila live, posto " +
          (j + 1) +
          " dello strumento visibile (predefinito)"
        );
      return "nessun collegamento (imparalo con MIDI › LEARN o con ? › MAPPA)";
    }
    if (id.startsWith("live:")) {
      const i = +id.slice(5),
        L = window.vLive && vLive.get();
      const d = L && L.panels[L.cur].slots[i];
      if (!knobRegistry[id]) return "LIVE " + (i + 1) + ": POSTO VUOTO, nessun controllo nel posto";
      return "LIVE " + (i + 1) + " → " + (d ? "controllo presente" : "?");
    }
    if (!knobRegistry[id]) return id + ": controllo non presente in questo strumento";
    return "OK → " + (knobRegistry[id].o.label || id);
  }
  function riga(src, d) {
    const ty = d[0] & 0xf0,
      ch = (d[0] & 15) + 1,
      a = d[1],
      b = d[2],
      p = prof(src);
    const porta = (src && src.name) || "?";
    if (ty === 0xb0)
      return {
        t: ts(),
        porta,
        p,
        msg: "CC " + a + " = " + b + " (canale " + ch + ")",
        esito: dove(p, ch, a),
      };
    if (ty === 0x90 && b > 0) {
      const j =
        typeof drumPrograms !== "undefined" && drumPrograms.padMidi
          ? drumPrograms.padMidi.findIndex((x) => x && x.ch === ch && x.note === a)
          : -1;
      return {
        t: ts(),
        porta,
        p,
        msg: "NOTA " + a + " vel " + b + " (canale " + ch + ")",
        esito:
          j >= 0
            ? "DRUMPAD " + (j + 1) + " (pad imparato su questa nota: suona da ogni schermata)"
            : "nessun pad del drumpad su questa nota",
      };
    }
    if (ty === 0x80 || ty === 0x90)
      return { t: ts(), porta, p, msg: "NOTA OFF " + a + " (canale " + ch + ")", esito: "" };
    if (ty === 0xe0) return { t: ts(), porta, p, msg: "PITCH BEND (canale " + ch + ")", esito: "" };
    if (ty === 0xc0)
      return { t: ts(), porta, p, msg: "PROGRAM CHANGE " + a + " (canale " + ch + ")", esito: "" };
    return null;
  }
  function push(r) {
    LOG.push(r);
    if (LOG.length > MAX) LOG.shift();
    if (box && box.style.display !== "none") draw();
  }
  function note(text) {
    push({ t: ts(), porta: "", p: "", msg: text, esito: "", ev: 1 });
  }
  const testo = () =>
    LOG.map(
      (r) =>
        r.t +
        " " +
        (r.ev ? "● " : r.porta + (r.p ? " [" + r.p + "]" : "") + " ") +
        r.msg +
        (r.esito ? "  → " + r.esito : ""),
    ).join("\n");
  // collegamenti creati o tolti: una riga solo quando cambiano (nessun polling)
  let snapM = JSON.stringify(midiMap),
    snapP = JSON.stringify(drumPrograms.padMidi);
  function diffM(a, b, pre) {
    const A = JSON.parse(a),
      B = JSON.parse(b);
    Object.keys(B).forEach((k) => {
      if (A[k] !== B[k]) note(pre + k + " → " + B[k]);
    });
    Object.keys(A).forEach((k) => {
      if (!(k in B)) note(pre + "tolto " + k + " (era " + A[k] + ")");
    });
  }
  const oSaveM = saveMidiMap;
  saveMidiMap = function () {
    const r = oSaveM.apply(this, arguments);
    try {
      const n = JSON.stringify(midiMap);
      if (n !== snapM) {
        diffM(snapM, n, "collegamento ");
        snapM = n;
      }
    } catch (_) {}
    return r;
  };
  const oSavePD = saveDrumPrograms;
  saveDrumPrograms = function () {
    const r = oSavePD.apply(this, arguments);
    try {
      const n = JSON.stringify(drumPrograms.padMidi),
        A = JSON.parse(snapP),
        B = JSON.parse(n);
      if (n !== snapP) {
        B.forEach((m, i) => {
          const o = A[i];
          if (JSON.stringify(o) !== JSON.stringify(m))
            note(
              m
                ? "PAD " + (i + 1) + " collegato alla nota " + m.note + " (canale " + m.ch + ")"
                : "PAD " + (i + 1) + " scollegato" + (o ? " (era nota " + o.note + ")" : ""),
            );
        });
        snapP = n;
      }
    } catch (_) {}
    return r;
  };
  // messaggi in uscita verso la SL (display SysEx): invio, byte iniziali e errore se il browser rifiuta
  const hex = (a) =>
    Array.from(a)
      .slice(0, 14)
      .map((x) => x.toString(16).padStart(2, "0"))
      .join(" ") + (a.length > 14 ? " …" : "");
  let lastOut = null;
  function patchOuts() {
    try {
      slAllOutputs().forEach((o) => {
        if (o.__vlog) return;
        o.__vlog = 1;
        const orig = o.send;
        o.send = function (data) {
          const d = Array.from(data || []);
          try {
            const t = d[0] === 0xf0 ? "SYSEX" : "MIDI",
              k = o.name + "|" + t + "|" + hex(d);
            if (lastOut && lastOut.k === k && LOG[LOG.length - 1] === lastOut.r) {
              lastOut.n++;
              lastOut.r.msg = lastOut.base + " ×" + lastOut.n;
            } else {
              const base = "INVIO → " + o.name + " · " + t + " " + d.length + " byte: " + hex(d);
              const r = { t: ts(), porta: "", p: "", msg: base, esito: "", ev: 1, out: 1 };
              push(r);
              lastOut = { k, r, n: 1, base };
            }
          } catch (_) {}
          try {
            return orig.apply(this, arguments);
          } catch (e) {
            note("ERRORE invio a " + o.name + ": " + ((e && e.message) || e));
            throw e;
          }
        };
      });
    } catch (_) {}
  }
  const oSlSend = sendToSlMk2;
  sendToSlMk2 = function () {
    patchOuts();
    return oSlSend.apply(this, arguments);
  };
  const oSl3Send = sendToSlMk3;
  sendToSlMk3 = function () {
    patchOuts();
    return oSl3Send.apply(this, arguments);
  };
  const oSlEn = setSlDisplay;
  setSlDisplay = async function (on) {
    const r = await oSlEn.apply(this, arguments);
    try {
      patchOuts();
      note(
        "DISPLAY SL " +
          (on ? "richiesto acceso" : "richiesto spento") +
          " → " +
          (slDisplayOn ? "acceso" : "spento (permesso SysEx negato o nessuna uscita)") +
          " · modo MkIII: " +
          (slMk3Active ? "sì" : "no") +
          " · uscite: " +
          (slAllOutputs()
            .map((o) => o.name)
            .join(", ") || "nessuna") +
          " · quelle usate: " +
          ((slMk3Active ? slMk3Outputs() : slOutputs()).map((o) => o.name).join(", ") || "nessuna"),
      );
    } catch (_) {}
    return r;
  };
  // tastiere collegate o scollegate
  const oInit = midiInit;
  let hooked = null;
  midiInit = async function () {
    const r = await oInit.apply(this, arguments);
    try {
      if (midiAccess && hooked !== midiAccess) {
        hooked = midiAccess;
        const o = midiAccess.onstatechange;
        midiAccess.onstatechange = function (ev) {
          try {
            const pt = ev && ev.port;
            if (pt && pt.type === "input")
              note("porta " + pt.name + ": " + (pt.state === "connected" ? "COLLEGATA" : "SCOLLEGATA"));
          } catch (_) {}
          return o && o.apply(this, arguments);
        };
      }
    } catch (_) {}
    return r;
  };
  const prev = onMidi;
  onMidi = function (ev) {
    try {
      const d = ev && ev.data;
      if (d && d.length && d[0] < 0xf0) {
        const src = ev.currentTarget || ev.target,
          r = riga(src, d);
        if (window.vKbd && vKbd.blocked(src, d)) {
          if (r) {
            r.esito = "IGNORATO: hai scelto " + vKbd.route().G + " come tastiera";
            push(r);
          }
          return;
        }
        if (r) push(r);
      }
    } catch (_) {}
    return prev(ev);
  };
  function draw() {
    if (!box) return;
    const ins = typeof midiInputs === "function" ? midiInputs().map((i) => i.name) : [];
    box.querySelector(".lg-ports").textContent = ins.length
      ? "Porte collegate: " + ins.join(" · ")
      : "Nessuna tastiera collegata";
    box.querySelector(".lg-rows").innerHTML = LOG.length
      ? LOG.slice()
          .reverse()
          .map(
            (r) =>
              '<div class="lg-r"><span class="lg-t">' +
              r.t +
              "</span> " +
              (r.ev
                ? '<span class="lg-n">● '
                : '<span class="lg-p">' + r.porta + (r.p ? " [" + r.p + "]" : "")) +
              "</span> " +
              r.msg +
              (r.esito ? '<br><span class="lg-e">   → ' + r.esito + "</span>" : "") +
              "</div>",
          )
          .join("")
      : '<div class="lg-r lg-e">Muovi una manopola o premi un tasto: qui compare cosa arriva.</div>';
  }
  function open() {
    if (!box) {
      box = document.createElement("div");
      box.id = "midiLog";
      box.innerHTML =
        '<style>#midiLog{position:fixed;right:14px;bottom:14px;width:min(640px,calc(100vw - 28px));max-height:62vh;z-index:9100;background:#0f0a06;color:#ffb35a;border:2px solid #ff9a3a;border-radius:6px;box-shadow:0 14px 40px #000c;font:13px/1.45 "IBM Plex Mono",monospace;display:flex;flex-direction:column}#midiLog .lg-h{display:flex;gap:8px;align-items:center;padding:8px 10px;border-bottom:1px solid #5a3a1a}#midiLog .lg-h b{flex:1;letter-spacing:2px}#midiLog .lg-h button{background:#2a1a0c;color:#ffb35a;border:1px solid #ff9a3a;border-radius:4px;padding:4px 10px;font:inherit;cursor:pointer}#midiLog .lg-ports{padding:6px 10px;color:#c9a27a;border-bottom:1px solid #3a2410}#midiLog .lg-rows{overflow:auto;padding:6px 10px}#midiLog .lg-r{padding:3px 0;border-bottom:1px dotted #3a2410}#midiLog .lg-t{color:#7a6a58}#midiLog .lg-p{color:#7fd3ff}#midiLog .lg-n{color:#9dff8a}#midiLog .lg-e{color:#e9e0cf}</style>' +
        '<div class="lg-h"><b>REGISTRO MIDI</b><button id="lgWave">ONDA</button><button id="lgCopy">COPIA</button><button id="lgClr">CANCELLA</button><button id="lgX">CHIUDI</button></div><div class="lg-ports"></div><div class="lg-rows"></div>';
      document.body.appendChild(box);
      box.querySelector("#lgX").onclick = () => {
        box.style.display = "none";
      };
      box.querySelector("#lgClr").onclick = () => {
        LOG.length = 0;
        draw();
      };
      box.querySelector("#lgCopy").onclick = async () => {
        const t = testo();
        try {
          await navigator.clipboard.writeText(t);
        } catch (_) {
          const a = document.createElement("textarea");
          a.value = t;
          document.body.appendChild(a);
          a.select();
          try {
            document.execCommand("copy");
          } catch (_) {}
          a.remove();
        }
        toast("Registro copiato negli appunti", 2000);
      };
      box.querySelector("#lgWave").onclick = () => waveToggle();
    }
    box.style.display = "flex";
    draw();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(".brand small,.pbrand small");
    if (t && /V\d/.test(t.textContent)) open();
  });
  // ---------- finestra con la forma d'onda reale in uscita (si disegna solo mentre è aperta) ----------
  let wbox = null,
    wraf = 0;
  function waveToggle() {
    if (wbox && wbox.style.display !== "none") {
      wbox.style.display = "none";
      cancelAnimationFrame(wraf);
      return;
    }
    if (!wbox) {
      wbox = document.createElement("div");
      wbox.id = "waveBox";
      wbox.innerHTML =
        '<style>#waveBox{position:fixed;left:14px;bottom:14px;width:min(520px,calc(100vw - 28px));z-index:9100;background:#0a0f0a;border:2px solid #5dff9a;border-radius:6px;box-shadow:0 14px 40px #000c;font:12px "IBM Plex Mono",monospace;color:#5dff9a}#waveBox .wh{display:flex;align-items:center;padding:6px 10px;border-bottom:1px solid #1d4a2c}#waveBox .wh b{flex:1;letter-spacing:2px}#waveBox button{background:#0f2417;color:#5dff9a;border:1px solid #5dff9a;border-radius:4px;padding:3px 10px;font:inherit;cursor:pointer}#waveBox canvas{display:block;width:100%;height:200px}</style><div class="wh"><b>ONDA REALE IN USCITA</b><button>CHIUDI</button></div><canvas></canvas>';
      document.body.appendChild(wbox);
      wbox.querySelector("button").onclick = waveToggle;
    }
    wbox.style.display = "block";
    initAudio();
    const c = wbox.querySelector("canvas"),
      g = c.getContext("2d");
    const fr = () => {
      if (!analyser) {
        wraf = requestAnimationFrame(fr);
        return;
      }
      const w = (c.width = c.clientWidth * devicePixelRatio),
        h = (c.height = c.clientHeight * devicePixelRatio),
        buf = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(buf);
      let st = 0;
      for (let i = 1; i < buf.length / 2; i++)
        if (buf[i - 1] < 128 && buf[i] >= 128) {
          st = i;
          break;
        }
      g.strokeStyle = "#1d4a2c";
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, h / 2);
      g.lineTo(w, h / 2);
      g.stroke();
      g.strokeStyle = "#5dff9a";
      g.lineWidth = 1.6 * devicePixelRatio;
      g.beginPath();
      const n = buf.length / 2;
      for (let i = 0; i < n; i++) {
        const x = (i / n) * w,
          y = h / 2 + ((buf[st + i] - 128) / 128) * h * 0.45;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.stroke();
      wraf = requestAnimationFrame(fr);
    };
    fr();
  }
  window.vMidiLog = { open, lines: LOG, note, text: testo, wave: waveToggle };
})();

// ===== V2.7.2 · barra MIDI comune Synth / Poli 8 (vista Mac) =====
(function () {
  const $ = (q) => document.querySelector(q);
  const defs = [
    {
      s: 0,
      live: () => $("#presets") && $("#presets").nextElementSibling,
      left: ["#midiS", "#slBtn", "#midiReset", '.kbdrow[data-s="0"]'],
      right: [],
    },
    {
      s: 2,
      live: () => $("#polyScreen .ytabs") && $("#polyScreen .ytabs").nextElementSibling,
      left: ["#midiY", "#slBtnY", "#yMidiReset", '.kbdrow[data-s="2"]'],
      right: ["#yOctWrap", "#yHold", "#yUni", "#yStop"],
    },
  ];
  // il gruppo OTT del Poli 8 e' sciolto nella riga: lo racchiudo per poterlo spostare
  const yd = $("#yOctDn");
  if (yd && !$("#yOctWrap")) {
    const w = document.createElement("span");
    w.id = "yOctWrap";
    w.className = "oct";
    const lab = yd.previousElementSibling;
    yd.parentNode.insertBefore(w, lab && lab.classList.contains("lab") ? lab : yd);
    [lab && lab.classList.contains("lab") ? lab : null, yd, $("#yOctV"), $("#yOctUp")].forEach(
      (e) => e && w.appendChild(e),
    );
  }
  defs.forEach((d) => {
    const live = d.live();
    if (!live || !live.classList.contains("live")) return;
    const bar = document.createElement("div");
    bar.className = "mbar";
    bar.dataset.s = d.s;
    const R = document.createElement("div");
    R.className = "mright";
    live.insertAdjacentElement("beforebegin", bar);
    bar.appendChild(R);
    d.bar = bar;
    d.R = R;
    d.home = new Map();
  });
  function place() {
    const desk = document.body.classList.contains("desk");
    defs.forEach((d) => {
      if (!d.bar) return;
      const items = [...d.left.map((q) => [q, d.bar, d.R]), ...d.right.map((q) => [q, d.R, null])];
      items.forEach(([q, host, before]) => {
        const e = $(q);
        if (!e) return;
        if (desk) {
          if (!d.home.has(e)) d.home.set(e, [e.parentNode, e.nextSibling]);
          if (e.parentNode !== host) host.insertBefore(e, before);
        } else if (d.home.has(e)) {
          const [p, n] = d.home.get(e);
          if (e.parentNode !== p) p.insertBefore(e, n && n.parentNode === p ? n : null);
        }
      });
    });
    if (window.fitAll) requestAnimationFrame(fitAll);
  }
  new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => setTimeout(place, 0));
  place();
})();

// ===== V2.7.2 · banchi Synth sotto le sezioni + display Poli 8 con onda =====
(function () {
  const $ = (q) => document.querySelector(q);
  const pre = $("#presets"),
    dock = $("#dock");
  let home = null;
  function placeBank() {
    if (!pre || !dock) return;
    const desk = document.body.classList.contains("desk");
    if (desk) {
      if (!home) home = [pre.parentNode, pre.nextSibling];
      if (pre.nextElementSibling !== dock) {
        dock.insertAdjacentElement("beforebegin", pre);
      }
      pre.classList.add("mdock");
    } else if (home) {
      pre.classList.remove("mdock");
      if (pre.parentNode !== home[0] || pre.nextSibling !== home[1])
        home[0].insertBefore(pre, home[1] && home[1].parentNode === home[0] ? home[1] : null);
    }
    if (window.fitAll) requestAnimationFrame(fitAll);
  }
  new MutationObserver(placeBank).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  addEventListener("resize", () => setTimeout(placeBank, 0));
  placeBank();
  const lcd = $("#ylcd");
  if (!lcd) return;
  const cv = document.createElement("canvas");
  cv.id = "ylScope";
  lcd.insertBefore(cv, lcd.firstChild);
  const g = cv.getContext("2d");
  let buf = null;
  (function fr() {
    requestAnimationFrame(fr);
    if (typeof currentScreen === "undefined" || currentScreen !== 2 || document.hidden) return;
    let an = null;
    try {
      an = analyser;
    } catch (_) {}
    if (!an) return;
    if (!buf || buf.length !== an.fftSize) buf = new Uint8Array(an.fftSize);
    an.getByteTimeDomainData(buf);
    let pk = 0;
    for (let i = 0; i < buf.length; i += 4) {
      const d = Math.abs(buf[i] - 128);
      if (d > pk) pk = d;
    }
    if (pk > 3) window.vActT = performance.now();
    const act = performance.now() - (window.vActT || 0) < 1500;
    lcd.classList.toggle("wave", act);
    if (!act) return;
    const w = (cv.width = cv.clientWidth * devicePixelRatio),
      h = (cv.height = cv.clientHeight * devicePixelRatio);
    let st = 0;
    for (let i = 1; i < buf.length / 2; i++)
      if (buf[i - 1] < 128 && buf[i] >= 128) {
        st = i;
        break;
      }
    g.strokeStyle = "#ffb35a";
    g.shadowColor = "#ffb35a";
    g.shadowBlur = 8;
    g.lineWidth = 1.6 * devicePixelRatio;
    g.beginPath();
    const n = buf.length / 2;
    for (let i = 0; i < n; i++) {
      const x = (i / n) * w,
        y = h / 2 + ((buf[st + i] - 128) / 128) * h * 0.45;
      i ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  })();
})();

// ===== V2.7.2 · DASHBOARD LIVE: mostra / nasconde lo SHORTCUT LIVE =====
(function () {
  const $ = (q) => document.querySelector(q);
  const bars = [...document.querySelectorAll(".mbar")];
  if (!bars.length) return;
  let on = true;
  try {
    on = localStorage.getItem("v3lvShow") !== "0";
  } catch (_) {}
  const btns = [];
  function apply(anim) {
    document.querySelectorAll(".desk .live,.live").forEach((l) => {
      if (l.closest("#liveScreen")) return;
      l.classList.toggle("lvhide", !on);
    });
    btns.forEach((b) => {
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    [120, 520].forEach((t) =>
      setTimeout(() => {
        window.fitAll && fitAll();
      }, t),
    );
  }
  bars.forEach((bar) => {
    const b = document.createElement("button");
    b.className = "btn lvtog";
    b.textContent = "DASHBOARD LIVE";
    b.title = "Mostra o nascondi lo SHORTCUT LIVE (manopole 1–8 e fader)";
    b.onclick = () => {
      on = !on;
      try {
        localStorage.setItem("v3lvShow", on ? "1" : "0");
      } catch (_) {}
      apply(true);
    };
    bar.appendChild(b);
    btns.push(b);
  });
  const k = document.createElement("style");
  k.textContent = ".desk .live{transition:none}";
  document.head.appendChild(k);
  apply(false);
  requestAnimationFrame(() => requestAnimationFrame(() => k.remove()));
})();

// ===== V2.7.2 · finestre del registro MIDI e dell'onda: si trascinano dall'intestazione, la posizione resta =====
(function () {
  const KEY = "v3winpos";
  let POS = {};
  try {
    POS = JSON.parse(localStorage.getItem(KEY) || "{}") || {};
  } catch (_) {}
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(POS));
    } catch (_) {}
  };
  const lim = (v, max) => Math.min(Math.max(0, v), Math.max(0, max));
  function put(el, x, y) {
    el.style.right = "auto";
    el.style.bottom = "auto";
    el.style.left = lim(x, innerWidth - 80) + "px";
    el.style.top = lim(y, innerHeight - 44) + "px";
  }
  function attach(el, h, id) {
    if (el.dataset.drag) return;
    el.dataset.drag = "1";
    h.style.cursor = "move";
    h.style.touchAction = "none";
    h.style.userSelect = "none";
    h.title = "Trascina per spostare · doppio clic per rimetterla al suo posto";
    if (POS[id]) put(el, POS[id].x, POS[id].y);
    el.addEventListener("pointerdown", () => {
      window.vZ = (window.vZ || 9100) + 1;
      el.style.zIndex = window.vZ;
    });
    h.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button")) return;
      e.preventDefault();
      const r = el.getBoundingClientRect(),
        sx = e.clientX,
        sy = e.clientY,
        ox = r.left,
        oy = r.top;
      put(el, ox, oy);
      h.setPointerCapture(e.pointerId);
      const mv = (ev) => put(el, ox + ev.clientX - sx, oy + ev.clientY - sy);
      const up = () => {
        h.removeEventListener("pointermove", mv);
        h.removeEventListener("pointerup", up);
        h.removeEventListener("pointercancel", up);
        POS[id] = { x: parseFloat(el.style.left), y: parseFloat(el.style.top) };
        save();
      };
      h.addEventListener("pointermove", mv);
      h.addEventListener("pointerup", up);
      h.addEventListener("pointercancel", up);
    });
    h.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      delete POS[id];
      save();
      el.style.left = el.style.top = el.style.right = el.style.bottom = "";
    });
  }
  const find = () =>
    [
      ["midiLog", ".lg-h"],
      ["waveBox", ".wh"],
    ].forEach(([id, hs]) => {
      const el = document.getElementById(id),
        h = el && el.querySelector(hs);
      if (h) attach(el, h, id);
    });
  new MutationObserver(find).observe(document.body, { childList: true });
  find();
  addEventListener("resize", () =>
    ["midiLog", "waveBox"].forEach((id) => {
      const el = document.getElementById(id);
      if (el && POS[id] && el.style.left) put(el, parseFloat(el.style.left), parseFloat(el.style.top));
    }),
  );
})();
