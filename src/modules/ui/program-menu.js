// ------------------------------------------------------------------------------------------------
// Program menu on the display and live row shaped like the chosen keyboard.
// ------------------------------------------------------------------------------------------------

import { vMidiLog } from "../midi/midi-log.js";
import { initAudio } from "../audio/engine.js";
import { knob } from "../components/knob.js";
import { readJSON, readText, writeJSON } from "../core/storage.js";
import { clamp } from "../core/util.js";
import { bassState, loadBassPreset } from "../instruments/bass/engine.js";
import { BASS_PRESETS } from "../instruments/bass/presets.js";
import { setProg } from "../instruments/drumpad/edit.js";
import { curProg, drumPrograms } from "../instruments/drumpad/programs.js";
import {
  loadPolyProgram,
  polyProgramLabel,
  polyProgramName,
  polyState,
  renderPolyLcd,
} from "../instruments/poly8/engine.js";
import { DEFAULT_CC_POLY } from "../instruments/poly8/midi.js";
import { polyBankNames, renderPolyPrograms } from "../instruments/poly8/programs.js";
import { monoBank } from "../instruments/synth/banks.js";
import { openBankManager } from "./bank-manager.js";
import { catalogName } from "./control-catalog.js";
import { DEFAULT_CC_SYNTH } from "../midi/default-cc.js";
import { needMIDI } from "../midi/input.js";
import { vKbd } from "../midi/keyboards.js";
import { armKnobForLearn, renderCcBadges } from "../midi/learn-arm.js";
import { vTg } from "../midi/learn-switches.js";
import { learnMode, midiMap, saveMidiMap, afterSaveMidiMap } from "../midi/map.js";
import { $, knobRegistry } from "./dom.js";
import { currentScreen, afterScreenChange } from "./screens.js";
import { toast } from "./toast.js";
import { fitAll } from "./wide-view.js";
import { t, tName } from "../../i18n/index.js";

export let vRow, vRowLabels;

/**
 * At start: adds the program menu to the displays of Poli 8 and Pad, and shapes the live row like
 * the chosen keyboard.
 */
export function init() {
  // ---------- menu dei programmi (MINI, SAMP, POLI e BASS: clic sul display della testata) ----------
  const dd = document.createElement("div");
  dd.className = "progdd";
  dd.setAttribute("role", "listbox");
  document.body.appendChild(dd);
  let ddFor = null,
    ddBank = 0;
  function ddClose() {
    dd.classList.remove("show");
    ddFor = null;
  }
  function ddPlace(btn) {
    const r = btn.getBoundingClientRect();
    dd.style.left = r.left + "px";
    dd.style.top = r.bottom + 6 + "px";
    dd.style.width = Math.max(380, Math.min(r.width, 620)) + "px";
    dd.style.maxHeight = Math.max(200, innerHeight - r.bottom - 20) + "px";
  }
  function ddR() {
    if (ddFor === "poly") {
      dd.innerHTML =
        '<div class="pdbk">' +
        polyBankNames()
          .map(
            (n, k) =>
              '<button data-b="' +
              k +
              '" class="' +
              (k === ddBank ? "on" : "") +
              '" title="' +
              n +
              '">' +
              t("fmt.bankNumber", k + 1) +
              "</button>",
          )
          .join("") +
        "</div>" +
        Array.from({ length: 8 }, (_, j) => {
          const i = ddBank * 8 + j;
          return (
            '<button class="pdit' +
            (i === polyState.cur ? " on" : "") +
            '" data-i="' +
            i +
            '" role="option"><b>' +
            polyProgramLabel(i) +
            "</b>" +
            tName(polyProgramName(i)) +
            "</button>"
          );
        }).join("") +
        '<button class="pdall">' +
        t("ui.allPrograms") +
        "</button>";
    } else if (ddFor === "mono") {
      // i banchi da 8 suoni, come i SUONI del pannello
      const cur = monoBank.get().cur;
      dd.innerHTML =
        '<div class="pdbk">' +
        Array.from({ length: monoBank.ops.count() }, (_, k) => k)
          .map(
            (k) =>
              '<button data-b="' +
              k +
              '" class="' +
              (k === ddBank ? "on" : "") +
              '" title="' +
              monoBank.ops.bankName(k) +
              '">' +
              t("fmt.bankNumber", k + 1) +
              "</button>",
          )
          .join("") +
        "</div>" +
        Array.from({ length: 8 }, (_, j) => {
          const i = ddBank * 8 + j;
          return (
            '<button class="pdit' +
            (i === cur ? " on" : "") +
            '" data-i="' +
            i +
            '" role="option"><b>' +
            (ddBank + 1) +
            "·" +
            (j + 1) +
            "</b>" +
            monoBank.ops.name(i) +
            "</button>"
          );
        }).join("") +
        '<button class="pdall">' +
        t("ui.allPrograms") +
        "</button>";
    } else if (ddFor === "bass") {
      dd.innerHTML = BASS_PRESETS.map(
        ([n], i) =>
          '<button class="pdit' +
          (i === bassState.cur ? " on" : "") +
          '" data-i="' +
          i +
          '" role="option"><b>' +
          String(i + 1).padStart(2, "0") +
          "</b>" +
          n +
          "</button>",
      ).join("");
    } else {
      dd.innerHTML =
        drumPrograms.progs
          .map(
            (p, i) =>
              '<button class="pdit' +
              (i === drumPrograms.cur ? " on" : "") +
              '" data-i="' +
              i +
              '" role="option"><b>P' +
              String(i + 1).padStart(2, "0") +
              "</b>" +
              p.name +
              "</button>",
          )
          .join("") +
        '<button class="pdall">' +
        t("ui.allPrograms") +
        "</button>";
    }
  }
  function ddOpen(kind, btn) {
    if (ddFor === kind) {
      ddClose();
      return;
    }
    ddFor = kind;
    ddBank =
      kind === "poly"
        ? Math.floor(polyState.cur / 8)
        : kind === "mono" && monoBank
          ? Math.floor(monoBank.get().cur / 8)
          : 0;
    ddR();
    ddPlace(btn);
    dd.classList.add("show");
  }
  const yl = $("#ylcd"),
    pl = $("#lcdBtn"),
    yOld = yl.onclick,
    pOld = pl.onclick;
  yl.onclick = (e) => {
    e.stopPropagation();
    initAudio();
    ddOpen("poly", yl);
  };
  pl.onclick = (e) => {
    e.stopPropagation();
    initAudio();
    ddOpen("pad", pl);
  };
  const bl = $("#blcd");
  bl.onclick = (e) => {
    e.stopPropagation();
    initAudio();
    ddOpen("bass", bl);
  };
  // MINI: il display con l'oscilloscopio apre i suoni (anche con Invio o spazio)
  const sd = $("#sDisp");
  sd.onclick = (e) => {
    e.stopPropagation();
    if (!monoBank) return;
    initAudio();
    ddOpen("mono", sd);
  };
  // doppio clic sul display di MINI, POLI e BASS: apre ONDA (i due clic aprono e richiudono il menu)
  [sd, yl, bl].forEach((el) => el.addEventListener("dblclick", () => vMidiLog && vMidiLog.waveOpen()));
  sd.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    e.stopPropagation();
    sd.click();
  });
  dd.addEventListener("click", (e) => {
    e.stopPropagation();
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.b != null) {
      ddBank = +b.dataset.b;
      ddR();
      return;
    }
    if (b.classList.contains("pdall")) {
      // TUTTI I PROGRAMMI: the bank manager (ui/bank-manager.js) for the Poli 8 and the MINI
      const k = ddFor;
      ddClose();
      if (k === "poly" || k === "mono") return openBankManager(k);
      (k === "bass" ? yOld : pOld) && (k === "bass" ? yOld : pOld)(e);
      return;
    }
    const i = +b.dataset.i;
    if (ddFor === "poly") {
      loadPolyProgram(i);
      try {
        renderPolyLcd();
        renderPolyPrograms();
      } catch (_) {}
    } else if (ddFor === "bass") loadBassPreset(i);
    else if (ddFor === "mono") monoBank.load(i);
    else setProg(i);
    ddClose();
  });
  addEventListener("click", (e) => {
    if (ddFor && !dd.contains(e.target)) ddClose();
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ddFor) ddClose();
  });

  // ---------- fila live a forma di tastiera ----------
  // il master sulla SL è il fader 8: un vecchio collegamento del master su una manopola 21–28 (ch 1 o 16) viene tolto
  try {
    let ch = 0;
    Object.keys(midiMap).forEach((k) => {
      if (/^G\|(1|16):2[1-8]$/.test(k) && midiMap[k] === "mix:Master:0") {
        delete midiMap[k];
        ch = 1;
      }
    });
    if (ch) saveMidiMap();
  } catch (_) {}
  const FORMS = ["MPK", "SL", "K3"],
    FNAME = { MPK: "MPK", SL: "SL49", K3: "TAST2" };
  const DEFS = { 0: DEFAULT_CC_SYNTH, 2: DEFAULT_CC_POLY };
  let FL = {};
  try {
    FL = readJSON("v3flt", {}) || {};
  } catch (_) {}
  const saveFL = () => {
    try {
      writeJSON("v3flt", FL);
    } catch (_) {}
  };
  const gsel = () => {
    try {
      return (vKbd && vKbd.route().G) || "TUTTE";
    } catch (_) {
      return "TUTTE";
    }
  };
  const formOf = (s) => {
    const g = gsel();
    if (g === "SL") return "SL";
    if (g === "MPK") return "MPK";
    if (g === "ALTRA") return "K3";
    return FL[s] || (readText("v3mpk") ? "MPK" : "SL");
  };
  const k3 = () => {
    try {
      return readJSON("v3kb3", null);
    } catch (_) {
      return null;
    }
  };
  // cosa c'è nel posto: per MPK e SL i posti sono i CC 21–28 (manopole) e 41–47 (fader) dello strumento
  const mpkK = () => {
    try {
      const m = readJSON("v3mpk", null);
      return (m && m.knobs) || [];
    } catch (_) {
      return [];
    }
  };
  const slotId = (s, cc) => {
    if (formOf(s) === "MPK" && cc >= 21 && cc <= 28) {
      const m = mpkK()[cc - 21];
      if (!m) return null;
      const v = midiMap[s + "|" + m.ch + ":" + m.cc] || midiMap["G|" + m.ch + ":" + m.cc];
      return v && knobRegistry[v] ? v : null;
    }
    const v = midiMap[s + "|1:" + cc];
    if (v === "none") return null;
    return v || DEFS[s][cc] || null;
  };
  const setSlot = (s, cc, id) => {
    midiMap[s + "|1:" + cc] = id || "none";
    saveMidiMap();
    renderCcBadges();
  };
  // tastiera 3: i posti sono i suoi controlli fisici già conosciuti
  const k3Id = (s, c) => (c ? midiMap[s + "|" + c.ch + ":" + c.cc] || null : null);
  const SECS = {},
    comp = {},
    pickId = {};
  function shortName(id) {
    return catalogName(id).split(" · ")[1];
  }
  function slotKnob(cell, s, id) {
    const T = knobRegistry[id];
    if (!T) return;
    const o = Object.assign({}, T.o, {
      label: shortName(id),
      after: () => {
        T.o.after && T.o.after();
        T.render();
      },
    });
    knob(cell, o);
    const w = cell.querySelector(".knob"),
      kid = w.dataset.kid;
    const reg = knobRegistry[kid];
    delete knobRegistry[kid];
    w.dataset.kid = id; // il learn sulla fila collega direttamente il parametro vero
    SECS[s].renders.push(reg.render);
  }
  function slotFader(cell, s, id) {
    const T = knobRegistry[id];
    if (!T) return;
    const w = document.createElement("div");
    w.className = "flf";
    const hz = false;
    w.innerHTML = '<div class="flt"><i></i></div><b>' + shortName(id) + "</b>";
    if (hz) w.classList.add("hf");
    cell.appendChild(w);
    const tr = w.firstChild,
      th = tr.firstChild;
    const render = () => {
      const v = clamp(T.toN(T.o.get()), 0, 1);
      if (hz) th.style.left = v * (tr.clientWidth - 10) + "px";
      else th.style.bottom = v * 100 + "%";
    };
    const setY = (y, x) => {
      const r = tr.getBoundingClientRect();
      T.o.set(T.fromN(hz ? clamp((x - r.left) / r.width, 0, 1) : clamp(1 - (y - r.top) / r.height, 0, 1)));
      T.o.after && T.o.after();
      T.render();
      render();
    };
    tr.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (comp[s]) return;
      initAudio();
      if (learnMode) {
        armKnobForLearn(id);
        return;
      }
      tr.setPointerCapture(e.pointerId);
      setY(e.clientY, e.clientX);
    });
    tr.addEventListener("pointermove", (e) => {
      if (tr.hasPointerCapture(e.pointerId)) setY(e.clientY);
    });
    SECS[s].renders.push(render);
    render();
  }
  function cellHTML(n, lab) {
    return '<div class="flc" data-n="' + n + '"><i>' + lab + "</i></div>";
  }
  function build(s) {
    const S = SECS[s],
      f = formOf(s),
      box = S.box;
    S.renders = [];
    const pads = (() => {
      try {
        return drumPrograms.progs[drumPrograms.cur].pads.map((p) => (p && p.name) || "—");
      } catch (_) {
        try {
          return curProg().pads.map((p) => p.name);
        } catch (__) {
          return [];
        }
      }
    })();
    S.seg.querySelectorAll("span").forEach((b) => b.classList.toggle("on", b.dataset.f === f));
    S.cbtn.classList.toggle("on", !!comp[s]);
    S.sec.classList.toggle("flcomp", !!comp[s]);
    let h = "";
    if (f === "MPK") {
      h =
        '<div class="fljoy">' +
        t("keyboards.joystick") +
        '<br>bend · mod</div><div class="flpads">' +
        Array.from(
          { length: 8 },
          (_, i) =>
            '<div class="flpad" data-t="b' +
            (21 + i) +
            '" data-d="' +
            String(pads[i] || "—").replace(/"/g, "") +
            '"><em>PAD ' +
            (i + 1) +
            "</em><span>" +
            (pads[i] || "—") +
            "</span></div>",
        ).join("") +
        "</div>" +
        '<div class="flkn mpk">' +
        Array.from({ length: 8 }, (_, i) => cellHTML("k" + i, i + 1)).join("") +
        "</div>";
    } else if (f === "SL") {
      h =
        '<div class="slx"><div class="wh"><div data-w="pitch"><i></i><span>PITCH</span></div><div data-w="mod"><i></i><span>MOD</span></div></div>' +
        '<div class="kns">' +
        Array.from({ length: 8 }, (_, i) => cellHTML("k" + i, i + 1)).join("") +
        "</div>" +
        '<div class="fsec"><div class="sb">' +
        Array.from({ length: 16 }, (_, i) => '<div class="bt" data-t="b' + i + '"></div>').join("") +
        "</div>" +
        '<div class="fcols">' +
        Array.from({ length: 8 }, (_, i) => cellHTML("f" + i, "F" + (i + 1))).join("") +
        "</div></div>" +
        '<div class="rr">' +
        [["▲", 16], ["▼", 17], null, ["■", 18], ["▶", 19], ["●", 20]]
          .map((x) =>
            x
              ? '<div class="bt" data-t="b' + x[1] + '" data-d="' + x[0] + '">' + x[0] + "</div>"
              : '<div class="sp"></div>',
          )
          .join("") +
        '</div><div class="tcell" data-touch role="button" tabindex="0" aria-label="TOUCH"><div class="tlight"><i></i><i></i></div><span>TOUCH</span><em></em></div></div>';
    } else {
      const K = k3(),
        n = K && K.ctl ? Object.keys(K.ctl).filter((k) => k[0] === "k" || k[0] === "f") : [];
      h = n.length
        ? '<div class="flkn sl">' +
          n.map((k) => cellHTML(k, (k[0] === "f" ? "F" : "") + (+k.slice(1) + 1))).join("") +
          "</div>"
        : '<div class="flmsg">' + t("row.k3NoControls") + "</div>";
    }
    box.innerHTML =
      h +
      '<div class="flnote">' +
      (comp[s]
        ? t("ui.dragAKnobFrom")
        : learnMode
          ? f === "MPK"
            ? t("row.learnMpkHelp")
            : t("check.learnTapAControl")
          : "") +
      "</div>";
    box.querySelectorAll(".flc").forEach((c) => {
      const n = c.dataset.n,
        kind = n[0],
        i = +n.slice(1);
      let id;
      if (f === "K3") {
        const K = k3();
        id = k3Id(s, K && K.ctl && K.ctl[n]);
      } else if (kind === "f" && i === 7) {
        c.classList.add("fixed");
        c.insertAdjacentHTML("beforeend", '<div class="flfix">MASTER</div>');
        return;
      } else id = slotId(s, (kind === "k" ? 21 : 41) + i);
      c.dataset.id = id || "";
      if (!id || !knobRegistry[id]) {
        c.classList.add("free");
        c.insertAdjacentHTML("beforeend", '<div class="flfree"></div><span>' + t("ui.free") + "</span>");
      } else if (kind === "f") slotFader(c, s, id);
      else slotKnob(c, s, id);
      c.addEventListener("dblclick", () => {
        if (!comp[s] && !learnMode) return;
        put(s, c, null);
      });
      c.addEventListener("click", () => {
        if (comp[s] && pickId[s]) {
          put(s, c, pickId[s]);
          pickId[s] = null;
          mark(s);
        } else if (
          learnMode &&
          f === "MPK" &&
          kind === "k" &&
          (!id || !knobRegistry[id]) &&
          needMIDI() &&
          vKbd &&
          vKbd.wantKnob
        )
          vKbd.wantKnob(i);
      });
    });
    renderCcBadges();
    setTimeout(fitAll, 30);
  }
  function put(s, c, id) {
    const n = c.dataset.n,
      kind = n[0],
      i = +n.slice(1);
    if (id && formOf(s) !== "K3") {
      const mine = (kind === "k" ? 21 : 41) + i;
      for (let q = 0; q < 8; q++)
        for (const base of [21, 41]) {
          const cc = base + q;
          if (cc === mine || (base === 41 && q === 7)) continue;
          if (formOf(s) === "MPK") {
            if (base === 21 && slotId(s, cc) === id) {
              const m = mpkK()[q];
              if (m) delete midiMap[s + "|" + m.ch + ":" + m.cc];
            }
          } else if (slotId(s, cc) === id) midiMap[s + "|1:" + cc] = "none";
        }
      saveMidiMap();
    }
    if (formOf(s) === "K3") {
      const K = k3(),
        p = K && K.ctl && K.ctl[n];
      if (!p) return;
      if (id) midiMap[s + "|" + p.ch + ":" + p.cc] = id;
      else delete midiMap[s + "|" + p.ch + ":" + p.cc];
      saveMidiMap();
    } else if (formOf(s) === "MPK") {
      const m = kind === "k" ? mpkK()[i] : null;
      if (m) {
        if (id) midiMap[s + "|" + m.ch + ":" + m.cc] = id;
        else delete midiMap[s + "|" + m.ch + ":" + m.cc];
        saveMidiMap();
        renderCcBadges();
      }
      // In LEARN il posto aspetta la manopola girata subito dopo: se manda un altro CC (posto mai
      // imparato, o programma della MPK cambiato) il posto passa a quella manopola.
      if (id && kind === "k" && learnMode && needMIDI() && vKbd && vKbd.wantKnob) {
        build(s);
        vKbd.wantKnob(i, { s, id, name: shortName(id) });
        return;
      }
      if (!m) {
        if (id) toast(t("check.mpkDragFirst"), 3500);
        return;
      }
    } else setSlot(s, (kind === "k" ? 21 : 41) + i, id);
    build(s);
    if (id) toast(t(kind === "f" ? "fmt.faderLinked" : "fmt.knobLinked", i + 1, shortName(id)), 1800);
  }
  function mark(s) {
    document.querySelectorAll(".knob.flpick").forEach((k) => k.classList.remove("flpick"));
    if (pickId[s] && knobRegistry[pickId[s]]) knobRegistry[pickId[s]].w.classList.add("flpick");
  }

  // trascinamento dal pannello: in COMPONI le manopole del pannello non girano, si prendono
  let drag = null;
  function panelOf(s) {
    return s === 0 ? $("#panel") : $("#ypanel");
  }
  [0, 2].forEach((s) => {
    const P = panelOf(s);
    if (!P) return;
    P.addEventListener("pointerdown", (e) => dragStart(s, e), true);
  });
  function dragStart(s, e) {
    if (!comp[s] && !learnMode) return;
    let id,
      src = null;
    if (SECS[s].box.contains(e.target)) {
      const c = e.target.closest(".flc");
      if (!c || c.classList.contains("fixed") || !c.dataset.id || !knobRegistry[c.dataset.id]) return;
      id = c.dataset.id;
      src = c;
    } else {
      const w = e.target.closest(".knob,.wheel");
      if (!w || !w.dataset.kid || !knobRegistry[w.dataset.kid]) return;
      id = w.dataset.kid;
    }
    e.preventDefault();
    e.stopPropagation();
    const g = document.createElement("div");
    g.className = "flghost";
    g.textContent = "⠿ " + shortName(id);
    document.body.appendChild(g);
    drag = { s, id, g, src, x: e.clientX, y: e.clientY, moved: false };
    mv(e);
  }
  function over(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.closest && el.closest(".flc:not(.fixed)");
  }
  function mv(e) {
    if (!drag) return;
    drag.g.style.left = e.clientX + 12 + "px";
    drag.g.style.top = e.clientY + 8 + "px";
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    document.querySelectorAll(".flc.drop").forEach((c) => c.classList.remove("drop"));
    drag.g.style.display = "none";
    const c = over(e.clientX, e.clientY);
    drag.g.style.display = "";
    if (c && SECS[drag.s].box.contains(c)) c.classList.add("drop");
    drag.g.classList.toggle("del", !!drag.src && drag.moved && !(c && SECS[drag.s].box.contains(c)));
  }
  addEventListener("pointermove", mv, true);
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!learnMode && !comp[currentScreen]) return;
      const w = e.target.closest && e.target.closest(".wheel");
      if (w && w.dataset.kid && SECS[currentScreen]) dragStart(currentScreen, e);
    },
    true,
  );
  addEventListener(
    "pointerup",
    (e) => {
      if (!drag) return;
      const d = drag;
      drag = null;
      d.g.remove();
      document.querySelectorAll(".flc.drop").forEach((c) => c.classList.remove("drop"));
      if (d.moved && !d.src && vTg && vTg.drop(e.clientX, e.clientY, d.id)) return;
      const c = over(e.clientX, e.clientY);
      if (d.src && d.moved) {
        if (c && SECS[d.s].box.contains(c)) {
          if (c !== d.src) put(d.s, c, d.id);
        } else {
          put(d.s, d.src, null);
          toast(t("fmt.linkRemoved", shortName(d.id)), 2200);
        }
      } else if (d.moved && c && SECS[d.s].box.contains(c)) put(d.s, c, d.id);
      else if (!d.moved) {
        if (learnMode && !comp[d.s]) {
          armKnobForLearn(d.id);
        } else {
          pickId[d.s] = pickId[d.s] === d.id ? null : d.id;
          mark(d.s);
          if (pickId[d.s]) toast(t("ui.nowTapTheSlot"), 1800);
        }
      }
    },
    true,
  );

  // monta la scelta della forma e il tasto COMPONI su ogni fila live
  [
    [0, "#mlive"],
    [2, "#ylive"],
  ].forEach(([s, sel]) => {
    const old = $(sel);
    if (!old) return;
    const sec = old.closest(".live");
    const seg = document.createElement("div");
    seg.className = "flseg";
    seg.innerHTML = "" + FORMS.map((f) => '<span data-f="' + f + '">' + FNAME[f] + "</span>").join("");
    const cb = document.createElement("button");
    cb.className = "btn sm flcbtn";
    cb.textContent = t("live.build");
    cb.style.display = "none"; // COMPONI sulla fila non serve più: si fa con LEARN
    const box = document.createElement("div");
    box.className = "flbox";
    old.style.display = "none";
    old.insertAdjacentElement("afterend", box);
    const hd = sec.querySelector(".lvh");
    seg.style.display = "none";
    hd.appendChild(seg);
    hd.appendChild(cb);
    SECS[s] = { sec, seg, cbtn: cb, box, renders: [] };
    box.addEventListener("pointerdown", (e) => dragStart(s, e), true);
    seg.onclick = (e) => {
      const b = e.target.closest("[data-f]");
      if (!b) return;
      FL[s] = b.dataset.f;
      saveFL();
      build(s);
    };
    cb.onclick = () => {
      comp[s] = !comp[s];
      pickId[s] = null;
      mark(s);
      build(s);
    };
    build(s);
  });
  // la forma della fila segue la tastiera scelta con i tasti in alto (49SL · MPK · ALTRA)
  let lastG = gsel();
  setInterval(() => {
    const g = gsel();
    if (g !== lastG) {
      lastG = g;
      [0, 2].forEach((x) => SECS[x] && build(x));
    }
  }, 300);
  // la vecchia fila non riceve più aggiornamenti: aggiorna i nuovi posti
  setInterval(() => {
    const S = SECS[currentScreen];
    if (S && !document.hidden) S.renders.forEach((r) => r());
  }, 150);
  // ricostruisce quando cambia il programma (nomi dei pad) o una mappatura dalla schermata ?
  vRow = { build: (s) => SECS[s] && build(s), form: formOf };
  vRowLabels = (s) =>
    DEFS[s]
      ? Array.from({ length: 8 }, (_, i) => {
          const id = slotId(s, 21 + i);
          return id && knobRegistry[id] ? shortName(id) : "—";
        })
      : null;
  afterScreenChange((s) => {
    if (SECS[s]) build(s);
  });
  // a changed map (LEARN, removal, RESET MIDI) redraws the on-screen rows, once per burst
  let rebuild = 0;
  afterSaveMidiMap(() => {
    clearTimeout(rebuild);
    rebuild = setTimeout(() => [0, 2].forEach((s) => SECS[s] && build(s)), 0);
  });
}
