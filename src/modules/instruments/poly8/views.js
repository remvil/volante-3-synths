// ------------------------------------------------------------------------------------------------
// Poli 8 views STILE 5 and STILE 800, triangle on oscillator A, bipolar filter envelope.
// ------------------------------------------------------------------------------------------------

import { readText, writeText } from "../../core/storage.js";
import { initAudio } from "../../audio/engine.js";
import { POLY_DEFAULTS } from "./defaults.js";
import { POLY_BANK_COUNT, loadPolyProgram, polyParams, polyProgramName, polyState } from "./engine.js";
import { addPolyKnob, addPolyToggle } from "./panel.js";
import {
  polyBankNames,
  polyBank,
  polySaveToMode,
  renderPolyPrograms,
  afterRenderPolyPrograms,
  setPolyBank,
  savePolyProgramTo,
} from "./programs.js";
import { $, knobRegistry } from "../../ui/dom.js";
import { fitAll } from "../../ui/wide-view.js";
import { t, tName } from "../../../i18n/index.js";

export let polyView;

/**
 * At start: adds the STILE 5 and STILE 800 views of the Poli 8, the triangle on oscillator A and
 * the bipolar filter envelope.
 */
export function init() {
  const PS = $("#polyScreen"),
    YP = $("#ypanel");
  const isD = () => document.body.classList.contains("desk");

  // ---------- motore e controlli ----------
  // accordatura fine anche sull'oscillatore A
  POLY_DEFAULTS.aFine = 0;
  if (polyParams.aFine == null) polyParams.aFine = 0;
  addPolyKnob("#poA", "Fine", "aFine", {
    min: -50,
    max: 50,
    fmt: (v) => (v > 0 ? "+" : "") + Math.round(v) + " ct",
  });
  // triangolo anche sull'oscillatore A (come sul Pro-800)
  addPolyToggle("#poA", "TRI", "aTri");
  {
    const g = $("#poA .ytg"),
      bs = [...g.children],
      tri = bs[bs.length - 1];
    g.insertBefore(tri, bs[1]);
  }
  // inviluppo del filtro bipolare: sotto lo zero chiude il filtro invece di aprirlo
  ["pvcf:Inviluppo:0", "ylive:Inviluppo:0"].forEach((id) => {
    const k = knobRegistry[id];
    if (k) {
      k.o.min = -1;
      k.render();
    }
  });

  // ---------- gruppi del pannello ----------
  const G = {};
  YP.querySelectorAll(".ygrp").forEach((g) => {
    const r = g.querySelector(".row");
    if (r) {
      G[r.id] = g;
      g.classList.add("g-" + r.id);
    }
  });
  ["#poA", "#poB", "#pmix"].forEach((r) =>
    $(r)
      .querySelectorAll(".knob")
      .forEach((k) => {
        const l = (k.querySelector(".kl") || {}).textContent;
        k.dataset.lbl = l === "Osc A" || l === "Osc B" ? t("synth.level") : l;
      }),
  );
  const H = {};
  Object.keys(G).forEach((k) => {
    H[k] = G[k].querySelector(".yh");
    H[k].dataset.it = H[k].textContent;
  });
  const setH = (k, t) => {
    if (H[k]) H[k].textContent = t;
  };
  const resetH = () => Object.keys(H).forEach((k) => (H[k].textContent = H[k].dataset.it));
  const knobOf = (row, label) =>
    [...$(row).querySelectorAll(".knob")].find((k) => (k.querySelector(".kl") || {}).textContent === label);

  // ---------- fila dei programmi (STILE 5) e blocco programmi (STILE 800) ----------
  // bank letter of the STILE 800 display: A, B, C… (bank 6, the first own bank, is F)
  const bankLetter = (k) => String.fromCharCode(65 + k);
  const row5 = document.createElement("div");
  row5.className = "yp5";
  row5.id = "yP5";
  row5.innerHTML =
    '<div class="yp5b"><span class="lab">' +
    t("poly.bank") +
    '</span><div class="bmBar"><div class="yp5bk"></div><button class="btn bmOpen" data-bank-manager="poly" title="' +
    t("bm.open") +
    '" aria-label="' +
    t("bm.open") +
    '">≡</button></div></div><div class="yp5b"><span class="lab" id="yP5bn"></span><div class="yp5p"></div></div><div class="yp5s"></div>';
  const blk8 = document.createElement("div");
  blk8.className = "y8prog";
  blk8.id = "y8prog";
  blk8.innerHTML =
    '<span class="lab">' +
    t("poly.program") +
    '</span><div class="seg7" id="y8seg"></div><div class="y8nm" id="y8nm"></div>' +
    '<div class="y8keys"></div><div class="y8bk"><button class="btn" id="y8bDn">' +
    t("poly.bank2") +
    '</button><button class="btn" id="y8bUp">' +
    t("poly.bank3") +
    '</button><button class="btn bmOpen" data-bank-manager="poly" title="' +
    t("bm.open") +
    '">≡</button></div><div class="y8s"></div>';
  const progBtns = [],
    keyBtns = [];
  function clickProg(k) {
    initAudio();
    const i = polyBank * 8 + k;
    if (polySaveToMode) {
      savePolyProgramTo(i);
      return;
    }
    loadPolyProgram(i);
  }
  /** One number button per bank; rebuilt when the number of banks changes. */
  function bankButtonsR() {
    const box = row5.querySelector(".yp5bk");
    const names = polyBankNames();
    if (box.children.length !== names.length) {
      box.innerHTML = "";
      names.forEach((_, k) => {
        const b = document.createElement("button");
        b.className = "btn";
        b.textContent = k + 1;
        b.onclick = () => {
          setPolyBank(k);
          renderPolyPrograms();
        };
        box.appendChild(b);
      });
    }
    [...box.children].forEach((b, k) => {
      b.title = t("fmt.bankDragTitle", names[k]);
      b.setAttribute("aria-label", names[k]);
    });
  }
  for (let k = 0; k < 8; k++) {
    const b = document.createElement("button");
    b.className = "yprog";
    b.innerHTML = "<b>" + (k + 1) + "</b><span></span>";
    b.onclick = () => clickProg(k);
    row5.querySelector(".yp5p").appendChild(b);
    progBtns.push(b);
    const c = document.createElement("button");
    c.className = "y8k";
    c.textContent = k + 1;
    c.onclick = () => clickProg(k);
    blk8.querySelector(".y8keys").appendChild(c);
    keyBtns.push(c);
  }
  blk8.querySelector("#y8bDn").onclick = () => {
    setPolyBank((polyBank + POLY_BANK_COUNT - 1) % POLY_BANK_COUNT);
    renderPolyPrograms();
  };
  blk8.querySelector("#y8bUp").onclick = () => {
    setPolyBank((polyBank + 1) % POLY_BANK_COUNT);
    renderPolyPrograms();
  };
  function progR() {
    bankButtonsR();
    row5.querySelectorAll(".yp5bk .btn").forEach((b, k) => b.classList.toggle("on", k === polyBank));
    row5.querySelector("#yP5bn").textContent = t("fmt.programCategory", polyBankNames()[polyBank]);
    progBtns.forEach((b, k) => {
      const i = polyBank * 8 + k;
      b.dataset.pk = "poly";
      b.dataset.pi = i;
      b.classList.toggle("on", i === polyState.cur);
      b.querySelector("span").textContent = tName(polyProgramName(i));
    });
    keyBtns.forEach((b, k) => {
      b.dataset.pk = "poly";
      b.dataset.pi = polyBank * 8 + k;
      b.classList.toggle("on", polyBank * 8 + k === polyState.cur);
    });
    const cb = Math.floor(polyState.cur / 8),
      cp = polyState.cur % 8;
    blk8.querySelector("#y8seg").textContent =
      polyBank === cb ? bankLetter(cb) + "-" + (cp + 1) : bankLetter(polyBank) + "-·";
    blk8.querySelector("#y8nm").textContent =
      tName(polyProgramName(polyState.cur)) + " · " + polyBankNames()[cb];
  }
  afterRenderPolyPrograms(() => progR());

  // ---------- cambio di vista ----------
  let view = "5";
  if (readText("v3polyView") === "800") view = "800";
  const sw = document.createElement("div");
  sw.className = "seg yview";
  sw.setAttribute("role", "group");
  sw.setAttribute("aria-label", t("poly.panelView"));
  sw.innerHTML =
    '<button data-v="5">' +
    t("check.styleV") +
    '</button><button data-v="800">' +
    t("check.style800") +
    "</button>";
  $("#yNext").insertAdjacentElement("afterend", sw);
  sw.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    view = b.dataset.v;
    writeText("v3polyView", view);
    layout();
  };
  const save = document.querySelector("#polyScreen .ysave"),
    saveHome = { p: save.parentNode, n: save.nextSibling };
  // spostamenti sulla vista Mac: [manopola, dove va in STILE V, dove va in STILE 800]
  // riquadro GLIDE da solo, sotto il Rumore, come sul Pro-800
  const gl = document.createElement("div");
  gl.className = "ygrp g-pglide";
  gl.innerHTML = '<div class="yh">GLIDE</div><div class="row" id="pglide"></div>';
  YP.appendChild(gl);
  // VOLUME fuori dai riquadri, in basso a destra, come sul Pro-800
  const vo = document.createElement("div");
  vo.className = "ygrp g-pvol";
  vo.innerHTML = '<div class="row" id="pvol"></div>';
  YP.appendChild(vo);
  const MOVES = [
    [knobOf("#pmix", "Osc A"), "#poA", "#poA"],
    [knobOf("#pmix", "Osc B"), "#poB", "#poB"],
    [knobOf("#pmix", t("synth.noise")), "#pvcf", null],
    [knobOf("#pvoice", "Volume"), "#pae", "#pvol"],
    [knobOf("#pvoice", "Glide"), null, "#pglide"],
  ].filter((x) => x[0]);
  const pfeRow = $("#pfe"),
    pfeHome = { p: pfeRow.parentNode, n: pfeRow.nextSibling };
  const mvHome = MOVES.map(([k]) => ({ p: k.parentNode, n: k.nextSibling }));
  function layout() {
    const d = isD(),
      v5 = d && view === "5",
      v8 = d && view === "800";
    PS.classList.toggle("ys5", v5);
    PS.classList.toggle("ys8", v8);
    sw.querySelectorAll("button").forEach((b) => b.classList.toggle("on", b.dataset.v === view));
    if (d) PS.classList.remove("showprog");
    // fila dei programmi sotto il pannello (5) oppure blocco a sinistra (800)
    if (v5 && !row5.isConnected) YP.insertAdjacentElement("afterend", row5);
    if (!v5 && row5.isConnected) row5.remove();
    if (v8 && !blk8.isConnected) YP.insertBefore(blk8, YP.firstChild);
    if (!v8 && blk8.isConnected) blk8.remove();
    // SALVA, SALVA IN…, FABBRICA: nella fila (5), nel blocco (800), al loro posto sul telefono
    const host = v5 ? row5.querySelector(".yp5s") : v8 ? blk8.querySelector(".y8s") : null;
    if (host && save.parentNode !== host) host.appendChild(save);
    if (!host && save.parentNode !== saveHome.p)
      saveHome.p.insertBefore(save, saveHome.n && saveHome.n.parentNode === saveHome.p ? saveHome.n : null);
    // STILE 800: i livelli degli oscillatori stanno nei loro riquadri, come sul Pro-800
    MOVES.forEach(([k, d5, d8], i) => {
      const dest = v5 ? d5 : v8 ? d8 : null;
      if (dest) {
        const h = $(dest);
        if (k.parentNode !== h)
          h.insertBefore(
            k,
            dest === "#pae"
              ? null
              : [...h.children].find((c) => c !== k && c.matches(".ytg,.seg,.ksel")) || null,
          );
      } else {
        const h = mvHome[i];
        if (k.parentNode !== h.p) h.p.insertBefore(k, h.n && h.n.parentNode === h.p ? h.n : null);
      }
    });
    document.querySelectorAll("#ppm .ytog,#plfo .ytog").forEach((b) => {
      if (b.dataset.full == null) b.dataset.full = b.textContent;
      const t = d ? b.dataset.full.replace(/^→\s*/, "") : b.dataset.full;
      if (b.textContent !== t) b.textContent = t;
    });
    // STILE 800: l'inviluppo del filtro sta dentro il riquadro FILTRO
    if (v8) {
      if (pfeRow.parentNode !== G.pvcf) G.pvcf.appendChild(pfeRow);
    } else if (pfeRow.parentNode !== pfeHome.p)
      pfeHome.p.insertBefore(pfeRow, pfeHome.n && pfeHome.n.parentNode === pfeHome.p ? pfeHome.n : null);
    resetH();
    if (d) setH("pae", t("poly.amplifier"));
    if (v8) {
      setH("pmix", t("poly.noise"));
      setH("plfo", "LFO-MOD");
      setH("pvoice", t("nav.voice"));
      setH("pvcf", t("synth.filter"));
    }
    progR();
    if (fitAll) requestAnimationFrame(fitAll);
  }
  addEventListener("resize", () => setTimeout(layout, 0));
  layout();
  polyView = {
    set: (v) => {
      view = v;
      layout();
    },
    get: () => view,
  };
}
