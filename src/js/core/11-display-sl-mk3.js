// =============== DISPLAY Novation SL MkIII (modo InControl) ===============
// ------------------------------------------------------------------------------------------------
// Display e luci della Novation SL MkIII in modo InControl.
//
// Definisce: S3, isSL3, sl3, sl3Outs, sl3Id, sl3Lab, sl3Txt, sl3Val, sl3N, sl3Send, sl3Col,
//   sl3Write, sl3Note, bankStep, sl3ProgNote, sl3Start, SL3_STEP, sl3T, sl3Msg.
//
// Usa da altri file:
//   core/02-audio.js: initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: currentScreen, drumPrograms, padRelease, renderPad, selectedPad, setProg,
//   setScreen, triggerPad.
//   core/08-midi.js: DEF_PAD, DEF_SYN, knobCC, learnArm, learnMode, mapGet, midiCC.
//   core/09-poli8.js: DEF_POLY, loadPolyProgram, polyProgramLabel, polyProgramName, polyState,
//   runProgramAction.
//   core/10-display-sl-mk2.js: SLMAP, slAllOuts, slAscii, slOn.
//   core/12-basso.js: DEF_BASS, bassState, loadBassPreset.
//
// Cambia variabili o sostituisce funzioni di altri file: selectedPad.
// ------------------------------------------------------------------------------------------------
const S3 = [0xf0, 0x00, 0x20, 0x29, 0x02, 0x0a, 0x01];
const isSL3 = (p) => /SL\s*MK\s*III/i.test((p && p.name) || "");
let sl3 = false;
const sl3Outs = () => {
  const a = slAllOuts().filter(isSL3),
    ic = a.filter((o) => /incontrol/i.test(o.name));
  return ic.length ? ic : a;
};
const sl3Id = (cc) => {
  if (cc === 48) return "mix:Master:0";
  let m = mapGet(16, cc) || mapGet(1, cc);
  if (m === "mix:Master:0") m = null;
  if (m === "none") return null;
  return (
    m ||
    (currentScreen === 3 ? DEF_BASS : currentScreen === 2 ? DEF_POLY : currentScreen ? DEF_PAD : DEF_SYN)[cc]
  );
};
const sl3Lab = (cc, arr, i) => {
  const own = mapGet(16, cc);
  if (own && knobRegistry[own]) return knobRegistry[own].o.label;
  return arr[i];
};
const sl3Txt = (col, obj, t) => [
  col,
  0x01,
  obj,
  ...[...slAscii(t).toUpperCase().slice(0, 9)].map((c) => c.charCodeAt(0)),
  0x00,
];
const sl3Val = (id) => {
  const k = knobRegistry[id];
  return k ? k.o.fmt(k.o.get()) : "";
};
const sl3N = (id) => {
  const k = knobRegistry[id];
  return k ? Math.round(Math.min(1, Math.max(0, k.toN(k.o.get()))) * 127) : 0;
};
function sl3Send(b) {
  if (!slOn) return;
  sl3Outs().forEach((o) => {
    try {
      o.send(b);
    } catch (e) {
      console.warn(e);
    }
  });
}
function sl3Col(i) {
  const m = SLMAP[currentScreen],
    kid = sl3Id(21 + i),
    fid = sl3Id(41 + i);
  return [
    ...sl3Txt(i, 0, sl3Lab(21 + i, m.pot, i)),
    ...sl3Txt(i, 1, kid ? sl3Val(kid) : ""),
    ...sl3Txt(i, 2, sl3Lab(41 + i, m.sld, i)),
    ...sl3Txt(i, 3, fid ? sl3Val(fid) : ""),
    i,
    0x03,
    0x00,
    kid ? sl3N(kid) : 0,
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
function sl3Write() {
  if (!sl3 || !sl3Outs().length) return;
  let b = [];
  for (let i = 0; i < 8; i++) b = b.concat(sl3Col(i));
  sl3Send([...S3, 0x02, ...b, 0xf7]);
}
function sl3Note(a, b2) {
  const l = (t) => [...[...slAscii(t).toUpperCase().slice(0, 18)].map((c) => c.charCodeAt(0)), 0x00];
  sl3Send([...S3, 0x04, ...l(a), ...l(b2), 0xf7]);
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
function sl3ProgNote() {
  if (currentScreen === 2)
    sl3Note("BANCO " + polyProgramLabel(polyState.cur), polyProgramName(polyState.cur));
  else if (currentScreen === 1)
    sl3Note("PROGRAMMA " + (drumPrograms.cur + 1), drumPrograms.progs[drumPrograms.cur].name);
}
function sl3Start() {
  sl3Send([...S3, 0x01, 0x01, 0xf7]);
  sl3Write();
  sl3Note("VOLANTE", ["SYNTH", "DRUMPAD", "POLIFONICO", "BASSO"][currentScreen]);
}
const SL3_STEP = 0.005,
  sl3T = {}; // passo per scatto delle manopole relative della SL (era .01: un giro veloce faceva tutta la corsa)
function sl3Msg(d) {
  const ty = d[0] & 0xf0,
    a = d[1],
    v = d[2];
  if (ty === 0xb0) {
    if (learnMode && learnArm) {
      midiCC(16, a, v);
      return;
    }
    if (a >= 76 && a <= 79) {
      if (v > 0) setScreen(a - 76);
      return;
    }
    if (a >= 21 && a <= 28) {
      const id = sl3Id(a),
        k = knobRegistry[id];
      if (!k) return;
      const dl = v < 64 ? v : v - 128;
      k.o.set(k.fromN(Math.min(1, Math.max(0, k.toN(k.o.get()) + dl * SL3_STEP))));
      k.render();
      k.o.after && k.o.after();
      if (!sl3T[a]) {
        sl3T[a] = setTimeout(() => {
          sl3T[a] = 0;
          sl3Send([...S3, 0x02, ...sl3Col(a - 21), 0xf7]);
          const kk = knobRegistry[sl3Id(a)];
          if (kk) sl3Note(kk.o.label, sl3Val(sl3Id(a)));
        }, 60);
      }
      return;
    }
    if (a >= 41 && a <= 48) {
      const id = sl3Id(a);
      if (!id) return;
      knobCC(id, v);
      sl3Send([...S3, 0x02, ...sl3Col(a - 41), 0xf7]);
      if (knobRegistry[id]) sl3Note(knobRegistry[id].o.label, sl3Val(id));
      return;
    }
    if (v > 0 && (a === 51 || a === 52 || a === 81 || a === 82 || a === 102 || a === 103)) {
      runProgramAction(a === 51 || a === 81 || a === 102 ? "act:prev" : "act:next");
      sl3ProgNote();
      return;
    }
    if (v > 0 && [83, 84, 85, 86, 87, 88].includes(a)) {
      bankStep([83, 85, 87].includes(a) ? 1 : -1);
      sl3ProgNote();
      return;
    }
    const lid = mapGet(16, a);
    if (lid) {
      if (lid.startsWith("act:")) {
        if (v > 0) {
          runProgramAction(lid);
          sl3ProgNote();
        }
      } else knobCC(lid, v);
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
