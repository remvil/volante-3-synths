// =============== POLIFONICO (stile Prophet-5) ===============
// ------------------------------------------------------------------------------------------------
// Poli 8: programmi di fabbrica (5 banchi da 8), collegamento al motore in AudioWorklet (polyNode,
// vedi src/audio/poli8-worklet.js), controlli, schede, tastiera, HOLD e ruote. Salva con la chiave
// "v3poly".
//
// Definisce: POLY_DEFAULTS, POLY_FACTORY_PROGRAMS, polyState, savePolyStateTimer, savePolyState,
//   polyProgramParams, polyProgramName, polyProgramLabel, polyParams, yEdited, polyNode,
//   polyOutput, polyEcho, polyInit, sendPolyParams, onPolyParamsChanged, loadPolyProgram,
//   renderPolyLcd, addPolyKnob, addPolyToggle, formatSemitones, yKbdSeg, POLY_TABS, polyTab,
//   setPolyTab, polySaveToMode, yFacArm, POLY_BANK_NAMES, polyBank, renderPolyPrograms,
//   storePolyProgram, polyProgramSnapshot, polyKeyboardEl, yDown, yPtrs, polyKeyElements, yOct,
//   polyLowestKeyNote, buildPolyKeyboard, markPolyKey, polyKey, trackPolyPointer, onPolyPointerUp,
//   lastNK, renderPolyOctave, polyHoldOn, setPolyHold, polyPitchWheel, polyModWheel,
//   DEFAULT_CC_POLY, runProgramAction.
//
// Usa da altri file:
//   ../moduli/componenti/manopola.js: knob.
//   core/02-audio.js: audioCtx, comp, delay, initAudio.
//   core/05-interfaccia.js: $, buildKbd, formatHz, formatPercent, formatTime, regWheel, renders,
//   seg, visibleKeyCount, wheel.
//   core/06-drumpad.js: currentScreen, drumPrograms, setProg.
//   core/08-midi.js: DEFAULT_CC_PAD, DEFAULT_CC_SYNTH, learnArmedId, learnMode, markArmedKnob,
//   startLearnArmTimeout, toast.
//   core/11-basso.js: bassState, loadBassPreset.
//
// Cambia variabili o sostituisce funzioni di altri file: learnArmedId.
// ------------------------------------------------------------------------------------------------
const POLY_DEFAULTS = {
  aFreq: 0,
  aSaw: 1,
  aPulse: 0,
  aPw: 0.5,
  aSync: 0,
  bFreq: 0,
  bFine: 6,
  bSaw: 1,
  bTri: 0,
  bPulse: 0,
  bPw: 0.5,
  bLo: 0,
  bKbd: 1,
  mA: 0.8,
  mB: 0.6,
  mN: 0,
  cut: 1500,
  res: 0.1,
  fEnv: 0.4,
  kbd: 0.5,
  fa: 0.01,
  fd: 0.6,
  fs: 0.4,
  fr: 0.4,
  aa: 0.005,
  ad: 0.5,
  as: 0.8,
  ar: 0.4,
  pmEnv: 0,
  pmB: 0,
  pmFA: 0,
  pmPW: 0,
  pmFl: 0,
  lRate: 5,
  lSaw: 0,
  lTri: 1,
  lSq: 0,
  lNoise: 0,
  lAmt: 0,
  lFA: 1,
  lFB: 1,
  lPWA: 0,
  lPWB: 0,
  lFl: 0,
  glide: 0,
  uni: 0,
  uDet: 0.4,
  vel: 0.3,
  vol: 0.75,
  echo: 0,
  bendR: 2,
};
const POLY_FACTORY_PROGRAMS = [
  // Banco 1 — ottoni e soli
  [
    "OTTONI 5",
    {
      bFine: 7,
      mA: 0.8,
      mB: 0.7,
      cut: 380,
      res: 0.12,
      fEnv: 0.55,
      fa: 0.07,
      fd: 0.5,
      fs: 0.55,
      fr: 0.3,
      aa: 0.04,
      ad: 0.3,
      as: 0.9,
      ar: 0.3,
      vel: 0.4,
    },
  ],
  [
    "FANFARA",
    {
      bFreq: 12,
      bFine: 4,
      mA: 0.8,
      mB: 0.5,
      cut: 650,
      res: 0.15,
      fEnv: 0.6,
      fa: 0.02,
      fd: 0.4,
      fs: 0.6,
      fr: 0.25,
      aa: 0.02,
      ad: 0.2,
      as: 0.9,
      ar: 0.25,
      vel: 0.5,
    },
  ],
  [
    "SYNC URLANTE",
    {
      aSync: 1,
      mA: 0.9,
      mB: 0,
      pmEnv: 0.55,
      pmFA: 1,
      cut: 3200,
      res: 0.2,
      fEnv: 0.3,
      fa: 0.005,
      fd: 0.9,
      fs: 0.3,
      fr: 0.3,
      as: 1,
      ar: 0.25,
      uni: 1,
      uDet: 0.3,
      glide: 0.04,
    },
  ],
  [
    "SYNC DI NOTTE",
    {
      aSync: 1,
      aFreq: 7,
      mA: 0.9,
      mB: 0,
      cut: 2600,
      res: 0.15,
      fEnv: 0.2,
      lRate: 0.25,
      lAmt: 0.35,
      lFB: 0,
      as: 1,
      ar: 0.6,
      echo: 0.25,
    },
  ],
  [
    "SOLISTA",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.35,
      bFreq: 12,
      mA: 0.8,
      mB: 0.35,
      cut: 1800,
      res: 0.35,
      fEnv: 0.35,
      fs: 0.5,
      glide: 0.12,
      uni: 1,
      uDet: 0.15,
      lRate: 5.5,
      lAmt: 0.04,
      echo: 0.2,
    },
  ],
  [
    "CORNO",
    {
      bSaw: 0,
      bTri: 1,
      bFreq: -12,
      mA: 0.7,
      mB: 0.6,
      cut: 550,
      res: 0.05,
      fEnv: 0.4,
      fa: 0.12,
      fd: 0.6,
      fs: 0.6,
      aa: 0.1,
      as: 0.9,
      ar: 0.5,
    },
  ],
  [
    "UNISONO PESANTE",
    {
      bFreq: -12,
      bFine: 3,
      mA: 0.9,
      mB: 0.8,
      cut: 900,
      res: 0.3,
      fEnv: 0.5,
      fd: 0.4,
      fs: 0.4,
      uni: 1,
      uDet: 0.6,
      ar: 0.25,
    },
  ],
  [
    "TROMBA SORDA",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.18,
      mA: 0.9,
      mB: 0.3,
      cut: 850,
      res: 0.4,
      fEnv: 0.5,
      fa: 0.03,
      fd: 0.3,
      fs: 0.45,
      aa: 0.03,
      ar: 0.2,
      vel: 0.5,
    },
  ],
  // Banco 2 — archi e tappeti
  [
    "ARCHI DI NOTTE",
    {
      bFine: 9,
      mA: 0.7,
      mB: 0.7,
      cut: 2400,
      res: 0,
      fEnv: 0.1,
      fa: 0.6,
      fd: 1,
      fs: 0.8,
      fr: 1.2,
      aa: 0.6,
      ad: 1,
      as: 0.85,
      ar: 1.4,
      lRate: 4.5,
      lAmt: 0.02,
    },
  ],
  [
    "ARCHI PWM",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.4,
      bSaw: 0,
      bPulse: 1,
      bPw: 0.6,
      bFine: -8,
      mA: 0.7,
      mB: 0.7,
      cut: 3000,
      fEnv: 0.05,
      aa: 0.5,
      as: 0.9,
      ar: 1.2,
      lRate: 0.6,
      lAmt: 0.35,
      lFA: 0,
      lFB: 0,
      lPWA: 1,
      lPWB: 1,
    },
  ],
  [
    "COLTRE",
    {
      bSaw: 0,
      bTri: 1,
      bFreq: 12,
      cut: 480,
      res: 0.25,
      fEnv: 0.25,
      fa: 2,
      fd: 3,
      fs: 0.5,
      fr: 3,
      aa: 1.5,
      ad: 2,
      as: 0.9,
      ar: 3,
    },
  ],
  [
    "NEBBIA SUL PORTO",
    {
      mN: 0.18,
      bFine: 5,
      cut: 800,
      res: 0.2,
      fEnv: 0.1,
      aa: 2,
      as: 0.9,
      ar: 4,
      lRate: 0.2,
      lAmt: 0.3,
      lFA: 0,
      lFB: 0,
      lFl: 1,
      echo: 0.25,
    },
  ],
  [
    "CORO",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.5,
      bFreq: 12,
      bFine: 5,
      cut: 1300,
      res: 0.45,
      fEnv: 0.15,
      aa: 0.8,
      as: 0.9,
      ar: 2,
      lRate: 5,
      lAmt: 0.03,
    },
  ],
  [
    "VETRI",
    { bFreq: 7, pmB: 0.3, pmFA: 1, cut: 4000, res: 0.1, fEnv: 0.1, aa: 0.3, as: 0.8, ar: 2, echo: 0.2 },
  ],
  [
    "ALBA SUL MARE",
    {
      bFreq: 12,
      bFine: 6,
      cut: 1800,
      res: 0.05,
      fEnv: 0.2,
      fa: 1,
      fd: 2,
      fs: 0.6,
      aa: 1,
      as: 0.9,
      ar: 2.5,
      echo: 0.3,
    },
  ],
  [
    "TENSIONE",
    {
      bFreq: 1,
      bFine: -10,
      cut: 600,
      res: 0.5,
      fEnv: 0.15,
      aa: 3,
      as: 1,
      ar: 3,
      lRate: 0.15,
      lAmt: 0.4,
      lFA: 0,
      lFB: 0,
      lFl: 1,
    },
  ],
  // Banco 3 — tastiere e campane
  [
    "CLAVINET",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.15,
      mB: 0,
      cut: 1100,
      res: 0.3,
      fEnv: 0.6,
      kbd: 1,
      fa: 0.001,
      fd: 0.25,
      fs: 0,
      aa: 0.001,
      ad: 0.4,
      as: 0,
      ar: 0.2,
      vel: 0.7,
    },
  ],
  [
    "PIANO ELETTRICO",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.5,
      mA: 0.35,
      bSaw: 0,
      bTri: 1,
      bFreq: 12,
      mB: 0.85,
      pmB: 0.15,
      pmFA: 1,
      cut: 2200,
      fEnv: 0.3,
      fd: 0.8,
      fs: 0.2,
      aa: 0.002,
      ad: 1.6,
      as: 0.25,
      ar: 0.5,
      vel: 0.6,
    },
  ],
  [
    "ORGANO",
    {
      aSaw: 0,
      aPulse: 1,
      bSaw: 0,
      bPulse: 1,
      bFreq: 12,
      bFine: 0,
      mA: 0.7,
      mB: 0.5,
      cut: 6000,
      res: 0,
      fEnv: 0,
      aa: 0.005,
      as: 1,
      ar: 0.08,
      lRate: 6.5,
      lAmt: 0.05,
    },
  ],
  [
    "ARPA",
    {
      bFreq: 12,
      mA: 0.7,
      mB: 0.4,
      cut: 800,
      res: 0.1,
      fEnv: 0.7,
      kbd: 1,
      fa: 0.001,
      fd: 0.6,
      fs: 0,
      aa: 0.001,
      ad: 1.5,
      as: 0,
      ar: 1.2,
      echo: 0.15,
    },
  ],
  [
    "CAMPANE",
    {
      aSaw: 0,
      aPulse: 1,
      bFreq: 19,
      mA: 1,
      mB: 0,
      pmB: 0.55,
      pmFA: 1,
      cut: 7000,
      res: 0,
      fEnv: 0,
      kbd: 1,
      aa: 0.001,
      ad: 2.5,
      as: 0,
      ar: 2.5,
      echo: 0.2,
    },
  ],
  [
    "CAMPANE STONATE",
    {
      aSaw: 0,
      aPulse: 1,
      bFreq: 17,
      bFine: 30,
      mA: 1,
      mB: 0,
      pmB: 0.6,
      pmEnv: 0.15,
      pmFA: 1,
      cut: 6000,
      kbd: 1,
      aa: 0.001,
      ad: 3,
      as: 0,
      ar: 3,
      echo: 0.25,
    },
  ],
  [
    "CARILLON",
    {
      aSaw: 0,
      aPulse: 1,
      aFreq: 12,
      bFreq: 31,
      mA: 1,
      mB: 0,
      pmB: 0.45,
      pmFA: 1,
      cut: 8000,
      kbd: 1,
      aa: 0.001,
      ad: 1.2,
      as: 0,
      ar: 1.5,
      echo: 0.3,
    },
  ],
  [
    "MARIMBA",
    {
      mA: 0,
      bSaw: 0,
      bTri: 1,
      mB: 0.95,
      pmEnv: 0.3,
      pmFA: 1,
      cut: 1600,
      fEnv: 0.4,
      kbd: 1,
      fa: 0.001,
      fd: 0.15,
      fs: 0,
      aa: 0.001,
      ad: 0.5,
      as: 0,
      ar: 0.4,
    },
  ],
  // Banco 4 — bassi
  [
    "BASSO POLIFONICO",
    {
      aFreq: -12,
      bSaw: 0,
      bPulse: 1,
      bPw: 0.3,
      bFreq: -12,
      cut: 300,
      res: 0.35,
      fEnv: 0.55,
      fa: 0.002,
      fd: 0.3,
      fs: 0.1,
      aa: 0.002,
      as: 0.9,
      ar: 0.12,
      uni: 1,
      uDet: 0.15,
    },
  ],
  [
    "BASSO SYNC",
    {
      aSync: 1,
      aFreq: -12,
      bFreq: -12,
      mA: 0.9,
      mB: 0.2,
      pmEnv: 0.35,
      pmFA: 1,
      cut: 1200,
      res: 0.15,
      fEnv: 0.4,
      fd: 0.3,
      fs: 0.2,
      as: 0.9,
      ar: 0.12,
      uni: 1,
      uDet: 0.1,
    },
  ],
  [
    "BASSO GOMMA",
    {
      aSaw: 0,
      aPulse: 1,
      aPw: 0.4,
      aFreq: -12,
      mB: 0,
      cut: 250,
      res: 0.6,
      fEnv: 0.6,
      fa: 0.001,
      fd: 0.2,
      fs: 0,
      as: 0.85,
      ar: 0.1,
      glide: 0.08,
      uni: 1,
      uDet: 0.05,
    },
  ],
  [
    "BASSO PROFONDO",
    {
      aFreq: -12,
      mA: 0.4,
      bSaw: 0,
      bTri: 1,
      bFreq: -24,
      mB: 0.9,
      cut: 420,
      res: 0.1,
      fEnv: 0.2,
      as: 1,
      ar: 0.15,
    },
  ],
  [
    "BASSO FUNK",
    {
      aFreq: -12,
      bFreq: -12,
      bFine: 5,
      cut: 500,
      res: 0.45,
      fEnv: 0.65,
      fa: 0.001,
      fd: 0.15,
      fs: 0,
      ad: 0.3,
      as: 0.7,
      ar: 0.1,
      vel: 0.6,
      uni: 1,
      uDet: 0.08,
    },
  ],
  [
    "SOTTOSUOLO",
    {
      aFreq: -24,
      bFreq: -24,
      bFine: 10,
      cut: 200,
      res: 0.5,
      fEnv: 0.1,
      aa: 1,
      as: 1,
      ar: 2,
      lRate: 0.12,
      lAmt: 0.4,
      lFA: 0,
      lFB: 0,
      lFl: 1,
    },
  ],
  [
    "BASSO SEQUENZA",
    {
      aFreq: -12,
      mB: 0.3,
      cut: 420,
      res: 0.4,
      fEnv: 0.7,
      fa: 0.001,
      fd: 0.12,
      fs: 0,
      aa: 0.001,
      ad: 0.2,
      as: 0,
      ar: 0.1,
      uni: 1,
      uDet: 0.1,
    },
  ],
  [
    "OTTAVE",
    { aFreq: -12, bFine: 3, mA: 0.8, mB: 0.7, cut: 1200, res: 0.2, fEnv: 0.3, uni: 1, uDet: 0.08, ar: 0.2 },
  ],
  // Banco 5 — effetti
  [
    "SIRENA",
    { bFreq: 7, cut: 3000, res: 0.1, fEnv: 0, aa: 0.05, as: 1, ar: 0.6, lRate: 0.5, lAmt: 0.6, echo: 0.2 },
  ],
  [
    "ALLARME",
    {
      aSaw: 0,
      aPulse: 1,
      bSaw: 0,
      bPulse: 1,
      bFreq: 12,
      cut: 4000,
      fEnv: 0,
      as: 1,
      ar: 0.2,
      lTri: 0,
      lSq: 1,
      lRate: 3,
      lAmt: 0.35,
    },
  ],
  [
    "ELICOTTERO",
    {
      mA: 0,
      mB: 0,
      mN: 1,
      cut: 500,
      res: 0.3,
      fEnv: 0,
      aa: 0.4,
      as: 1,
      ar: 1.2,
      lTri: 0,
      lSq: 1,
      lRate: 11,
      lAmt: 0.8,
      lFA: 0,
      lFB: 0,
      lFl: 1,
    },
  ],
  [
    "RADAR",
    {
      aSaw: 0,
      aPulse: 1,
      aFreq: 12,
      bFreq: 19,
      mA: 1,
      mB: 0,
      pmB: 0.4,
      pmFA: 1,
      cut: 5000,
      fEnv: 0,
      aa: 0.001,
      ad: 0.3,
      as: 0,
      ar: 1.5,
      echo: 0.55,
    },
  ],
  [
    "COLPO SECCO",
    {
      aFreq: -24,
      mA: 0.3,
      mB: 0,
      mN: 1,
      cut: 1800,
      res: 0.2,
      fEnv: 0.7,
      fa: 0.001,
      fd: 0.15,
      fs: 0,
      aa: 0.001,
      ad: 0.35,
      as: 0,
      ar: 0.3,
      echo: 0.3,
    },
  ],
  [
    "SCAVO",
    {
      aFreq: -24,
      mA: 0.4,
      mB: 0,
      mN: 0.8,
      cut: 300,
      res: 0.5,
      fEnv: 0.2,
      as: 1,
      ar: 0.5,
      lTri: 0,
      lSq: 1,
      lRate: 3.5,
      lAmt: 0.7,
      lFA: 0,
      lFB: 0,
      lFl: 1,
    },
  ],
  [
    "MOTORE",
    {
      aFreq: -24,
      mA: 0.9,
      mB: 0,
      bLo: 1,
      bFreq: 24,
      bKbd: 0,
      pmB: 0.35,
      pmFA: 1,
      cut: 420,
      res: 0.4,
      fEnv: 0,
      as: 1,
      ar: 0.6,
    },
  ],
  [
    "SONDA",
    {
      aSaw: 0,
      aPulse: 1,
      bLo: 1,
      bFreq: 12,
      pmB: 0.6,
      pmFA: 1,
      pmFl: 1,
      mB: 0,
      cut: 1500,
      res: 0.4,
      fEnv: 0,
      glide: 0.4,
      as: 1,
      ar: 1,
      echo: 0.45,
    },
  ],
];
let polyState = { cur: 0, user: {} };
try {
  const s = JSON.parse(localStorage.getItem("v3poly") || "null");
  if (s && typeof s.cur === "number") polyState = Object.assign({ cur: 0, user: {} }, s);
} catch (_) {}
let savePolyStateTimer;
const savePolyState = () => {
  clearTimeout(savePolyStateTimer);
  savePolyStateTimer = setTimeout(() => {
    try {
      localStorage.setItem("v3poly", JSON.stringify(polyState));
    } catch (_) {}
  }, 300);
};
const polyProgramParams = (i) =>
  Object.assign({}, POLY_DEFAULTS, POLY_FACTORY_PROGRAMS[i][1], polyState.user[i] ? polyState.user[i].p : {});
const polyProgramName = (i) => (polyState.user[i] ? polyState.user[i].n : POLY_FACTORY_PROGRAMS[i][0]);
const polyProgramLabel = (i) => Math.floor(i / 8) + 1 + "·" + ((i % 8) + 1);
let polyParams = polyState.edit
    ? Object.assign({}, POLY_DEFAULTS, polyState.edit)
    : polyProgramParams(polyState.cur),
  yEdited = !!polyState.edit;
let polyNode = null,
  polyOutput = null,
  polyEcho = null;

async function polyInit() {
  if (polyNode || polyInit.busy) return;
  polyInit.busy = true;
  initAudio();
  try {
    if (!audioCtx.audioWorklet) throw new Error("no worklet");
    const src = document.getElementById("polyWorkletSrc").textContent;
    const tries = [
      () => URL.createObjectURL(new Blob([src], { type: "application/javascript" })),
      () => "data:application/javascript;base64," + btoa(unescape(encodeURIComponent(src))),
      () => "poly-worklet.js",
    ];
    let ok = false,
      err;
    for (const t of tries) {
      try {
        await audioCtx.audioWorklet.addModule(t());
        ok = true;
        break;
      } catch (e) {
        err = e;
      }
    }
    if (!ok) throw err;
    polyNode = new AudioWorkletNode(audioCtx, "volante-poly", {
      numberOfInputs: 0,
      numberOfOutputs: 1,
      outputChannelCount: [2],
    });
    polyOutput = audioCtx.createGain();
    polyEcho = audioCtx.createGain();
    polyNode.connect(polyOutput);
    polyOutput.connect(fxRack ? fxRack.strip("poly").input : comp);
    polyOutput.connect(polyEcho);
    polyEcho.connect(delay);
    sendPolyParams();
  } catch (e) {
    console.warn(e);
    toast("Il polifonico non può partire in questo browser", 4500);
  }
  polyInit.busy = false;
}
function sendPolyParams() {
  if (!polyNode) return;
  polyNode.port.postMessage({ t: "p", p: Object.assign({}, polyParams) });
  const t = audioCtx.currentTime;
  polyOutput.gain.setTargetAtTime(polyParams.vol, t, 0.02);
  polyEcho.gain.setTargetAtTime(0, t, 0.02); // old tape echo, deprecated
  if (fxRack) fxRack.strip("poly").apply(polyParams);
}
function onPolyParamsChanged() {
  sendPolyParams();
  yEdited = true;
  polyState.edit = Object.assign({}, polyParams);
  savePolyState();
  renderPolyLcd();
}
function loadPolyProgram(i) {
  polyState.cur = ((i % 40) + 40) % 40;
  polyBank = Math.floor(polyState.cur / 8);
  polyParams = polyProgramParams(polyState.cur);
  yEdited = false;
  delete polyState.edit;
  savePolyState();
  if (polyNode) polyNode.port.postMessage({ t: "panic" });
  yDown.clear();
  document.querySelectorAll("#ykbd .down").forEach((k) => k.classList.remove("down"));
  renders.forEach((f) => f());
  sendPolyParams();
  renderPolyLcd();
  renderPolyPrograms();
  refreshSlDisplay(true);
}
function renderPolyLcd() {
  $("#ylA").textContent = polyProgramLabel(polyState.cur);
  $("#ylB").textContent = polyProgramName(polyState.cur);
  $("#ylC").textContent = [yEdited ? "MOD" : "", polyParams.uni ? "UNI" : ""].filter(Boolean).join(" · ");
}

// --- controlli ---
const addPolyKnob = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => polyParams[key],
        set: (v) => {
          polyParams[key] = v;
        },
        def: POLY_DEFAULTS[key],
        after: onPolyParamsChanged,
      },
      o,
    ),
  );
function addPolyToggle(par, label, key) {
  const b = document.createElement("button");
  b.className = "btn ytog";
  b.textContent = label;
  const host = $(par);
  let g = host.querySelector(".ytg");
  if (!g) {
    g = document.createElement("div");
    g.className = "ytg";
    host.appendChild(g);
  }
  g.appendChild(b);
  const r = () => b.classList.toggle("on", !!polyParams[key]);
  b.onclick = () => {
    initAudio();
    polyParams[key] = polyParams[key] ? 0 : 1;
    r();
    onPolyParamsChanged();
  };
  renders.push(r);
  r();
}
const formatSemitones = (v) => (v > 0 ? "+" : "") + v + " st";
addPolyKnob("#poA", "Freq", "aFreq", { min: -24, max: 36, step: 1, fmt: formatSemitones });
addPolyKnob("#poA", "PW", "aPw", { min: 0.03, max: 0.97, fmt: formatPercent });
addPolyToggle("#poA", "SAW", "aSaw");
addPolyToggle("#poA", "IMPULSO", "aPulse");
addPolyToggle("#poA", "SYNC", "aSync");
addPolyKnob("#poB", "Freq", "bFreq", { min: -24, max: 36, step: 1, fmt: formatSemitones });
addPolyKnob("#poB", "Fine", "bFine", {
  min: -50,
  max: 50,
  fmt: (v) => (v > 0 ? "+" : "") + Math.round(v) + " ct",
});
addPolyKnob("#poB", "PW", "bPw", { min: 0.03, max: 0.97, fmt: formatPercent });
addPolyToggle("#poB", "SAW", "bSaw");
addPolyToggle("#poB", "TRI", "bTri");
addPolyToggle("#poB", "IMPULSO", "bPulse");
addPolyToggle("#poB", "LO FREQ", "bLo");
addPolyToggle("#poB", "KBD", "bKbd");
addPolyKnob("#pmix", "Osc A", "mA", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pmix", "Osc B", "mB", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pmix", "Rumore", "mN", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pvcf", "Taglio", "cut", { min: 30, max: 16000, exp: 1, fmt: formatHz });
addPolyKnob("#pvcf", "Risonanza", "res", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pvcf", "Inviluppo", "fEnv", { min: 0, max: 1, fmt: formatPercent });
const yKbdSeg = document.createElement("div");
yKbdSeg.style.display = "flex";
yKbdSeg.style.flexDirection = "column";
yKbdSeg.style.alignItems = "center";
yKbdSeg.style.gap = "4px";
$("#pvcf").appendChild(yKbdSeg);
seg(
  yKbdSeg,
  [
    [0, "OFF"],
    [0.5, "½"],
    [1, "1"],
  ],
  () => polyParams.kbd,
  (v) => {
    polyParams.kbd = +v;
    onPolyParamsChanged();
  },
);
{
  const l = document.createElement("span");
  l.className = "kl";
  l.textContent = "TASTIERA";
  yKbdSeg.appendChild(l);
}
[
  ["fa", "Attacco"],
  ["fd", "Decad."],
  ["fs", "Sostegno"],
  ["fr", "Rilascio"],
].forEach(([k, l]) =>
  addPolyKnob(
    "#pfe",
    l,
    k,
    k === "fs" ? { min: 0, max: 1, fmt: formatPercent } : { min: 0.001, max: 10, pow: 3, fmt: formatTime },
  ),
);
[
  ["aa", "Attacco"],
  ["ad", "Decad."],
  ["as", "Sostegno"],
  ["ar", "Rilascio"],
].forEach(([k, l]) =>
  addPolyKnob(
    "#pae",
    l,
    k,
    k === "as" ? { min: 0, max: 1, fmt: formatPercent } : { min: 0.001, max: 10, pow: 3, fmt: formatTime },
  ),
);
addPolyKnob("#ppm", "Inv. filtro", "pmEnv", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#ppm", "Osc B", "pmB", { min: 0, max: 1, fmt: formatPercent });
addPolyToggle("#ppm", "→ FREQ A", "pmFA");
addPolyToggle("#ppm", "→ PW A", "pmPW");
addPolyToggle("#ppm", "→ FILTRO", "pmFl");
addPolyKnob("#plfo", "Velocità", "lRate", {
  min: 0.05,
  max: 30,
  exp: 1,
  fmt: (v) => v.toFixed(v < 1 ? 2 : 1) + "Hz",
});
addPolyKnob("#plfo", "Quantità", "lAmt", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#plfo", "Rumore", "lNoise", { min: 0, max: 1, fmt: formatPercent });
addPolyToggle("#plfo", "SAW", "lSaw");
addPolyToggle("#plfo", "TRI", "lTri");
addPolyToggle("#plfo", "QUADRA", "lSq");
addPolyToggle("#plfo", "→ FREQ A", "lFA");
addPolyToggle("#plfo", "→ FREQ B", "lFB");
addPolyToggle("#plfo", "→ PW A", "lPWA");
addPolyToggle("#plfo", "→ PW B", "lPWB");
addPolyToggle("#plfo", "→ FILTRO", "lFl");
addPolyKnob("#pvoice", "Glide", "glide", { min: 0, max: 2, pow: 3, fmt: formatTime });
addPolyKnob("#pvoice", "Detune", "uDet", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pvoice", "Velocity", "vel", { min: 0, max: 1, fmt: formatPercent });
addPolyKnob("#pvoice", "Bend", "bendR", { min: 1, max: 12, step: 1, fmt: (v) => "±" + v + " st" });
// the old tape echo is deprecated (V2.9.0): the two echo knobs drive the sends to R-ECHO and TAMBURO
[
  ["Eco R-ECHO", "send1"],
  ["Eco TAMBURO", "send2"],
].forEach(([label, k]) =>
  knob($("#pvoice"), {
    label,
    min: 0,
    max: 1,
    def: 0,
    get: () => volanteFx.stripSettings(polyParams)[k],
    set: (v) => {
      polyParams = volanteFx.withStrip(polyParams, k, v);
    },
    fmt: formatPercent,
    after: onPolyParamsChanged,
  }),
);
addPolyKnob("#pvoice", "Volume", "vol", { min: 0, max: 1, fmt: formatPercent });
{
  const r = () => $("#yUni").classList.toggle("on", !!polyParams.uni);
  $("#yUni").onclick = () => {
    initAudio();
    polyParams.uni = polyParams.uni ? 0 : 1;
    if (polyNode) polyNode.port.postMessage({ t: "panic" });
    r();
    onPolyParamsChanged();
  };
  renders.push(r);
  r();
}

// --- schede ---
const POLY_TABS = [
  ["osc", "OSC"],
  ["vcf", "FILTRO"],
  ["env", "INVIL."],
  ["mod", "MOD"],
  ["voice", "VOCE"],
  ["prog", "PROG."],
];
let polyTab = "osc";
POLY_TABS.forEach(([k, l]) => {
  const b = document.createElement("button");
  b.textContent = l;
  b.dataset.y = k;
  b.onclick = () => setPolyTab(k);
  $("#ytabs").appendChild(b);
});
function setPolyTab(k) {
  polyTab = k;
  document.querySelectorAll(".ysec").forEach((s) => s.classList.toggle("show", s.dataset.y === k));
  document.querySelectorAll("#ytabs button").forEach((b) => b.classList.toggle("on", b.dataset.y === k));
  if (k === "prog") renderPolyPrograms();
}
setPolyTab("osc");
$("#ylcd").onclick = () => {
  if (matchMedia("(min-width:860px) and (min-height:600px)").matches) {
    document.querySelector(".ysec[data-y=prog]").scrollIntoView({ behavior: "smooth" });
    return;
  }
  setPolyTab(polyTab === "prog" ? "osc" : "prog");
};

// --- programmi ---
let polySaveToMode = false,
  yFacArm = 0;
const POLY_BANK_NAMES = ["OTTONI", "ARCHI", "TASTIERE", "BASSI", "EFFETTI"];
let polyBank = Math.floor(polyState.cur / 8);
function renderPolyPrograms() {
  const bk = $("#ybanks");
  bk.innerHTML = "";
  POLY_BANK_NAMES.forEach((n, k) => {
    const b = document.createElement("button");
    b.title = "Trascina su un altro banco per copiarlo";
    b.textContent = k + 1 + " " + n;
    b.classList.toggle("on", k === polyBank);
    b.onclick = () => {
      polyBank = k;
      renderPolyPrograms();
    };
    bk.appendChild(b);
  });
  const g = $("#yprogs");
  g.innerHTML = "";
  g.classList.toggle("saveto", polySaveToMode);
  for (let i = polyBank * 8; i < polyBank * 8 + 8; i++) {
    const b = document.createElement("button");
    b.className = "yp" + (i === polyState.cur ? " on" : "") + (polyState.user[i] ? " user" : "");
    b.dataset.pk = "poly";
    b.dataset.pi = i;
    b.title = "Trascina su un altro programma per scambiarli · Alt per copiare";
    b.innerHTML = "<i>" + polyProgramLabel(i) + "</i>";
    b.appendChild(document.createTextNode(polyProgramName(i)));
    b.onclick = () => {
      initAudio();
      if (polySaveToMode) {
        polySaveToMode = false;
        $("#ySaveTo").classList.remove("on");
        storePolyProgram(i);
        return;
      }
      loadPolyProgram(i);
    };
    g.appendChild(b);
  }
  const nm = $("#yName");
  if (document.activeElement !== nm && !polySaveToMode) nm.value = polyProgramName(polyState.cur);
}
function storePolyProgram(i) {
  const n = ($("#yName").value.trim() || polyProgramName(polyState.cur)).toUpperCase().slice(0, 14);
  polyState.user[i] = { n, p: Object.assign({}, polyParams) };
  polyState.cur = i;
  yEdited = false;
  delete polyState.edit;
  savePolyState();
  renderPolyLcd();
  renderPolyPrograms();
  toast("Programma " + polyProgramLabel(i) + " salvato: " + n);
}
$("#ySave").onclick = () => storePolyProgram(polyState.cur);
// spostare e copiare programmi (trascinando): vedi vPD in fondo
const polyProgramSnapshot = (i) => ({ n: polyProgramName(i), p: Object.assign({}, polyProgramParams(i)) });
window.yProgOps = {
  name: (i) => polyProgramName(i),
  bankName: (k) => POLY_BANK_NAMES[k],
  swap(i, j) {
    const a = polyProgramSnapshot(i),
      b = polyProgramSnapshot(j);
    polyState.user[i] = b;
    polyState.user[j] = a;
    if (polyState.cur === i) polyState.cur = j;
    else if (polyState.cur === j) polyState.cur = i;
    savePolyState();
    renderPolyLcd();
    renderPolyPrograms();
  },
  copy(i, j) {
    polyState.user[j] = polyProgramSnapshot(i);
    savePolyState();
    renderPolyLcd();
    renderPolyPrograms();
  },
  bank(k) {
    polyBank = k;
    renderPolyPrograms();
  },
  copyBank(a, b) {
    for (let k = 0; k < 8; k++) polyState.user[b * 8 + k] = polyProgramSnapshot(a * 8 + k);
    savePolyState();
    renderPolyLcd();
    renderPolyPrograms();
  },
};
$("#ySaveTo").onclick = () => {
  polySaveToMode = !polySaveToMode;
  $("#ySaveTo").classList.toggle("on", polySaveToMode);
  renderPolyPrograms();
  if (polySaveToMode) toast("Tocca il programma dove salvare", 3000);
};
$("#yFactory").onclick = () => {
  if (Date.now() - yFacArm > 2500) {
    yFacArm = Date.now();
    $("#yFactory").textContent = "CONFERMA?";
    setTimeout(() => ($("#yFactory").textContent = "FABBRICA"), 2500);
    return;
  }
  yFacArm = 0;
  $("#yFactory").textContent = "FABBRICA";
  delete polyState.user[polyState.cur];
  loadPolyProgram(polyState.cur);
  toast("Ripristinato il suono di fabbrica");
};
$("#yPrev").onclick = () => loadPolyProgram(polyState.cur - 1);
$("#yNext").onclick = () => loadPolyProgram(polyState.cur + 1);

// --- tastiera, ruote, hold ---
const polyKeyboardEl = $("#ykbd"),
  yDown = new Set(),
  yPtrs = new Map();
let polyKeyElements = {},
  yOct = 0;
const polyLowestKeyNote = () => (visibleKeyCount() > 25 ? 36 : 48) + yOct * 12;
function buildPolyKeyboard() {
  polyKeyboardEl.innerHTML = "";
  polyKeyElements = {};
  const blk = [1, 3, 6, 8, 10],
    whites = [],
    NK = visibleKeyCount();
  for (let i = 0; i < NK; i++) if (!blk.includes(i % 12)) whites.push(i);
  const W = 100 / whites.length;
  whites.forEach((i) => {
    const d = document.createElement("div");
    d.className = "w";
    d.dataset.i = i;
    if (i % 12 === 0) d.textContent = "C" + (Math.floor((polyLowestKeyNote() + i) / 12) - 1);
    polyKeyboardEl.appendChild(d);
    polyKeyElements[i] = d;
  });
  for (let i = 0; i < NK; i++)
    if (blk.includes(i % 12)) {
      const wi = whites.indexOf(i - 1),
        d = document.createElement("div");
      d.className = "b";
      d.dataset.i = i;
      d.style.left = (wi + 1) * W - W * 0.31 + "%";
      d.style.width = W * 0.62 + "%";
      polyKeyboardEl.appendChild(d);
      polyKeyElements[i] = d;
    }
  yDown.forEach((n) => markPolyKey(n, true));
}
function markPolyKey(n, on) {
  const k = polyKeyElements[n - polyLowestKeyNote()];
  if (k) k.classList.toggle("down", on);
}
function polyKey(n, on, vel = 0.8) {
  if (!polyNode) {
    if (on) polyInit();
    return;
  }
  if (on) {
    if (yDown.has(n)) return;
    yDown.add(n);
    markPolyKey(n, true);
    polyNode.port.postMessage({ t: "on", n, v: vel });
  } else {
    if (!yDown.has(n)) return;
    yDown.delete(n);
    markPolyKey(n, false);
    polyNode.port.postMessage({ t: "off", n });
  }
}
function trackPolyPointer(e) {
  const t = document.elementFromPoint(e.clientX, e.clientY),
    k = t && t.closest && t.closest(".w,.b");
  const n = k && polyKeyboardEl.contains(k) ? polyLowestKeyNote() + +k.dataset.i : null,
    prev = yPtrs.get(e.pointerId);
  if (prev === n) return;
  if (prev != null) polyKey(prev, false);
  if (n != null) polyKey(n, true);
  yPtrs.set(e.pointerId, n);
}
polyKeyboardEl.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  initAudio();
  try {
    polyKeyboardEl.setPointerCapture(e.pointerId);
  } catch (_) {}
  yPtrs.set(e.pointerId, null);
  trackPolyPointer(e);
});
polyKeyboardEl.addEventListener("pointermove", (e) => {
  if (yPtrs.has(e.pointerId)) trackPolyPointer(e);
});
const onPolyPointerUp = (e) => {
  const p = yPtrs.get(e.pointerId);
  if (p != null) polyKey(p, false);
  yPtrs.delete(e.pointerId);
};
polyKeyboardEl.addEventListener("pointerup", onPolyPointerUp);
polyKeyboardEl.addEventListener("pointercancel", onPolyPointerUp);
buildPolyKeyboard();
let lastNK = visibleKeyCount();
addEventListener("resize", () => {
  const n = visibleKeyCount();
  if (n !== lastNK) {
    lastNK = n;
    buildKbd();
    buildPolyKeyboard();
  }
});
const renderPolyOctave = () => {
  $("#yOctV").textContent = (yOct > 0 ? "+" : "") + yOct;
  buildPolyKeyboard();
};
$("#yOctDn").onclick = () => {
  if (yOct > -2) {
    yOct--;
    renderPolyOctave();
  }
};
$("#yOctUp").onclick = () => {
  if (yOct < 2) {
    yOct++;
    renderPolyOctave();
  }
};
let polyHoldOn = false;
function setPolyHold(on) {
  polyHoldOn = on;
  $("#yHold").classList.toggle("on", on);
  if (polyNode) polyNode.port.postMessage({ t: "hold", v: on });
}
$("#yHold").onclick = () => {
  initAudio();
  setPolyHold(!polyHoldOn);
};
$("#yStop").onclick = () => {
  if (polyNode) polyNode.port.postMessage({ t: "panic" });
  yDown.clear();
  document.querySelectorAll("#ykbd .down").forEach((k) => k.classList.remove("down"));
  setPolyHold(false);
};
const polyPitchWheel = wheel($("#yPitchW"), true, (v) => {
  if (polyNode) polyNode.port.postMessage({ t: "bend", v });
});
const polyModWheel = wheel($("#yModW"), false, (v) => {
  if (polyNode) polyNode.port.postMessage({ t: "pmw", v: Math.max(0, v) });
});
regWheel("pvoice:Ruota pitch:0", "Ruota pitch", $("#yPitchW"), polyPitchWheel);
regWheel("pvoice:Ruota mod:0", "Ruota mod", $("#yModW"), polyModWheel);

// --- MIDI per il polifonico ---
const DEFAULT_CC_POLY = {
  21: "pvcf:Taglio:0",
  22: "pvcf:Risonanza:0",
  23: "pvcf:Inviluppo:0",
  24: "ppm:Inv. filtro:0",
  25: "poB:Freq:0",
  26: "poA:PW:0",
  27: "plfo:Velocità:0",
  28: "pvoice:Glide:0",
  41: "pae:Attacco:0",
  42: "pae:Decad.:0",
  43: "pae:Sostegno:0",
  44: "pae:Rilascio:0",
  45: "pfe:Attacco:0",
  46: "pfe:Decad.:0",
  47: "pfe:Sostegno:0",
  48: "pfe:Rilascio:0",
  7: "pvoice:Volume:0",
};
delete DEFAULT_CC_SYNTH[48];
delete DEFAULT_CC_PAD[48];
delete DEFAULT_CC_POLY[48];
DEFAULT_CC_SYNTH[7] = "mix:Volume:0";
DEFAULT_CC_PAD[7] = "pvolK:Volume:0";
DEFAULT_CC_POLY[7] = "pvoice:Volume:0";
function runProgramAction(id) {
  const d = id === "act:prev" ? -1 : 1;
  if (currentScreen === 3) {
    loadBassPreset(bassState.cur + d);
    return;
  }
  if (currentScreen === 2) loadPolyProgram(polyState.cur + d);
  else if (currentScreen === 1) setProg((drumPrograms.cur + d + 10) % 10);
}
document.addEventListener(
  "click",
  (e) => {
    if (!learnMode) return;
    const b = e.target.closest && e.target.closest("[data-act]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    learnArmedId = b.dataset.act;
    markArmedKnob();
    startLearnArmTimeout();
    toast(
      "Ora premi il pulsante della tastiera per " +
        (learnArmedId === "act:prev" ? "programma ◀" : "programma ▶"),
      3500,
    );
  },
  true,
);
renderPolyLcd();
renderPolyPrograms();
