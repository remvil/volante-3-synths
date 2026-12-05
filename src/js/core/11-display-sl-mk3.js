// =============== DISPLAY Novation SL MkIII (modo InControl) ===============
// ------------------------------------------------------------------------------------------------
// Display e luci della Novation SL MkIII in modo InControl.
//
// Definisce: SL_MK3_SYSEX_HEADER, isSlMk3Port, slMk3Active, slMk3Outputs, slMk3ControlId,
//   slMk3Label, slMk3TextMsg, slMk3ValueText, slMk3Value127, sendToSlMk3, writeSlMk3Column,
//   writeSlMk3Display, slMk3NoteLight, bankStep, slMk3ProgramLights, startSlMk3, SL3_STEP, sl3T,
//   onSlMk3Message.
//
// Usa da altri file:
//   core/02-audio.js: initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: currentScreen, drumPrograms, padRelease, renderPad, selectedPad, setProg,
//   setScreen, triggerPad.
//   core/08-midi.js: DEFAULT_CC_PAD, DEFAULT_CC_SYNTH, applyCcToKnob, learnArmedId, learnMode,
//   midiCC, midiMapLookup.
//   core/09-poli8.js: DEFAULT_CC_POLY, loadPolyProgram, polyProgramLabel, polyProgramName,
//   polyState, runProgramAction.
//   core/10-display-sl-mk2.js: SL_MK2_LAYOUT, slAllOutputs, slDisplayOn, toSlAscii.
//   core/12-basso.js: DEFAULT_CC_BASS, bassState, loadBassPreset.
//
// Cambia variabili o sostituisce funzioni di altri file: selectedPad.
// ------------------------------------------------------------------------------------------------
const SL_MK3_SYSEX_HEADER = [0xf0, 0x00, 0x20, 0x29, 0x02, 0x0a, 0x01];
const isSlMk3Port = (p) => /SL\s*MK\s*III/i.test((p && p.name) || "");
let slMk3Active = false;
const slMk3Outputs = () => {
  const a = slAllOutputs().filter(isSlMk3Port),
    ic = a.filter((o) => /incontrol/i.test(o.name));
  return ic.length ? ic : a;
};
const slMk3ControlId = (cc) => {
  if (cc === 48) return "mix:Master:0";
  let m = midiMapLookup(16, cc) || midiMapLookup(1, cc);
  if (m === "mix:Master:0") m = null;
  if (m === "none") return null;
  return (
    m ||
    (currentScreen === 3
      ? DEFAULT_CC_BASS
      : currentScreen === 2
        ? DEFAULT_CC_POLY
        : currentScreen
          ? DEFAULT_CC_PAD
          : DEFAULT_CC_SYNTH)[cc]
  );
};
const slMk3Label = (cc, arr, i) => {
  const own = midiMapLookup(16, cc);
  if (own && knobRegistry[own]) return knobRegistry[own].o.label;
  return arr[i];
};
const slMk3TextMsg = (col, obj, t) => [
  col,
  0x01,
  obj,
  ...[...toSlAscii(t).toUpperCase().slice(0, 9)].map((c) => c.charCodeAt(0)),
  0x00,
];
const slMk3ValueText = (id) => {
  const k = knobRegistry[id];
  return k ? k.o.fmt(k.o.get()) : "";
};
const slMk3Value127 = (id) => {
  const k = knobRegistry[id];
  return k ? Math.round(Math.min(1, Math.max(0, k.toN(k.o.get()))) * 127) : 0;
};
function sendToSlMk3(b) {
  if (!slDisplayOn) return;
  slMk3Outputs().forEach((o) => {
    try {
      o.send(b);
    } catch (e) {
      console.warn(e);
    }
  });
}
function writeSlMk3Column(i) {
  const m = SL_MK2_LAYOUT[currentScreen],
    kid = slMk3ControlId(21 + i),
    fid = slMk3ControlId(41 + i);
  return [
    ...slMk3TextMsg(i, 0, slMk3Label(21 + i, m.pot, i)),
    ...slMk3TextMsg(i, 1, kid ? slMk3ValueText(kid) : ""),
    ...slMk3TextMsg(i, 2, slMk3Label(41 + i, m.sld, i)),
    ...slMk3TextMsg(i, 3, fid ? slMk3ValueText(fid) : ""),
    i,
    0x03,
    0x00,
    kid ? slMk3Value127(kid) : 0,
    i,
    0x04,
    0x00,
    127,
    55,
    8,
    i,
    0x04,
    0x01,
    127,
    112,
    64,
    i,
    0x04,
    0x02,
    30,
    22,
    10,
  ];
}
function writeSlMk3Display() {
  if (!slMk3Active || !slMk3Outputs().length) return;
  let b = [];
  for (let i = 0; i < 8; i++) b = b.concat(writeSlMk3Column(i));
  sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x02, ...b, 0xf7]);
}
function slMk3NoteLight(a, b2) {
  const l = (t) => [...[...toSlAscii(t).toUpperCase().slice(0, 18)].map((c) => c.charCodeAt(0)), 0x00];
  sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x04, ...l(a), ...l(b2), 0xf7]);
}
function bankStep(d) {
  if (currentScreen === 3) {
    loadBassPreset(bassState.cur + d);
    return;
  }
  if (currentScreen === 2)
    loadPolyProgram(((Math.floor(polyState.cur / 8) + d + 5) % 5) * 8 + (polyState.cur % 8));
  else if (currentScreen === 1) setProg((drumPrograms.cur + d + 10) % 10);
}
function slMk3ProgramLights() {
  if (currentScreen === 2)
    slMk3NoteLight("BANCO " + polyProgramLabel(polyState.cur), polyProgramName(polyState.cur));
  else if (currentScreen === 1)
    slMk3NoteLight("PROGRAMMA " + (drumPrograms.cur + 1), drumPrograms.progs[drumPrograms.cur].name);
}
function startSlMk3() {
  sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x01, 0x01, 0xf7]);
  writeSlMk3Display();
  slMk3NoteLight("VOLANTE", ["SYNTH", "DRUMPAD", "POLIFONICO", "BASSO"][currentScreen]);
}
const SL3_STEP = 0.005,
  sl3T = {}; // passo per scatto delle manopole relative della SL (era .01: un giro veloce faceva tutta la corsa)
function onSlMk3Message(d) {
  const ty = d[0] & 0xf0,
    a = d[1],
    v = d[2];
  if (ty === 0xb0) {
    if (learnMode && learnArmedId) {
      midiCC(16, a, v);
      return;
    }
    if (a >= 76 && a <= 79) {
      if (v > 0) setScreen(a - 76);
      return;
    }
    if (a >= 21 && a <= 28) {
      const id = slMk3ControlId(a),
        k = knobRegistry[id];
      if (!k) return;
      const dl = v < 64 ? v : v - 128;
      k.o.set(k.fromN(Math.min(1, Math.max(0, k.toN(k.o.get()) + dl * SL3_STEP))));
      k.render();
      k.o.after && k.o.after();
      if (!sl3T[a]) {
        sl3T[a] = setTimeout(() => {
          sl3T[a] = 0;
          sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x02, ...writeSlMk3Column(a - 21), 0xf7]);
          const kk = knobRegistry[slMk3ControlId(a)];
          if (kk) slMk3NoteLight(kk.o.label, slMk3ValueText(slMk3ControlId(a)));
        }, 60);
      }
      return;
    }
    if (a >= 41 && a <= 48) {
      const id = slMk3ControlId(a);
      if (!id) return;
      applyCcToKnob(id, v);
      sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x02, ...writeSlMk3Column(a - 41), 0xf7]);
      if (knobRegistry[id]) slMk3NoteLight(knobRegistry[id].o.label, slMk3ValueText(id));
      return;
    }
    if (v > 0 && (a === 51 || a === 52 || a === 81 || a === 82 || a === 102 || a === 103)) {
      runProgramAction(a === 51 || a === 81 || a === 102 ? "act:prev" : "act:next");
      slMk3ProgramLights();
      return;
    }
    if (v > 0 && [83, 84, 85, 86, 87, 88].includes(a)) {
      bankStep([83, 85, 87].includes(a) ? 1 : -1);
      slMk3ProgramLights();
      return;
    }
    const lid = midiMapLookup(16, a);
    if (lid) {
      if (lid.startsWith("act:")) {
        if (v > 0) {
          runProgramAction(lid);
          slMk3ProgramLights();
        }
      } else applyCcToKnob(lid, v);
    }
    return;
  }
  if (ty === 0x90 || ty === 0x80) {
    const pi = a >= 96 && a <= 103 ? a - 96 : a >= 112 && a <= 119 ? a - 112 : -1;
    if (pi < 0) return;
    if (ty === 0x90 && v > 0) {
      if (currentScreen !== 1) return;
      initAudio();
      selectedPad = pi;
      triggerPad(pi, 0.25 + (0.75 * v) / 127);
      renderPad();
    } else padRelease(pi);
  }
}
