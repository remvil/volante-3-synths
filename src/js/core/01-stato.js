// =============== STATO ===============
// ------------------------------------------------------------------------------------------------
// Parametri e valori iniziali del Volante-3 (synthParams), del sequencer e dell'arpeggiatore
// (seqSettings, steps). All'avvio carica lo stato salvato nel browser con la
// chiave "v3state".
//
// Definisce: synthParams,
//   seqSettings, steps, holdOn, octaveShift, playMode, tool, rec, sel, transpose.
// ------------------------------------------------------------------------------------------------
// STEP_RATES, SYNTH_DEFAULTS, SEQ_DEFAULTS, DEFAULT_STEPS e PRESETS sono in
// src/modules/instruments/synth/defaults.js
// clone e merge sono in src/modules/core/util.js
let synthParams = clone(SYNTH_DEFAULTS),
  seqSettings = clone(SEQ_DEFAULTS),
  steps = clone(DEFAULT_STEPS);
try {
  const s = JSON.parse(localStorage.getItem("v3state") || "null");
  if (s) {
    synthParams = merge(SYNTH_DEFAULTS, s.P || {});
    seqSettings = merge(SEQ_DEFAULTS, s.R || {});
    if (s.steps && s.steps.length === 8) steps = s.steps;
  }
} catch (_) {}
let holdOn = false,
  octaveShift = 0,
  playMode = "keys",
  tool = "sel",
  rec = false,
  sel = 0,
  transpose = 0;
