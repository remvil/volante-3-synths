// ------------------------------------------------------------------------------------------------
// The LIVE page: its header and the 16 control slots ("v3live"), hidden until that function is
// finished; the setlists shown in it are in setlist-page.js.
// ------------------------------------------------------------------------------------------------

import { initAudio, masterVolume } from "../audio/engine.js";
import { knob } from "../components/knob.js";
import { createHook } from "../core/hooks.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { clamp } from "../core/util.js";

import { renderMasterFaders, setMasterVolume } from "../instruments/synth/panel.js";
import { interceptMidiCC, midiCC } from "../midi/cc.js";
import { toggleMidi } from "../midi/input.js";
import { armKnobForLearn, markArmedKnob, renderCcBadges } from "../midi/learn-arm.js";
import {
  askLearnConfirm,
  controlName,
  learnCurrentTarget,
  learnPending,
  physicalControlName,
} from "../midi/learn.js";
import { learnArmedId, learnMode, midiMap, saveMidiMap, setLearnArmedId } from "../midi/map.js";
import { $, knobRegistry, renders } from "../ui/dom.js";
import { currentScreen, setScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

export let vCat, vCatName, vCatScr, vLive;

const opened = createHook(),
  displayed = createHook();
let page;

/** The element of the LIVE page. */
export const liveElement = () => page;

/** Calls fn() each time the LIVE page is opened. */
export const afterLiveOpen = (fn) => opened.add(fn);

/** Calls fn() after the display of the LIVE page is written (several times a second). */
export const afterLiveDisplay = (fn) => displayed.add(fn);

/**
 * At start: builds the LIVE page: the catalogue of the controls of the four instruments, the 16
 * slots to drag them into and their MIDI links.
 */
export function init() {
  const STR = ["MINI", "SAMP", "POLI", "BASS"];
  // ---------- catalogo di tutti i controlli degli strumenti ----------
  const GRP = {
    oscs: t("synth.oscillators"),
    mix: "Mixer",
    filt: t("live.filter"),
    fenv: t("synth.filterEnvelope"),
    aenv: t("synth.ampEnvelope"),
    lfo: "LFO",
    perf: t("synth.performance"),
    echo: t("synth.tapeEcho"),
    clk: "Clock · Arp",
    pvolK: t("live.general"),
    pknobs: t("live.selectedPad"),
    fxF: t("live.fxFilter"),
    fxE: t("live.fxEcho"),
    fxR: t("live.fxReverb"),
    poA: t("live.oscillatorA"),
    poB: t("live.oscillatorB"),
    pmix: "Mixer",
    pvcf: t("live.filter"),
    pfe: t("synth.filterEnvelope"),
    pae: t("live.amplifier"),
    ppm: "Poly-Mod",
    plfo: "LFO",
    pvoice: t("live.voice"),
    bknobs: t("live.controls"),
  };
  const scrOf = (id) => {
    const p = id.split(":")[0];
    return p === "bknobs"
      ? 3
      : ["pvolK", "pknobs", "fxF", "fxR", "fxE"].includes(p)
        ? 1
        : ["poA", "poB", "pmix", "pvcf", "pfe", "pae", "ppm", "plfo", "pvoice"].includes(p)
          ? 2
          : 0;
  };
  function nameOf(id) {
    const [p, l, n] = id.split(":");
    const k = knobRegistry[id];
    const lab = k ? k.o.label : l;
    if (p === "oscs") return lab + " " + (+n + 1);
    if (p === "pmix" && l === "Rumore") return t("synth.noise");
    if (p === "fenv" || p === "pfe") return lab + " F";
    if (p === "aenv") return t("fmt.labelEnvV", lab);
    if (p === "fxF" || p === "fxE" || p === "fxR")
      return lab + " " + { fxF: t("live.filter"), fxE: t("poly.echo"), fxR: t("live.revShort") }[p];
    if (p === "pknobs") return lab + " pad";
    if (p === "echo") return t("fmt.labelEcho", lab.toLowerCase());
    if (p === "lfo" || p === "plfo") return "LFO " + lab.toLowerCase();
    if (p === "clk") return lab + " clock";
    if (p === "poA" || p === "poB") return lab + " " + p.slice(2);
    if (p === "ppm") return "P-Mod " + lab.toLowerCase();
    return lab;
  }
  function catalog() {
    const out = [];
    Object.keys(knobRegistry).forEach((id) => {
      const p = id.split(":")[0];
      if (!GRP[p] || /live/.test(p)) return;
      out.push({
        id,
        s: scrOf(id),
        grp: p === "oscs" && id.split(":")[1] === "Livello" ? "Mixer" : GRP[p],
        name: nameOf(id),
      });
    });
    return out;
  }
  vCat = catalog;
  vCatName = (id) => STR[scrOf(id)] + " · " + nameOf(id);
  vCatScr = scrOf;

  // ---------- dati: pannelli salvati ----------
  const blank = (n) => ({ name: "CONCERTO " + n, n: 8, slots: Array(16).fill(null) });
  let L = { cur: 0, panels: [blank(1)] };
  // numero del nuovo concerto: il più alto già usato + 1 (così dopo una cancellazione non si ripete)
  const nextPanelN = () => {
    let m = 0;
    L.panels.forEach((q) => {
      const x = /(\d+)\s*$/.exec(q.name || "");
      if (x) m = Math.max(m, +x[1]);
    });
    return m + 1;
  };
  try {
    const j = readJSON("v3live", null);
    if (j && j.panels && j.panels.length) L = j;
  } catch (_) {}
  const save = () => {
    try {
      writeJSON("v3live", L);
    } catch (_) {}
  };
  const PN = () => L.panels[L.cur];
  // a slot that works now: saved, and its control is on the page
  const live = (d) => !!(d && knobRegistry[d.id]);

  // ---------- schermata ----------
  const el = document.createElement("div");
  el.id = "liveScreen";
  el.setAttribute("role", "region");
  el.setAttribute("aria-label", t("check.livePage"));
  el.innerHTML =
    '<div class="cheek"></div><div class="pbody">' +
    '<div class="ptop" id="lvtop"><div class="pbrand"><b>VOLANTE<span>-LIVE</span></b><small><span>' +
    t("head.concertPanel") +
    "</span> · V2.9.1</small></div>" +
    '<div class="lcd" id="lvLcd"><span id="lvA"></span><span id="lvB"></span></div>' +
    '<button class="btn midib" id="midiL"><i></i><span>MIDI</span></button><button class="btn mreset" id="lvReset">' +
    t("msg.resetMidi") +
    "</button>" +
    '<div class="seg lvnavseg scrseg"><button data-s="0">MINI</button><button data-s="1">SAMP</button><button data-s="2">POLI</button><button data-s="3">' +
    t("nav.bass") +
    '</button></div><button class="btn lvnav on" aria-current="page">LIVE</button></div>' +
    '<div class="lvsub"><span class="lab">' +
    t("live.panel") +
    '</span><div class="seg" id="lvPanels"></div><span class="lab">' +
    t("live.slots") +
    '</span><div class="seg" id="lvN"><button data-n="8">8</button><button data-n="12">12</button><button data-n="16">16</button></div>' +
    '<button class="btn lvpbtn" id="lvRen">' +
    t("pad.rename") +
    '</button><button class="btn lvpbtn" id="lvDel">' +
    t("live.delete") +
    '</button><span class="lvsp"></span><span class="lab" id="lvCount"></span><button class="btn" id="lvMpk">' +
    t("live.mapMpkTo1") +
    '</button><button class="btn" id="lvComp">' +
    t("live.build") +
    "</button></div>" +
    '<div class="lvbody"><div class="lvmain">' +
    '<div class="lvpanel"><div class="lvrt"><b>' +
    t("live.knobs18") +
    "</b><span>" +
    t("live.the8MpkMini") +
    '</span></div><div class="lvgrid" id="lvRow1"></div></div>' +
    '<div class="lvpanel" id="lvP2"><div class="lvrt"><b>' +
    t("live.row916") +
    "</b><span>" +
    t("live.slidersOrKnobsFor") +
    '</span></div><div class="lvgrid" id="lvRow2"></div></div>' +
    '<p class="lvnote" id="lvNote"></p></div>' +
    '<aside class="lvdrawer" id="lvDrawer"><div class="lvrt"><b>' +
    t("live.instrumentControls") +
    '</b></div><div class="seg lvtabs" id="lvTabs">' +
    STR.map((t, i) => '<button data-s="' + i + '">' + t + "</button>").join("") +
    '</div><div class="lvcat" id="lvCat"></div>' +
    '<p class="lvnote">' +
    t("live.howToUse") +
    "</p></aside>" +
    '</div></div><div class="cheek"></div>';
  document.body.appendChild(el);
  page = el;
  const $l = (s) => el.querySelector(s);
  // REC e MASTER anche sulla pagina LIVE: sono gli stessi di tutti gli strumenti
  {
    const r0 = $(".recb"),
      top = el.querySelector("#lvtop");
    if (r0) {
      const r = document.createElement("button");
      r.className = "btn recb";
      r.textContent = r0.textContent;
      r.setAttribute("aria-label", r0.getAttribute("aria-label") || "REC");
      r.onclick = () => r0.click();
      top.appendChild(r);
    }
    const m0 = $(".mfad");
    if (m0) {
      const f = m0.cloneNode(true);
      f.classList.remove("act", "armed");
      top.appendChild(f);
      const tr = f.querySelector(".mtrack"),
        at = (e) => {
          const q = tr.getBoundingClientRect();
          setMasterVolume(((e.clientX - q.left) / q.width) * 1.2);
        };
      let lt = 0;
      f.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        e.stopPropagation();
        initAudio();
        if (learnMode) {
          armKnobForLearn("mix:Master:0");
          document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
          return;
        }
        f.setPointerCapture(e.pointerId);
        f.classList.add("act");
        const t = performance.now();
        if (t - lt < 300) {
          setMasterVolume(1);
          lt = 0;
          return;
        }
        lt = t;
        at(e);
      });
      f.addEventListener("pointermove", (e) => {
        if (f.hasPointerCapture(e.pointerId)) {
          e.stopPropagation();
          at(e);
        }
      });
      const end = () => f.classList.remove("act");
      f.addEventListener("pointerup", end);
      f.addEventListener("pointercancel", end);
      f.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          setMasterVolume(masterVolume + 0.05);
          e.preventDefault();
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          setMasterVolume(masterVolume - 0.05);
          e.preventDefault();
        }
      });
      renderMasterFaders();
    }
  }
  let open = false,
    comp = false,
    tab = 0,
    pick = null;
  const SL = {}; // posti montati: i -> {id,type,render}

  // ---------- apertura e chiusura ----------
  function show(on) {
    open = on;
    document.body.classList.toggle("liveOn", on);
    if (on) {
      build();
      lcd();
      opened.run();
    }
  }
  vLive = { open: () => show(true), close: () => show(false), get: () => L };
  el.querySelectorAll(".lvnavseg button[data-s]").forEach(
    (b) =>
      (b.onclick = () => {
        show(false);
        setScreen(+b.dataset.s);
      }),
  );
  // tasto LIVE accanto a MINI · SAMP · POLI · BASS in ogni strumento
  ["#hToPad", "#toSynth", "#yToSynth", "#bToSynth"].forEach((s) => {
    const b0 = $(s);
    if (!b0) return;
    const seg = b0.parentNode,
      b = document.createElement("button");
    b.className = "btn lvnav" + (seg.classList.contains("pv-play") ? " pv-play" : "");
    b.textContent = "LIVE";
    b.dataset.liveDrop = "1";
    b.onclick = (e) => {
      e.stopPropagation();
      initAudio();
      show(true);
    };
    seg.insertAdjacentElement("afterend", b);
  });
  $l("#midiL").onclick = async () => {
    await toggleMidi();
    if (learnMode) toast(t("live.learnLiveTapA"), 4200);
  };

  function lcd() {
    const p = PN(),
      n = p.slots.slice(0, p.n).filter(live).length;
    $l("#lvA").textContent = p.name;
    $l("#lvB").textContent = t("fmt.liveKeysTo", n + "/" + p.n, STR[currentScreen]);
    $l("#lvCount").textContent = t("fmt.controlsCount", n, p.n);
    displayed.run();
  }

  // ---------- costruzione dei posti ----------
  function build() {
    const p = PN();
    $l("#lvPanels").innerHTML =
      L.panels
        .map(
          (q, i) =>
            '<button data-i="' + i + '" class="' + (i === L.cur ? "on" : "") + '">' + q.name + "</button>",
        )
        .join("") +
      '<button data-i="+" aria-label="' +
      t("check.newPanel") +
      '">+</button>';
    $l("#lvN")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("on", +b.dataset.n === p.n));
    $l("#lvComp").classList.toggle("on", comp);
    el.classList.toggle("comp", comp);
    $l("#lvTabs")
      .querySelectorAll("button")
      .forEach((b) => b.classList.toggle("on", +b.dataset.s === tab));
    Object.keys(SL).forEach((k) => {
      delete knobRegistry["live:" + k];
      delete SL[k];
    });
    const r1 = $l("#lvRow1"),
      r2 = $l("#lvRow2");
    r1.innerHTML = "";
    r2.innerHTML = "";
    for (let i = 0; i < 16; i++) {
      if (i >= p.n) continue;
      (i < 8 ? r1 : r2).appendChild(slot(i));
    }
    $l("#lvP2").style.display = p.n > 8 ? "" : "none";
    const empty = !p.slots.slice(0, p.n).some(live);
    let mpkOk = false;
    try {
      const m = readJSON("v3mpk", null);
      mpkOk = !!(m && m.knobs && m.knobs.some(Boolean));
    } catch (_) {}
    // ogni frase in un suo <span>
    const mpkWarning = mpkOk
      ? ""
      : "<span><b>" + t("check.mpkNotMapped") + "</b> <span>" + t("check.mpkLearnHow") + "</span></span> ";
    $l("#lvNote").innerHTML =
      mpkWarning +
      (empty && !comp
        ? "<span>" +
          t("check.pageEmptyPress") +
          " <b>" +
          t("live.build") +
          "</b>" +
          t("check.controlsAppearRight") +
          "</span>"
        : "<span>" +
          t("check.slotColour") +
          " <b>MIDI › LEARN</b> " +
          t("check.tapSlotTurnControl") +
          " <b>" +
          t("check.evenOtherInstrument") +
          "</b>.</span>");
    drawer();
    renderCcBadges();
    lcd();
  }
  function slot(i) {
    const p = PN(),
      d = p.slots[i],
      s = document.createElement("div");
    s.className = "lvslot";
    s.dataset.i = i;
    s.innerHTML = '<span class="lvn">' + (i + 1) + "</span>";
    const T = d && knobRegistry[d.id];
    if (!T) {
      s.classList.add("empty");
      s.insertAdjacentHTML(
        "beforeend",
        '<span class="lvadd">+<br>' + (comp ? t("live.dropHere") : t("live.empty")) + "</span>",
      );
      // a slot whose control is not available now stays saved: it works again as soon as the
      // control is back (panel built later, or an older version). Dropping another control replaces it.
    } else {
      const sc = scrOf(d.id);
      s.insertAdjacentHTML("beforeend", '<span class="lvtag t' + sc + '">' + STR[sc] + "</span>");
      const box = document.createElement("div");
      box.className = "lvctl";
      box.id = "lvs" + i;
      s.appendChild(box);
      const o = {
        label: nameOf(d.id),
        min: T.o.min,
        max: T.o.max,
        exp: T.o.exp,
        pow: T.o.pow,
        step: T.o.step,
        def: T.o.def,
        fmt: T.o.fmt,
        get: () => T.o.get(),
        set: (v) => T.o.set(v),
        after: () => {
          T.o.after && T.o.after();
          T.render();
        },
      };
      let reg;
      if (d.type === "s") {
        reg = slider(box, o, T, i);
      } else {
        knob(box, o);
        const kid = box.querySelector(".knob").dataset.kid;
        reg = knobRegistry[kid];
        delete knobRegistry[kid];
        reg.w.dataset.kid = "live:" + i;
      }
      knobRegistry["live:" + i] = reg;
      SL[i] = reg;
      s.insertAdjacentHTML(
        "beforeend",
        '<button class="lvx" aria-label="' +
          t("aria.removeFromSlot") +
          '">✕</button><button class="lvty">' +
          (d.type === "s" ? "SLIDER" : t("live.knob")) +
          "</button>",
      );
      s.querySelector(".lvx").onclick = (e) => {
        e.stopPropagation();
        p.slots[i] = null;
        save();
        build();
      };
      s.querySelector(".lvty").onclick = (e) => {
        e.stopPropagation();
        d.type = d.type === "s" ? "k" : "s";
        save();
        build();
      };
      s.draggable = comp;
      s.addEventListener("dragstart", (e) => {
        if (!comp) return;
        e.dataTransfer.setData("text/plain", "slot:" + i);
      });
    }
    s.addEventListener("dragover", (e) => {
      if (!comp) return;
      e.preventDefault();
      s.classList.add("drop");
    });
    s.addEventListener("dragleave", () => s.classList.remove("drop"));
    s.addEventListener("drop", (e) => {
      e.preventDefault();
      s.classList.remove("drop");
      put(i, e.dataTransfer.getData("text/plain"));
    });
    s.addEventListener("click", (e) => {
      if (pick && comp && !e.target.closest(".lvx,.lvty")) {
        put(i, pick);
        pick = null;
      }
    });
    return s;
  }
  function put(i, what) {
    const p = PN();
    if (!what) return;
    if (what.startsWith("slot:")) {
      const j = +what.slice(5);
      if (j === i) return;
      [p.slots[i], p.slots[j]] = [p.slots[j], p.slots[i]];
    } else {
      if (!knobRegistry[what]) return;
      const old = p.slots[i];
      p.slots[i] = { id: what, type: (old && old.type) || "k" };
    }
    save();
    build();
  }
  // slider verticale con lo stesso valore del controllo dello strumento
  function slider(box, o, T, i) {
    const w = document.createElement("div");
    w.className = "lvsl knob";
    w.dataset.kid = "live:" + i;
    w.innerHTML =
      '<div class="lvtr" role="slider" tabindex="0" aria-label="' +
      o.label +
      '"><i></i></div><div class="kl">' +
      o.label +
      '</div><div class="kv"></div>';
    box.appendChild(w);
    const tr = w.firstChild,
      th = tr.firstChild,
      kv = w.querySelector(".kv");
    const render = () => {
      const n = clamp(T.toN(o.get()), 0, 1);
      th.style.bottom = n * 100 + "%";
      kv.textContent = o.fmt(o.get());
      tr.setAttribute("aria-valuenow", Math.round(n * 100));
    };
    const setY = (y) => {
      const r = tr.getBoundingClientRect();
      const n = clamp(1 - (y - r.top) / r.height, 0, 1);
      o.set(T.fromN(n));
      render();
      o.after();
    };
    tr.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      initAudio();
      if (learnMode) {
        armKnobForLearn("live:" + i);
        return;
      }
      tr.setPointerCapture(e.pointerId);
      w.classList.add("act");
      setY(e.clientY);
    });
    tr.addEventListener("pointermove", (e) => {
      if (tr.hasPointerCapture(e.pointerId)) setY(e.clientY, e.clientX);
    });
    tr.addEventListener("pointerup", () => w.classList.remove("act"));
    tr.addEventListener("keydown", (e) => {
      const n = clamp(T.toN(o.get()), 0, 1);
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        o.set(T.fromN(clamp(n + (e.key === "ArrowUp" ? 0.02 : -0.02), 0, 1)));
        render();
        o.after();
      }
    });
    renders.push(render);
    render();
    return { o, toN: T.toN, fromN: T.fromN, render, w };
  }
  // ---------- cassetto dei controlli ----------
  function drawer() {
    const used = new Set(
        PN()
          .slots.filter(Boolean)
          .map((d) => d.id),
      ),
      c = catalog().filter((x) => x.s === tab),
      g = {};
    c.forEach((x) => (g[x.grp] = g[x.grp] || []).push(x));
    $l("#lvCat").innerHTML = Object.entries(g)
      .map(
        ([n, a]) =>
          '<div class="lvgrp">' +
          n +
          '</div><div class="lvchips">' +
          a
            .map(
              (x) =>
                '<button class="lvchip' +
                (used.has(x.id) ? " used" : "") +
                (pick === x.id ? " sel" : "") +
                '" draggable="true" data-id="' +
                x.id +
                '">' +
                x.name +
                "</button>",
            )
            .join("") +
          "</div>",
      )
      .join("");
    $l("#lvCat")
      .querySelectorAll(".lvchip")
      .forEach((b) => {
        b.addEventListener("dragstart", (e) => {
          e.dataTransfer.setData("text/plain", b.dataset.id);
        });
        b.onclick = () => {
          pick = pick === b.dataset.id ? null : b.dataset.id;
          drawer();
          if (pick) toast(t("live.nowTapTheSlot"), 2000);
        };
      });
  }
  $l("#lvTabs").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    tab = +b.dataset.s;
    build();
  };
  $l("#lvComp").onclick = () => {
    comp = !comp;
    pick = null;
    build();
  };
  $l("#lvN").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    PN().n = +b.dataset.n;
    save();
    build();
  };
  $l("#lvPanels").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.i === "+") {
      L.panels.push(blank(nextPanelN()));
      L.cur = L.panels.length - 1;
      comp = true;
    } else L.cur = +b.dataset.i;
    save();
    build();
  };
  // RINOMINA: il nome diventa una casella di testo; INVIO conferma
  function rename() {
    const b = $l("#lvPanels button.on");
    if (!b) return;
    const inp = document.createElement("input");
    inp.className = "lvren";
    inp.maxLength = 16;
    inp.value = PN().name;
    b.replaceWith(inp);
    inp.focus();
    inp.select();
    const ok = () => {
      const v = inp.value.trim().toUpperCase();
      if (v) PN().name = v;
      save();
      build();
    };
    inp.onkeydown = (e) => {
      if (e.key === "Enter") ok();
      if (e.key === "Escape") build();
      e.stopPropagation();
    };
    inp.onblur = ok;
  }
  $l("#lvRen").onclick = rename;
  $l("#lvPanels").addEventListener("dblclick", (e) => {
    const b = e.target.closest("button.on");
    if (b) rename();
  });
  // ELIMINA: secondo clic per conferma
  let delT = null;
  $l("#lvDel").onclick = () => {
    const b = $l("#lvDel");
    if (!delT) {
      b.textContent = t("live.sureDelete");
      b.classList.add("warn");
      delT = setTimeout(() => {
        delT = null;
        b.textContent = t("live.delete");
        b.classList.remove("warn");
      }, 3000);
      return;
    }
    clearTimeout(delT);
    delT = null;
    b.textContent = t("live.delete");
    b.classList.remove("warn");
    const nm = PN().name;
    if (L.panels.length === 1) {
      L.panels = [blank(1)];
      L.cur = 0;
    } else {
      L.panels.splice(L.cur, 1);
      L.cur = Math.max(0, L.cur - 1);
    }
    save();
    build();
    toast(t("fmt.panelDeleted", nm), 2200);
  };
  // MAPPA LA MPK SU 1–8: le manopole della MPK vanno sui posti 1–8, da qualunque schermata
  $l("#lvMpk").onclick = () => {
    let m = null;
    try {
      m = readJSON("v3mpk", null);
    } catch (_) {}
    if (!m || !m.knobs || !m.knobs.some(Boolean)) {
      toast(t("live.firstTeachVolanteThe"), 5000);
      return;
    }
    m.knobs.forEach((k, i) => {
      if (!k || i > 7) return;
      const key = k.ch + ":" + k.cc;
      Object.keys(midiMap).forEach((x) => {
        if (midiMap[x] === "live:" + i && x.startsWith("KMPK|")) delete midiMap[x];
      });
      midiMap["KMPK|" + key] = "live:" + i;
    });
    saveMidiMap();
    renderCcBadges();
    toast(t("live.mpkKnobs18"));
  };
  $l("#lvReset").onclick = () => {
    Object.keys(midiMap).forEach((k) => {
      if (String(midiMap[k]).startsWith("live:")) delete midiMap[k];
    });
    saveMidiMap();
    renderCcBadges();
    toast(t("fmt.mappingsCleared", "LIVE"));
  };

  // un posto LIVE preso col learn sostituisce il collegamento precedente di quel posto
  let liveAsk = false;
  interceptMidiCC((ch, cc, v) => {
    // while the replace question is open, the knob that caused it does nothing
    if (liveAsk) return true;
    if (
      learnMode &&
      learnArmedId &&
      String(learnArmedId).startsWith("live:") &&
      !(ch === 1 && cc >= 51 && cc <= 58) &&
      !(cc >= 76 && cc <= 79) &&
      cc !== 48 &&
      cc !== 1
    ) {
      const arm0 = learnArmedId,
        ch0 = ch === 16 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47)) ? 1 : ch,
        cur =
          learnCurrentTarget("G", ch0, cc) ||
          Object.keys(midiMap)
            .map((k) => (k.endsWith("|" + ch + ":" + cc) ? midiMap[k] : null))
            .find((x) => x && x !== "none");
      if (cur && cur !== arm0 && !learnPending) {
        const nm = (x) =>
          String(x).startsWith("live:") ? t("fmt.rowSlot", +String(x).slice(5) + 1) : controlName(x);
        liveAsk = true;
        setLearnArmedId(null);
        markArmedKnob();
        askLearnConfirm(
          t("fmt.ccAlreadyDrives", physicalControlName(ch0, cc), nm(cur), nm(arm0)),
          () => {
            liveAsk = false;
            setLearnArmedId(arm0);
            midiCC(ch, cc, v);
          },
          () => {
            liveAsk = false;
            toast(t("live.cancelled"));
          },
        );
        return true;
      }
    }
    if (
      learnMode &&
      learnArmedId &&
      String(learnArmedId).startsWith("live:") &&
      !(ch === 1 && cc >= 51 && cc <= 58) &&
      !(cc >= 76 && cc <= 79) &&
      cc !== 48 &&
      cc !== 1
    ) {
      const a = learnArmedId;
      Object.keys(midiMap).forEach((k) => {
        if (midiMap[k] === a) delete midiMap[k];
      });
      Object.keys(midiMap).forEach((k) => {
        if (k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
      });
    } else if (learnMode && learnArmedId && learnArmedId !== "mix:Master:0") {
      if (String(midiMap["G|" + ch + ":" + cc] || "").startsWith("live:"))
        delete midiMap["G|" + ch + ":" + cc];
      Object.keys(midiMap).forEach((k) => {
        if (k[0] === "K" && k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
      });
    }
    return false;
  });
  // aggiorna i valori mentre la pagina è aperta
  setInterval(() => {
    if (!open) return;
    Object.values(SL).forEach((r) => r.render());
    lcd();
  }, 250);
}
