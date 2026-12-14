// ------------------------------------------------------------------------------------------------
// The 16 LIVE control slots: the panels, the slots with their knob or slider, the drawer of controls.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { knob } from "../components/knob.js";
import { clamp } from "../core/util.js";
import { armKnobForLearn, renderCcBadges } from "../midi/learn-arm.js";
import { learnMode } from "../midi/map.js";
import { INSTRUMENT_TAGS, controlCatalog, controlLabel, controlScreen } from "../ui/control-catalog.js";
import { knobRegistry, renders } from "../ui/dom.js";
import { currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { afterLiveOpen, isLiveOpen, liveBody, setLiveDisplay } from "./live-page.js";
import { isMapping } from "./mapping-view.js";
import { addPanel, currentPanel, deletePanel, liveSlots, saveSlots } from "./slots-store.js";

const STR = INSTRUMENT_TAGS;
// a slot that works now: saved, and its control is on the page
const live = (d) => !!(d && knobRegistry[d.id]);

let el,
  comp = false,
  tab = 0,
  pick = null;
const SL = {}; // posti montati: i -> {id,type,render}
const $l = (s) => el.querySelector(s);

/** The display and the count: the display only while the slots are shown. */
function lcd() {
  const p = currentPanel(),
    n = p.slots.slice(0, p.n).filter(live).length;
  $l("#lvCount").textContent = t("fmt.controlsCount", n, p.n);
  if (isMapping()) setLiveDisplay(p.name, t("fmt.liveKeysTo", n + "/" + p.n, STR[currentScreen]));
}

// ---------- costruzione dei posti ----------
function build() {
  const L = liveSlots(),
    p = currentPanel();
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
  $l("#lvNote").innerHTML =
    empty && !comp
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
        "</b>.</span>";
  drawer();
  renderCcBadges();
  lcd();
}

function slot(i) {
  const p = currentPanel(),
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
    const sc = controlScreen(d.id);
    s.insertAdjacentHTML("beforeend", '<span class="lvtag t' + sc + '">' + STR[sc] + "</span>");
    const box = document.createElement("div");
    box.className = "lvctl";
    box.id = "lvs" + i;
    s.appendChild(box);
    const o = {
      label: controlLabel(d.id),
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
      saveSlots();
      build();
    };
    s.querySelector(".lvty").onclick = (e) => {
      e.stopPropagation();
      d.type = d.type === "s" ? "k" : "s";
      saveSlots();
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
  const p = currentPanel();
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
  saveSlots();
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
      currentPanel()
        .slots.filter(Boolean)
        .map((d) => d.id),
    ),
    c = controlCatalog().filter((x) => x.s === tab),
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

// RINOMINA: il nome diventa una casella di testo; INVIO conferma
function rename() {
  const b = $l("#lvPanels button.on");
  if (!b) return;
  const inp = document.createElement("input");
  inp.className = "lvren";
  inp.maxLength = 16;
  inp.value = currentPanel().name;
  b.replaceWith(inp);
  inp.focus();
  inp.select();
  const ok = () => {
    const v = inp.value.trim().toUpperCase();
    if (v) currentPanel().name = v;
    saveSlots();
    build();
  };
  inp.onkeydown = (e) => {
    if (e.key === "Enter") ok();
    if (e.key === "Escape") build();
    e.stopPropagation();
  };
  inp.onblur = ok;
}

function markup() {
  return (
    '<div class="lvsub"><span class="lab">' +
    t("live.panel") +
    '</span><div class="seg" id="lvPanels"></div><span class="lab">' +
    t("live.slots") +
    '</span><div class="seg" id="lvN"><button data-n="8">8</button><button data-n="12">12</button><button data-n="16">16</button></div>' +
    '<button class="btn lvpbtn" id="lvRen">' +
    t("pad.rename") +
    '</button><button class="btn lvpbtn" id="lvDel">' +
    t("live.delete") +
    '</button><span class="lvsp"></span><span class="lab" id="lvCount"></span><button class="btn" id="lvComp">' +
    t("live.build") +
    "</button></div>" +
    '<div class="lvbody"><div class="lvmain">' +
    '<div class="lvpanel"><div class="lvrt"><b>' +
    t("live.knobs18") +
    '</b></div><div class="lvgrid" id="lvRow1"></div></div>' +
    '<div class="lvpanel" id="lvP2"><div class="lvrt"><b>' +
    t("live.row916") +
    "</b><span>" +
    t("live.slidersOrKnobsFor") +
    '</span></div><div class="lvgrid" id="lvRow2"></div></div>' +
    '<p class="lvnote" id="lvNote"></p></div>' +
    '<aside class="lvdrawer" id="lvDrawer"><div class="lvrt"><b>' +
    t("live.instrumentControls") +
    '</b></div><div class="seg lvtabs" id="lvTabs">' +
    STR.map((s, i) => '<button data-s="' + i + '">' + s + "</button>").join("") +
    '</div><div class="lvcat" id="lvCat"></div>' +
    '<p class="lvnote">' +
    t("live.howToUse") +
    "</p></aside></div>"
  );
}

/** At start: adds the slots to the LIVE page; they are drawn each time the page opens. */
export function init() {
  const body = liveBody();
  body.insertAdjacentHTML("beforeend", markup());
  el = body.closest("#liveScreen");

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
    currentPanel().n = +b.dataset.n;
    saveSlots();
    build();
  };
  $l("#lvPanels").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.i === "+") {
      addPanel();
      comp = true;
    } else liveSlots().cur = +b.dataset.i;
    saveSlots();
    build();
  };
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
    const nm = currentPanel().name;
    deletePanel();
    saveSlots();
    build();
    toast(t("fmt.panelDeleted", nm), 2200);
  };

  // the slots are registered each time the page opens, also while the setlist is shown, so that
  // their MIDI links work as soon as the LIVE page has been opened once (as in 2.9)
  afterLiveOpen(build);
  // values changed elsewhere (MIDI, the instrument): redrawn only while the slots are shown
  setInterval(() => {
    if (!isLiveOpen() || !isMapping()) return;
    Object.values(SL).forEach((r) => r.render());
    lcd();
  }, 250);
}
