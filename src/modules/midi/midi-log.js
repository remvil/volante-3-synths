// ------------------------------------------------------------------------------------------------
// MIDI log for diagnostics: a click on the version shows what arrives and where it goes.
// ------------------------------------------------------------------------------------------------

import { analyser, initAudio } from "../audio/engine.js";
import { drumPrograms, replaceSaveDrumPrograms, saveDrumPrograms } from "../instruments/drumpad/programs.js";
import { vLive } from "../live/live-page.js";
import { addMidiLayer } from "./dispatch.js";
import { midiInit, midiInputs, replaceMidiInit } from "./input.js";
import { vKbd } from "./keyboards.js";
import { midiAccess, midiMap, replaceSaveMidiMap, saveMidiMap } from "./map.js";
import {
  replaceSendToSlMk3,
  replaceSetSlDisplay,
  sendToSlMk3,
  setSlDisplay,
  slAllOutputs,
  slDisplayOn,
  slMk3Active,
  slMk3Outputs,
} from "./sl-mk3.js";
import { t } from "../../i18n/index.js";
import { animate } from "../effects/common/panel-kit.js";
import { makeDetachable } from "../ui/detach.js";
import { knobRegistry } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import { currentScreen } from "../ui/screens.js";

export let vMidiLog;

/**
 * At start: builds the MIDI log window (click on the version) and logs messages, link changes, the
 * SL display and keyboards plugged in and out.
 */
export function init() {
  const LOG = [],
    MAX = 500;
  let box = null,
    sep = null; // the log in a window of its own (ui/detach.js)
  const ts = () => {
    const d = new Date();
    return d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0");
  };
  const prof = (src) => {
    try {
      return vKbd ? vKbd.prof(src) : "";
    } catch (_) {
      return "";
    }
  };
  // dove finisce un controllo: prima il collegamento della tastiera, poi quello globale, poi quello dello strumento visibile
  function routeOf(p, ch, cc) {
    const k = ch + ":" + cc;
    const id =
      (p && midiMap["K" + p + "|" + k]) || midiMap["G|" + k] || midiMap[currentScreen + "|" + k] || null;
    if (!id) {
      const m = p === "MPK" && vKbd && vKbd.mpk && vKbd.mpk();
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
        L = vLive && vLive.get();
      const d = L && L.panels[L.cur].slots[i];
      if (!knobRegistry[id]) return "LIVE " + (i + 1) + ": POSTO VUOTO, nessun controllo nel posto";
      return "LIVE " + (i + 1) + " → " + (d ? "controllo presente" : "?");
    }
    if (!knobRegistry[id]) return id + ": controllo non presente in questo strumento";
    return "OK → " + (knobRegistry[id].o.label || id);
  }
  function logRow(src, d) {
    const ty = d[0] & 0xf0,
      ch = (d[0] & 15) + 1,
      a = d[1],
      b = d[2],
      p = prof(src);
    const port = (src && src.name) || "?";
    if (ty === 0xb0)
      return {
        t: ts(),
        port,
        p,
        msg: "CC " + a + " = " + b + " (canale " + ch + ")",
        outcome: routeOf(p, ch, a),
      };
    if (ty === 0x90 && b > 0) {
      const j =
        typeof drumPrograms !== "undefined" && drumPrograms.padMidi
          ? drumPrograms.padMidi.findIndex((x) => x && x.ch === ch && x.note === a)
          : -1;
      return {
        t: ts(),
        port,
        p,
        msg: "NOTA " + a + " vel " + b + " (canale " + ch + ")",
        outcome:
          j >= 0
            ? "DRUMPAD " + (j + 1) + " (pad imparato su questa nota: suona da ogni schermata)"
            : "nessun pad del drumpad su questa nota",
      };
    }
    if (ty === 0x80 || ty === 0x90)
      return { t: ts(), port, p, msg: "NOTA OFF " + a + " (canale " + ch + ")", outcome: "" };
    if (ty === 0xe0) return { t: ts(), port, p, msg: "PITCH BEND (canale " + ch + ")", outcome: "" };
    if (ty === 0xc0)
      return { t: ts(), port, p, msg: "PROGRAM CHANGE " + a + " (canale " + ch + ")", outcome: "" };
    return null;
  }
  function push(r) {
    LOG.push(r);
    if (LOG.length > MAX) LOG.shift();
    if (box && box.style.display !== "none") draw();
  }
  function note(text) {
    push({ t: ts(), port: "", p: "", msg: text, outcome: "", ev: 1 });
  }
  const logText = () =>
    LOG.map(
      (r) =>
        r.t +
        " " +
        (r.ev ? "● " : r.port + (r.p ? " [" + r.p + "]" : "") + " ") +
        r.msg +
        (r.outcome ? "  → " + r.outcome : ""),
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
  replaceSaveMidiMap(function () {
    const r = oSaveM.apply(this, arguments);
    try {
      const n = JSON.stringify(midiMap);
      if (n !== snapM) {
        diffM(snapM, n, "collegamento ");
        snapM = n;
      }
    } catch (_) {}
    return r;
  });
  const oSavePD = saveDrumPrograms;
  replaceSaveDrumPrograms(function () {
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
  });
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
              const r = { t: ts(), port: "", p: "", msg: base, outcome: "", ev: 1, out: 1 };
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
  const oSl3Send = sendToSlMk3;
  replaceSendToSlMk3(function () {
    patchOuts();
    return oSl3Send.apply(this, arguments);
  });
  const oSlEn = setSlDisplay;
  replaceSetSlDisplay(async function (on) {
    const r = await oSlEn.apply(this, arguments);
    try {
      patchOuts();
      note(
        "DISPLAY SL (automatico) " +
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
          (slMk3Outputs()
            .map((o) => o.name)
            .join(", ") || "nessuna"),
      );
    } catch (_) {}
    return r;
  });
  // tastiere collegate o scollegate
  const oInit = midiInit;
  let hooked = null;
  replaceMidiInit(async function () {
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
  });
  addMidiLayer(function (ev, next) {
    try {
      const d = ev && ev.data;
      if (d && d.length && d[0] < 0xf0) {
        const src = ev.currentTarget || ev.target,
          r = logRow(src, d);
        if (vKbd && vKbd.blocked(src, d)) {
          if (r) {
            r.outcome = "IGNORATO: hai scelto " + vKbd.route().G + " come tastiera";
            push(r);
          }
          return;
        }
        if (r) push(r);
      }
    } catch (_) {}
    return next(ev);
  });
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
                : '<span class="lg-p">' + r.port + (r.p ? " [" + r.p + "]" : "")) +
              "</span> " +
              r.msg +
              (r.outcome ? '<br><span class="lg-e">   → ' + r.outcome + "</span>" : "") +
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
        '<div class="lg-h"><b>REGISTRO MIDI</b><button id="lgWave">ONDA</button><button id="lgCopy">COPIA</button><button id="lgClr">' +
        t("synth.clear") +
        '</button><button id="lgX">' +
        t("nav.close") +
        '</button></div><div class="lg-ports"></div><div class="lg-rows"></div>';
      document.body.appendChild(box);
      // CHIUDI: if the log is in its own window, the window closes too
      box.querySelector("#lgX").onclick = () => {
        if (sep.detached()) sep.attach();
        box.style.display = "none";
      };
      sep = makeDetachable(box, box.querySelector(".lg-h"), {
        name: "midilog",
        title: t("detach.midiLogTitle"),
        close: box.querySelector("#lgX"),
        width: 720,
        height: 560,
        onAttach: (closedByUser) => {
          box.style.display = closedByUser ? "none" : "flex";
          draw();
        },
      });
      box.querySelector("#lgClr").onclick = () => {
        LOG.length = 0;
        draw();
      };
      box.querySelector("#lgCopy").onclick = async () => {
        // from the document the log is in: the main page or its own window
        const txt = logText(),
          doc = box.ownerDocument;
        try {
          await doc.defaultView.navigator.clipboard.writeText(txt);
        } catch (_) {
          const a = doc.createElement("textarea");
          a.value = txt;
          doc.body.appendChild(a);
          a.select();
          try {
            doc.execCommand("copy");
          } catch (_) {}
          a.remove();
        }
        toast("Registro copiato negli appunti", 2000);
      };
      box.querySelector("#lgWave").onclick = () => waveToggle();
    }
    box.style.display = "flex";
    draw();
    if (sep.detached()) sep.focus();
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest && e.target.closest(".brand small,.pbrand small");
    if (t && /V\d/.test(t.textContent)) open();
  });
  // ---------- finestra con la forma d'onda reale in uscita (si disegna solo mentre è aperta) ----------
  let wbox = null,
    wsep = null,
    wstop = null;
  function waveHide() {
    wbox.style.display = "none";
    if (wstop) wstop();
    wstop = null;
  }
  function waveToggle() {
    if (wbox && wbox.style.display !== "none") {
      // CHIUDI (✕): if the wave is in a window of its own, that window closes too
      if (wsep.detached()) wsep.attach();
      waveHide();
      return;
    }
    if (!wbox) {
      wbox = document.createElement("div");
      wbox.id = "waveBox";
      wbox.innerHTML =
        '<style>#waveBox{position:fixed;left:14px;bottom:14px;width:min(520px,calc(100vw - 28px));z-index:9100;background:#0a0f0a;border:2px solid #5dff9a;border-radius:6px;box-shadow:0 14px 40px #000c;font:12px "IBM Plex Mono",monospace;color:#5dff9a}#waveBox .wh{display:flex;align-items:center;gap:6px;padding:6px 10px;border-bottom:1px solid #1d4a2c}#waveBox .wh b{flex:1;letter-spacing:2px}#waveBox button{background:#0f2417;color:#5dff9a;border:1px solid #5dff9a;border-radius:4px;padding:3px 10px;font:inherit;cursor:pointer}#waveBox canvas{display:block;width:100%;height:200px}#waveBox.vdetached{display:flex!important;flex-direction:column}#waveBox.vdetached canvas{flex:1;height:auto;min-height:0}</style><div class="wh"><b>ONDA REALE IN USCITA</b><button id="wvX">' +
        t("nav.close") +
        "</button></div><canvas></canvas>";
      document.body.appendChild(wbox);
      wbox.querySelector("#wvX").onclick = waveToggle;
      wsep = makeDetachable(wbox, wbox.querySelector(".wh"), {
        name: "wave",
        title: t("detach.waveTitle"),
        close: wbox.querySelector("#wvX"),
        width: 760,
        height: 340,
        onAttach: (closedByUser) => {
          if (closedByUser) waveHide();
        },
      });
    }
    wbox.style.display = "block";
    initAudio();
    const c = wbox.querySelector("canvas"),
      g = c.getContext("2d");
    const fr = () => {
      if (!analyser) return;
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
    };
    if (wstop) wstop();
    wstop = animate(c, fr);
  }
  vMidiLog = { open, lines: LOG, note, text: logText, wave: waveToggle };
}
