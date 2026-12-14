// ------------------------------------------------------------------------------------------------
// Synth: 5 banks of 8 sounds, '70s style panel and the row of sequencer steps.
// ------------------------------------------------------------------------------------------------

import { applyGlobals, initAudio, voices } from "../../audio/engine.js";
import { createHook } from "../../core/hooks.js";
import { readJSON, writeJSON } from "../../core/storage.js";
import { clone, merge, noteName } from "../../core/util.js";

import { interceptProgramAction } from "../poly8/midi.js";
import {
  MONO_FACTORY_BANKS,
  addMonoBank,
  canAddMonoBank,
  deleteMonoBank,
  emptyMonoSlot,
  isEmptyMonoSlot,
  isMonoState,
  monoBankCount,
  moveMonoBank,
  renameMonoBank,
} from "./bank-ops.js";
import { PRESETS, SYNTH_DEFAULTS } from "./defaults.js";
import { panic } from "./notes.js";
import { envAfter } from "./panel.js";
import { playing, setSlidePrev } from "./sequencer.js";
import { playMode, seqSettings, setPlayMode, setSteps, setSynthParams, steps, synthParams } from "./state.js";
import { curStep, renderPads, afterHighlightStep, afterRenderPads } from "./steps.js";
import { renderBpm, renderMonoButton, renderPlayMode } from "./transport.js";
import { $, renders } from "../../ui/dom.js";
import { toast } from "../../ui/toast.js";
import { fitAll } from "../../ui/wide-view.js";
import { currentScreen } from "../../ui/screens.js";
import { t, tName } from "../../../i18n/index.js";

export let monoBank, vProgName0;

const banksDrawn = createHook();

/** Calls fn() when the MINI banks are drawn again: a sound was loaded, saved or moved. */
export const afterRenderMonoBanks = (fn) => banksDrawn.add(fn);

/**
 * At start: adds the banks of 8 Synth sounds, the '70s style panel and the row of sequencer
 * steps.
 */
export function init() {
  // ---------- banchi: 5 × 8 suoni ----------
  const BANKS = [
    t("synth.sirensAlarms"),
    t("synth.chases"),
    t("synth.leads"),
    t("synth.basses"),
    t("synth.noisesFx"),
  ];
  const O = (wave, foot, lvl, tune = 0, on = 1) => ({ on, wave, foot, tune, lvl });
  const OFF = { on: 0, wave: "sine", foot: 2, tune: 0, lvl: 0.3 };
  const F = [
    // 1 · Sirene e allarmi
    ["Sirena", PRESETS["Sirena"]],
    ["Allarme", PRESETS["Allarme"]],
    [
      "Sirena lontana",
      {
        osc: [O("sawtooth", 2, 0.6), O("sine", 2, 0.4), OFF],
        cutoff: 1500,
        res: 3,
        famt: 0,
        fs: 1,
        aa: 0.3,
        ad: 0.3,
        as: 1,
        ar: 1.5,
        lfoRate: 0.3,
        lfoWave: "triangle",
        lfoPitch: 600,
        dTime: 0.55,
        dFb: 0.6,
        dMix: 0.45,
      },
    ],
    [
      "Sirena americana",
      {
        osc: [O("square", 2, 0.7), O("sawtooth", 2, 0.5, 0.1), OFF],
        cutoff: 3000,
        res: 5,
        famt: 0,
        fs: 1,
        aa: 0.02,
        as: 1,
        ar: 0.6,
        lfoRate: 2.2,
        lfoWave: "triangle",
        lfoPitch: 800,
        dMix: 0.2,
      },
    ],
    [
      "Clacson",
      {
        osc: [O("square", 2, 0.8), O("square", 2, 0.7, 4), OFF],
        cutoff: 1800,
        res: 2,
        drive: 2.5,
        famt: 0.5,
        fs: 1,
        aa: 0.005,
        ad: 0.1,
        as: 1,
        ar: 0.08,
        glide: 0,
        dMix: 0.05,
      },
    ],
    [
      "Allarme banca",
      {
        osc: [O("pulse", 3, 0.7), O("square", 4, 0.4), OFF],
        cutoff: 4500,
        res: 6,
        famt: 0,
        fs: 1,
        aa: 0.001,
        ad: 0.2,
        as: 0.8,
        ar: 0.4,
        lfoRate: 9,
        lfoWave: "square",
        lfoFilt: 3000,
        glide: 0,
        dMix: 0.15,
      },
    ],
    [
      "Radar",
      {
        osc: [O("sine", 3, 0.8), OFF, OFF],
        cutoff: 6000,
        res: 0,
        famt: 0,
        fs: 1,
        aa: 0.001,
        ad: 0.25,
        as: 0,
        ar: 0.3,
        glide: 0,
        dTime: 0.45,
        dFb: 0.55,
        dMix: 0.5,
      },
    ],
    [
      "Segnale orario",
      {
        osc: [O("sine", 3, 0.8), O("sine", 4, 0.3), OFF],
        cutoff: 8000,
        res: 0,
        famt: 0,
        fs: 1,
        aa: 0.002,
        ad: 0.9,
        as: 0,
        ar: 0.6,
        glide: 0,
        dMix: 0.15,
      },
    ],
    // 2 · Inseguimenti
    ["Inseguimento", PRESETS["Inseguimento"]],
    ["Tensione", PRESETS["Tensione"]],
    [
      "Corsa nel tunnel",
      {
        osc: [O("sawtooth", 2, 0.8), O("square", 1, 0.4, 0.07), OFF],
        glide: 0,
        cutoff: 600,
        res: 14,
        drive: 2,
        famt: 2.8,
        kt: 0.5,
        fa: 0.001,
        fd: 0.12,
        fs: 0,
        fr: 0.08,
        aa: 0.001,
        ad: 0.15,
        as: 0.2,
        ar: 0.08,
        lfoRate: 0.15,
        lfoWave: "triangle",
        lfoPitch: 0,
        lfoFilt: 900,
        dTime: 0.27,
        dFb: 0.45,
        dMix: 0.3,
        mono: true,
      },
      // sequenza originale a 8 passi, in SI minore, veloce e ipnotica
      {
        steps: [
          [47, 1],
          [50, 0],
          [54, 0],
          [47, 0],
          [57, 1],
          [54, 0],
          [52, 0],
          [50, 0],
        ].map(([n, acc]) => ({ n, on: 1, acc, sl: 0 })),
        bpm: 165,
        rate: 3,
        len: 8,
      },
    ],
    [
      "Fuga",
      {
        osc: [O("sawtooth", 1, 0.9), O("sawtooth", 2, 0.6, -0.1), OFF],
        glide: 0.03,
        cutoff: 700,
        res: 11,
        drive: 2.6,
        famt: 2.6,
        kt: 0.6,
        fa: 0.001,
        fd: 0.18,
        fs: 0.15,
        fr: 0.12,
        aa: 0.001,
        ad: 0.2,
        as: 0.6,
        ar: 0.1,
        dTime: 0.25,
        dFb: 0.3,
        dMix: 0.15,
      },
    ],
    [
      "Motore",
      {
        osc: [O("sawtooth", 0, 0.8), O("square", 0, 0.6, 0.3), OFF],
        noise: 0.1,
        cutoff: 260,
        res: 6,
        drive: 3,
        famt: 0.4,
        fs: 1,
        aa: 0.2,
        ad: 0.3,
        as: 1,
        ar: 0.5,
        lfoRate: 7,
        lfoWave: "square",
        lfoFilt: 180,
        dMix: 0.05,
      },
    ],
    [
      "Sgommata",
      {
        osc: [O("sawtooth", 3, 0.3), OFF, OFF],
        noise: 0.9,
        glide: 0.4,
        cutoff: 2500,
        res: 12,
        famt: 1.5,
        fa: 0.001,
        fd: 0.7,
        fs: 0.1,
        aa: 0.001,
        ad: 0.8,
        as: 0.2,
        ar: 0.6,
        lfoRate: 14,
        lfoFilt: 800,
        dMix: 0.1,
      },
    ],
    [
      "Pedinamento",
      {
        osc: [O("triangle", 1, 0.8), O("sine", 2, 0.4), OFF],
        cutoff: 400,
        res: 5,
        famt: 1.5,
        fa: 0.02,
        fd: 0.3,
        fs: 0.2,
        fr: 0.3,
        aa: 0.005,
        ad: 0.25,
        as: 0.4,
        ar: 0.3,
        lfoRate: 0.2,
        lfoFilt: 200,
        dTime: 0.5,
        dFb: 0.5,
        dMix: 0.3,
      },
    ],
    [
      "Ultimo giro",
      {
        osc: [O("sawtooth", 2, 0.8), O("sawtooth", 2, 0.5, 7), O("square", 1, 0.4)],
        glide: 0.08,
        cutoff: 1600,
        res: 7,
        drive: 2.2,
        famt: 2,
        kt: 0.7,
        ad: 0.4,
        as: 0.8,
        ar: 0.25,
        lfoRate: 6,
        lfoPitch: 15,
        dMix: 0.2,
      },
    ],
    // 3 · Solisti
    ["Lead Moog", PRESETS["Lead Moog"]],
    [
      "Fischio",
      {
        osc: [O("sine", 3, 0.8), OFF, OFF],
        noise: 0.03,
        glide: 0.25,
        cutoff: 5000,
        res: 0,
        famt: 0,
        fs: 1,
        aa: 0.08,
        ad: 0.3,
        as: 0.9,
        ar: 0.4,
        lfoRate: 5.5,
        lfoPitch: 25,
        dMix: 0.25,
      },
    ],
    [
      "Oboe sintetico",
      {
        osc: [O("pulse", 2, 0.8), OFF, OFF],
        cutoff: 1300,
        res: 6,
        famt: 1,
        kt: 0.8,
        fa: 0.03,
        fd: 0.3,
        fs: 0.5,
        aa: 0.04,
        ad: 0.2,
        as: 0.9,
        ar: 0.2,
        lfoRate: 5,
        lfoPitch: 10,
        dMix: 0.12,
      },
    ],
    [
      "Tromba sintetica",
      {
        osc: [O("sawtooth", 2, 0.8), O("sawtooth", 2, 0.6, 0.06), OFF],
        cutoff: 500,
        res: 3,
        famt: 3,
        kt: 0.7,
        fa: 0.06,
        fd: 0.4,
        fs: 0.5,
        fr: 0.2,
        aa: 0.05,
        ad: 0.3,
        as: 0.85,
        ar: 0.2,
        lfoRate: 5.5,
        lfoPitch: 8,
        dMix: 0.15,
      },
    ],
    [
      "Lamento",
      {
        osc: [O("triangle", 2, 0.7), O("sawtooth", 2, 0.3, 0.15), OFF],
        glide: 0.45,
        cutoff: 1100,
        res: 5,
        famt: 0.6,
        aa: 0.2,
        ad: 0.4,
        as: 0.9,
        ar: 0.9,
        lfoRate: 4.5,
        lfoPitch: 30,
        dTime: 0.5,
        dFb: 0.5,
        dMix: 0.35,
      },
    ],
    [
      "Quinta",
      {
        osc: [O("sawtooth", 2, 0.8), O("sawtooth", 2, 0.6, 7), OFF],
        glide: 0.1,
        cutoff: 1400,
        res: 8,
        famt: 1.8,
        kt: 0.6,
        dMix: 0.2,
      },
    ],
    [
      "Flauto",
      {
        osc: [O("triangle", 3, 0.7), O("sine", 3, 0.3), OFF],
        noise: 0.08,
        cutoff: 2500,
        res: 2,
        famt: 0.3,
        aa: 0.06,
        ad: 0.2,
        as: 0.9,
        ar: 0.3,
        lfoRate: 5,
        lfoPitch: 12,
        dMix: 0.2,
      },
    ],
    [
      "Lead acido",
      {
        osc: [O("square", 2, 0.9), OFF, OFF],
        glide: 0.07,
        cutoff: 450,
        res: 16,
        drive: 3,
        famt: 3.5,
        kt: 0.4,
        fa: 0.001,
        fd: 0.2,
        fs: 0.1,
        fr: 0.1,
        ad: 0.3,
        as: 0.7,
        ar: 0.15,
        dMix: 0.15,
      },
    ],
    // 4 · Bassi
    [
      "Basso rotondo",
      {
        osc: [O("sawtooth", 1, 0.8), O("square", 0, 0.5), OFF],
        glide: 0.02,
        cutoff: 380,
        res: 6,
        drive: 1.8,
        famt: 1.8,
        kt: 0.3,
        fa: 0.001,
        fd: 0.25,
        fs: 0.2,
        fr: 0.1,
        aa: 0.002,
        ad: 0.35,
        as: 0.7,
        ar: 0.1,
        dMix: 0,
      },
    ],
    [
      "Basso acido",
      {
        osc: [O("sawtooth", 1, 0.9), OFF, OFF],
        glide: 0.06,
        cutoff: 300,
        res: 15,
        drive: 3,
        famt: 3.2,
        fa: 0.001,
        fd: 0.18,
        fs: 0.05,
        fr: 0.1,
        ad: 0.25,
        as: 0.6,
        ar: 0.08,
        dMix: 0.05,
      },
    ],
    [
      "Basso funk",
      {
        osc: [O("square", 1, 0.8), O("sawtooth", 1, 0.4, 0.05), OFF],
        glide: 0,
        cutoff: 600,
        res: 8,
        famt: 2.4,
        fa: 0.001,
        fd: 0.12,
        fs: 0.1,
        aa: 0.001,
        ad: 0.2,
        as: 0.3,
        ar: 0.06,
        dMix: 0,
      },
    ],
    [
      "Sub",
      {
        osc: [O("sine", 0, 0.9), O("triangle", 1, 0.3), OFF],
        glide: 0.02,
        cutoff: 800,
        res: 0,
        famt: 0,
        fs: 1,
        aa: 0.005,
        ad: 0.3,
        as: 0.9,
        ar: 0.15,
        dMix: 0,
      },
    ],
    [
      "Pizzicato",
      {
        osc: [O("triangle", 1, 0.8), O("sawtooth", 1, 0.3), OFF],
        glide: 0,
        cutoff: 900,
        res: 4,
        famt: 2,
        fa: 0.001,
        fd: 0.1,
        fs: 0,
        fr: 0.1,
        aa: 0.001,
        ad: 0.3,
        as: 0,
        ar: 0.2,
        dMix: 0,
      },
    ],
    [
      "Basso ottave",
      {
        osc: [O("sawtooth", 1, 0.8), O("sawtooth", 2, 0.6), OFF],
        cutoff: 700,
        res: 7,
        famt: 2,
        fa: 0.001,
        fd: 0.2,
        fs: 0.2,
        ad: 0.25,
        as: 0.6,
        ar: 0.1,
        dMix: 0.05,
      },
    ],
    [
      "Basso gomma",
      {
        osc: [O("square", 1, 0.8), O("sine", 0, 0.5), OFF],
        glide: 0.12,
        cutoff: 250,
        res: 10,
        famt: 2.8,
        fa: 0.02,
        fd: 0.3,
        fs: 0.1,
        aa: 0.01,
        ad: 0.3,
        as: 0.7,
        ar: 0.15,
        dMix: 0,
      },
    ],
    [
      "Basso distorto",
      {
        osc: [O("sawtooth", 1, 0.9), O("square", 1, 0.7, -0.08), OFF],
        cutoff: 900,
        res: 5,
        drive: 4.5,
        famt: 1.5,
        ad: 0.3,
        as: 0.8,
        ar: 0.12,
        dMix: 0.05,
      },
    ],
    // 5 · Rumori e FX
    ["Sparo", PRESETS["Sparo"]],
    ["Elicottero", PRESETS["Elicottero"]],
    ["Sonda", PRESETS["Sonda"]],
    [
      "Vento",
      {
        osc: [O("sine", 2, 0.3, 0, 0), OFF, OFF],
        noise: 1,
        cutoff: 600,
        res: 12,
        famt: 0,
        kt: 0,
        fs: 1,
        aa: 1.2,
        ad: 0.5,
        as: 1,
        ar: 2.5,
        lfoRate: 0.15,
        lfoFilt: 900,
        dMix: 0.2,
      },
    ],
    [
      "Onde radio",
      {
        osc: [O("sine", 3, 0.6), O("square", 4, 0.3, 0.3), OFF],
        noise: 0.15,
        cutoff: 3000,
        res: 8,
        famt: 0,
        fs: 1,
        aa: 0.2,
        as: 1,
        ar: 1,
        lfoRate: 9,
        lfoPitch: 300,
        lfoFilt: 1500,
        dTime: 0.3,
        dFb: 0.5,
        dMix: 0.3,
      },
    ],
    [
      "Gocce",
      {
        osc: [O("sine", 4, 0.8), OFF, OFF],
        glide: 0.05,
        cutoff: 4000,
        res: 14,
        famt: 3,
        fa: 0.001,
        fd: 0.06,
        fs: 0,
        aa: 0.001,
        ad: 0.15,
        as: 0,
        ar: 0.15,
        dTime: 0.37,
        dFb: 0.6,
        dMix: 0.5,
      },
    ],
    [
      "Esplosione",
      {
        osc: [O("sine", 0, 0.6), OFF, OFF],
        noise: 1,
        cutoff: 1800,
        res: 3,
        drive: 3.5,
        famt: 2.5,
        kt: 0,
        fa: 0.001,
        fd: 1.2,
        fs: 0,
        fr: 1.5,
        aa: 0.001,
        ad: 2,
        as: 0,
        ar: 2,
        dTime: 0.6,
        dFb: 0.4,
        dMix: 0.3,
      },
    ],
    [
      "Spazio",
      {
        osc: [O("sawtooth", 2, 0.6), O("sawtooth", 3, 0.4, 0.2), O("triangle", 1, 0.5)],
        cutoff: 700,
        res: 9,
        famt: 1,
        lfoRate: 0.08,
        lfoWave: "triangle",
        lfoFilt: 1800,
        lfoPitch: 10,
        aa: 1.5,
        ad: 1,
        as: 1,
        ar: 3,
        dTime: 0.7,
        dFb: 0.65,
        dMix: 0.45,
      },
    ],
  ];
  const FACT = F.map(([n, p, s]) => ({ n, p: clone(p), s: s ? clone(s) : null }));
  let MB = { slots: clone(FACT), cur: 8 };
  try {
    const s = readJSON("v3monoBanks", null);
    if (isMonoState(s)) MB = s;
  } catch (_) {}
  let bank = Math.floor(MB.cur / 8),
    armSave = false,
    pendName = "";
  const saveMB = () => {
    try {
      writeJSON("v3monoBanks", MB);
    } catch (_) {}
  };

  const box = $("#presets");
  box.innerHTML = "";
  box.classList.add("mbank");
  box.innerHTML =
    '<span class="lab">' +
    t("nav.sounds") +
    '</span><div class="mbk" role="group" aria-label="' +
    t("synth.banks") +
    '"></div><span class="mbn" id="mBankName"></span><div class="msl" id="mSlots"></div>' +
    '<span class="msv"><input id="mName" maxlength="18" aria-label="' +
    t("synth.soundName") +
    '"><button class="btn" id="mSave">' +
    t("poly.save") +
    '</button><button class="btn" id="mSaveIn">' +
    t("poly.saveTo") +
    '</button><button class="btn" id="mFact">' +
    t("poly.factory") +
    "</button></span>";
  const bk = box.querySelector(".mbk"),
    sl = $("#mSlots");
  const bankName = (k) =>
    k < MONO_FACTORY_BANKS
      ? BANKS[k]
      : (MB.banks && MB.banks[k - MONO_FACTORY_BANKS]) || t("fmt.bankNumber", k + 1);
  // one button per bank: rebuilt when banks are added, removed or renamed
  function bankButtons() {
    const count = monoBankCount(MB);
    while (bk.children.length > count) bk.lastChild.remove();
    while (bk.children.length < count) {
      const i = bk.children.length;
      const b = document.createElement("button");
      b.className = "btn";
      b.textContent = i + 1;
      b.onclick = () => {
        bank = i;
        mbR();
      };
      bk.appendChild(b);
    }
    [...bk.children].forEach((b, i) => {
      b.title = t("fmt.bankDragTitle", bankName(i));
      b.setAttribute("aria-label", bankName(i));
    });
  }
  for (let k = 0; k < 8; k++) {
    const b = document.createElement("button");
    b.className = "btn";
    b.onclick = () => {
      const i = bank * 8 + k;
      if (armSave) {
        armSave = false;
        $("#mSaveIn").classList.remove("on");
        store(i);
        mbR();
        return;
      }
      mLoad(i);
    };
    sl.appendChild(b);
  }
  function mbR() {
    bank = Math.min(bank, monoBankCount(MB) - 1);
    bankButtons();
    bk.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", i === bank));
    $("#mBankName").textContent = bankName(bank);
    const shown = bk.children[bank];
    if (shown && bk.scrollWidth > bk.clientWidth)
      bk.scrollLeft = shown.offsetLeft - bk.offsetLeft - bk.clientWidth / 2;
    sl.querySelectorAll("button").forEach((b, k) => {
      const i = bank * 8 + k;
      b.dataset.pk = "mono";
      b.dataset.pi = i;
      b.title = t("check.dragSoundToSwap");
      b.textContent = MB.slots[i].n;
      b.classList.toggle("on", i === MB.cur);
    });
    if (document.activeElement !== $("#mName") && !armSave) $("#mName").value = MB.slots[MB.cur].n;
    banksDrawn.run();
  }
  function mLoad(i) {
    i = ((i % MB.slots.length) + MB.slots.length) % MB.slots.length;
    initAudio();
    const wasPlaying = playing;
    voices.slice().forEach((v) => v.stop());
    const s = MB.slots[i];
    setSynthParams(merge(SYNTH_DEFAULTS, s.p));
    if (s.s) {
      setSteps(clone(s.s.steps));
      seqSettings.bpm = s.s.bpm;
      seqSettings.rate = s.s.rate;
      seqSettings.len = s.s.len || 8;
      if (playMode !== "seq") {
        panic();
        setPlayMode("seq");
        renderPlayMode();
      }
      toast(t("fmt.seqBpm", tName(s.n), seqSettings.bpm), 2600);
    }
    MB.cur = i;
    bank = Math.floor(i / 8);
    renders.forEach((f) => f());
    envAfter();
    renderMonoButton();
    applyGlobals();
    try {
      renderBpm();
      renderPads();
    } catch (_) {}
    if (wasPlaying) setSlidePrev(null);
    mbR();
    saveMB();
  }
  function store(i) {
    const n = (pendName || $("#mName").value || "").trim() || MB.slots[i].n;
    pendName = "";
    MB.slots[i] = {
      n,
      p: clone(synthParams),
      s:
        playMode === "seq"
          ? { steps: clone(steps), bpm: seqSettings.bpm, rate: seqSettings.rate, len: seqSettings.len }
          : null,
    };
    MB.cur = i;
    bank = Math.floor(i / 8);
    saveMB();
    mbR();
    toast(t("fmt.soundSaved", bank + 1, (i % 8) + 1, n));
  }
  $("#mSave").onclick = () => store(MB.cur);
  $("#mSaveIn").onclick = () => {
    armSave = !armSave;
    pendName = armSave ? $("#mName").value : "";
    $("#mSaveIn").classList.toggle("on", armSave);
    if (armSave) toast(t("synth.tapTheSoundSlot"), 3000);
  };
  $("#mFact").onclick = () => {
    MB.slots[MB.cur] = FACT[MB.cur] ? clone(FACT[MB.cur]) : emptyMonoSlot();
    mLoad(MB.cur);
    toast(t("msg.factorySoundRestored"));
  };
  $("#mName").addEventListener("keydown", (e) => e.stopPropagation());
  // a new set of banks from bank-ops.js: saves and redraws; reloads the sound if it changed place
  function applyBanks(state, reload) {
    MB = state;
    bank = Math.min(bank, monoBankCount(MB) - 1);
    if (reload) return mLoad(MB.cur);
    saveMB();
    mbR();
  }
  mbR();
  vProgName0 = () => bank + 1 + "·" + ((MB.cur % 8) + 1) + "  " + (MB.slots[MB.cur].n || "").toUpperCase();
  // ◀ ▶ nella testata, come sugli altri strumenti
  $("#sPrev").onclick = () => mLoad(MB.cur - 1);
  $("#sNext").onclick = () => mLoad(MB.cur + 1);
  // ◀ ▶ del programma (tastiera MIDI) anche sul mono
  interceptProgramAction((id) => {
    if (currentScreen !== 0) return false;
    mLoad(MB.cur + (id === "act:prev" ? -1 : 1));
    return true;
  });
  monoBank = {
    load: mLoad,
    get: () => MB,
    ops: {
      name: (i) => MB.slots[i].n,
      bankName,
      count: () => monoBankCount(MB),
      isEmpty: (i) => isEmptyMonoSlot(MB.slots[i]),
      /** True when own bank k has no name of its own. */
      isUnnamed: (k) => k >= MONO_FACTORY_BANKS && !(MB.banks && MB.banks[k - MONO_FACTORY_BANKS]),
      canAdd: () => canAddMonoBank(MB),
      /** True when `sound` is the factory sound of slot i, unchanged. */
      isFactorySound(i, sound) {
        const key = (x) => JSON.stringify([x.n, x.p, x.s || null]);
        return !!FACT[i] && key(FACT[i]) === key(sound);
      },
      /** Adds an own bank; returns its index, or false when there is no room. */
      add(name = null, programs = []) {
        const r = addMonoBank(MB, name, clone(programs));
        if (!r) return false;
        applyBanks(r.state);
        return r.bank;
      },
      duplicate(k) {
        return this.add(
          k < MONO_FACTORY_BANKS ? null : MB.banks[k - MONO_FACTORY_BANKS],
          MB.slots.slice(k * 8, k * 8 + 8),
        );
      },
      remove(k) {
        if (k < MONO_FACTORY_BANKS) return false;
        applyBanks(deleteMonoBank(MB, k), Math.floor(MB.cur / 8) === k);
        return true;
      },
      move(a, b) {
        if (a < MONO_FACTORY_BANKS || b < MONO_FACTORY_BANKS) return false;
        applyBanks(moveMonoBank(MB, a, b));
        return true;
      },
      rename(k, name) {
        if (k < MONO_FACTORY_BANKS) return false;
        applyBanks(renameMonoBank(MB, k, name));
        return true;
      },
      /**
       * An import: `added` own banks to create (their names), `renames` as [bank, name] and `puts`
       * as [slot, sound].
       */
      importSounds({ added, renames, puts }) {
        let s = MB;
        for (const name of added) {
          const r = addMonoBank(s, name);
          if (!r) return false;
          s = r.state;
        }
        for (const [k, name] of renames) s = renameMonoBank(s, k, name);
        const slots = s.slots.slice();
        let reload = false;
        for (const [i, p] of puts) {
          slots[i] = clone(p);
          reload = reload || i === s.cur;
        }
        applyBanks(Object.assign({}, s, { slots }), reload);
        return true;
      },
      swap(i, j) {
        const t = MB.slots[i];
        MB.slots[i] = MB.slots[j];
        MB.slots[j] = t;
        if (MB.cur === i) MB.cur = j;
        else if (MB.cur === j) MB.cur = i;
        saveMB();
        mbR();
      },
      copy(i, j) {
        MB.slots[j] = clone(MB.slots[i]);
        saveMB();
        mbR();
      },
      bank(k) {
        bank = k;
        mbR();
      },
      copyBank(a, b) {
        for (let k = 0; k < 8; k++) MB.slots[b * 8 + k] = clone(MB.slots[a * 8 + k]);
        saveMB();
        mbR();
      },
      /** Puts a sound ({ n, p, s }) in slot i, from a file. */
      put(i, slot) {
        MB.slots[i] = clone(slot);
        saveMB();
        mbR();
      },
    },
  };

  // ---------- fila dei passi del sequencer (vista Mac) ----------
  const row = document.createElement("div");
  row.className = "stepRow";
  row.id = "stepRow";
  row.innerHTML =
    '<span class="lab">' +
    t("synth.seqSteps") +
    '</span><div class="sts"></div><button class="btn" id="stPlay">▶ SEQ</button>';
  $("#dock .tr").insertAdjacentElement("afterend", row);
  const sts = row.querySelector(".sts");
  for (let i = 0; i < 8; i++) {
    const b = document.createElement("button");
    b.className = "st";
    b.setAttribute("aria-label", t("fmt.step", i + 1));
    b.innerHTML = "<i></i><b>" + (i + 1) + "</b><em></em>";
    b.onclick = () => {
      steps[i].on = steps[i].on ? 0 : 1;
      renderPads();
    };
    sts.appendChild(b);
  }
  function stR() {
    sts.querySelectorAll(".st").forEach((b, i) => {
      const s = steps[i];
      b.classList.toggle("on", !!s.on);
      b.classList.toggle("cur", i === curStep);
      b.classList.toggle("out", i >= seqSettings.len);
      b.classList.toggle("acc", !!s.acc);
      b.querySelector("em").textContent = s.on ? noteName(s.n) : "—";
      b.setAttribute("aria-pressed", !!s.on);
    });
  }
  afterRenderPads(() => stR());
  afterHighlightStep(() => stR());
  $("#stPlay").onclick = () => {
    if (playMode !== "seq") {
      panic();
      setPlayMode("seq");
      renderPlayMode();
    }
    $("#play").click();
  };
  const playBtn = $("#play");
  new MutationObserver(() => $("#stPlay").classList.toggle("on", playBtn.classList.contains("on"))).observe(
    playBtn,
    { attributes: true, attributeFilter: ["class"] },
  );
  stR();

  // ---------- pannello in stile anni '70 (vista Mac) ----------
  const panel = $("#panel"),
    mods = [...panel.children].filter((m) => m.classList.contains("mod"));
  ["osc", "mix", "filt", "fenv", "aenv", "lfo", "perf", "echo", "clk"].forEach(
    (n, i) => mods[i] && mods[i].classList.add("ga-" + n),
  );
  [
    t("synth.controllers"),
    t("synth.oscillators2"),
    t("synth.mixer"),
    t("synth.modifiers"),
    t("synth.output"),
    t("synth.rhythm"),
  ].forEach((t, i) => {
    const c = document.createElement("div");
    c.className = "mcap c" + (i + 1);
    c.textContent = t;
    panel.appendChild(c);
  });
  // nel pannello Mac i livelli e gli interruttori degli oscillatori stanno nel mixer, come sugli strumenti originali
  const mixOsc = document.createElement("div");
  mixOsc.id = "mixOsc";
  const moved = [];
  document.querySelectorAll("#oscs > *").forEach((r, i) => {
    const rk = r.querySelector(".rocker"),
      lv = [...r.querySelectorAll(".knob")].find(
        (k) => (k.querySelector(".kl") || {}).textContent === t("synth.level"),
      );
    if (rk && lv)
      moved.push({
        rk,
        lv,
        rkP: rk.parentNode,
        lvP: lv.parentNode,
        rkNext: rk.nextSibling,
        lvNext: lv.nextSibling,
      });
  });
  function mixLayout() {
    const want = document.body.classList.contains("desk");
    const sv = document.querySelector(".msv");
    if (want && sv.parentNode !== $("#dock .tr")) $("#dock .tr").appendChild(sv);
    else if (!want && sv.parentNode !== box) box.appendChild(sv);
    if (want && !mixOsc.parentNode) {
      $("#mix").insertAdjacentElement("beforebegin", mixOsc);
      moved.forEach((m, i) => {
        const line = document.createElement("div");
        line.className = "mxl";
        line.appendChild(m.rk);
        line.appendChild(m.lv);
        mixOsc.appendChild(line);
      });
      panel.classList.add("mm");
    } else if (!want && mixOsc.parentNode) {
      moved.forEach((m) => {
        m.rkP.insertBefore(m.rk, m.rkNext && m.rkNext.parentNode === m.rkP ? m.rkNext : null);
        m.lvP.insertBefore(m.lv, m.lvNext && m.lvNext.parentNode === m.lvP ? m.lvNext : null);
      });
      mixOsc.innerHTML = "";
      mixOsc.remove();
      panel.classList.remove("mm");
    }
  }
  mixLayout();
  addEventListener("resize", () => {
    mixLayout();
    if (fitAll) requestAnimationFrame(fitAll);
  });
  if (fitAll) setTimeout(fitAll, 100);
}
