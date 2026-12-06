// ---- stato del display ----------------------------------------------------------------------
// ------------------------------------------------------------------------------------------------
// Display e luci della Novation SL MkIII (49SL), scritti con SysEx sulla porta InControl. Il
// display si accende da solo quando una SL MkIII è collegata (autoSlDisplay, chiamata da ACCENDI) e
// si riscrive ogni pochi secondi, perché la tastiera mostra Volante solo in modalità InControl e
// non avvisa quando ci entri. Contiene anche cosa mostrare per ogni schermata (SL_LAYOUT) e la
// gestione di manopole, fader, pad e tasti della SL in InControl (onSlMk3Message). Il supporto alla
// SL MkII è stato tolto.
//
// Definisce: slDisplayOn, slMidiAccess, slRefreshTimer, slMk3LastOut, slAllOutputs, toSlAscii,
//   SL_LAYOUT, refreshSlDisplay, hookSlInputs, setSlDisplay, autoSlDisplay, SL_MK3_SYSEX_HEADER,
//   isSlMk3Port, slMk3Active, slMk3Outputs, slMk3ControlId, slMk3Label, slMk3TextMsg,
//   slMk3ValueText, slMk3Value127, sendToSlMk3, writeSlMk3Column, writeSlMk3Display,
//   slMk3NoteLight, bankStep, slMk3ProgramLights, startSlMk3, SL3_STEP, sl3T, onSlMk3Message.
//
// Usa da altri file:
//   core/02-audio.js: initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: currentScreen, drumPrograms, padRelease, renderPad, selectedPad, setProg,
//   setScreen, triggerPad.
//   core/08-midi.js: DEFAULT_CC_PAD, DEFAULT_CC_SYNTH, applyCcToKnob, dispatchMidi, learnArmedId,
//   learnMode, midiAccess, midiCC, midiInputs, midiMapLookup, midiStatus, toast.
//   core/09-poli8.js: DEFAULT_CC_POLY, loadPolyProgram, polyProgramLabel, polyProgramName,
//   polyState, runProgramAction.
//   core/11-basso.js: DEFAULT_CC_BASS, bassState, loadBassPreset.
//
// Cambia variabili o sostituisce funzioni di altri file: midiAccess, selectedPad.
// ------------------------------------------------------------------------------------------------
// Il display si accende da solo quando una SL MkIII è collegata: non c'è più un pulsante.
// La tastiera mostra quello che scrive Volante solo in modalità InControl (tasto InControl
// sulla SL); nelle altre modalità ignora questi messaggi.
let slDisplayOn = false, // true quando Volante sta scrivendo sul display di una SL MkIII
  slMidiAccess = null, // accesso MIDI con permesso SysEx, necessario per scrivere sui display
  slRefreshTimer = null,
  slMk3LastOut = 0; // ultimo invio alla SL (ms): per il rinfresco periodico
const slAllOutputs = () =>
  slMidiAccess ? [...slMidiAccess.outputs.values()].filter((o) => o.state !== "disconnected") : [];
// i display accettano solo caratteri ASCII: toglie accenti e simboli
const toSlAscii = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/→/g, ">")
    .replace(/[^\x20-\x7E]/g, "");

// nomi mostrati sui display per ogni schermata (0 Synth, 1 Pad, 2 Poli 8, 3 Basso):
// pot = manopole (CC 21–28), sld = fader (CC 41–48). Un collegamento fatto col LEARN ha la precedenza.
const SL_LAYOUT = {
  3: {
    pot: ["TAGLIO", "RISON.", "INVILUPP", "DECAD.", "GLIDE", "DRIVE", "VOLUME", ""],
    sld: ["", "", "", "", "", "", "", "MASTER"],
  },
  0: {
    pot: ["TAGLIO", "ENFASI", "INV.FILT", "DRIVE", "ATTACCO", "DECAD.", "SOSTEGNO", "RILASCIO"],
    sld: ["OSC1", "OSC2", "OSC3", "RUMORE", "LFO VEL", "LFO>PIT", "LFO>FIL", "MASTER"],
  },
  1: {
    pot: ["FILTRO", "ENFASI", "DRIVE", "RIV MIX", "RIV DUR", "ECO MIX", "ECO TEMP", "ECO RIP"],
    sld: ["FILTRO", "ENFASI", "DRIVE", "RIV MIX", "RIV DUR", "RIV TONO", "ECO MIX", "MASTER"],
  },
  2: {
    pot: ["TAGLIO", "RISON.", "INV.FILT", "POLYMOD", "OSC B", "PW A", "LFO VEL", "GLIDE"],
    sld: ["V.ATT", "V.DEC", "V.SUS", "V.REL", "F.ATT", "F.DEC", "F.SUS", "MASTER"],
  },
};
// aggiorna il display, al massimo una volta ogni 60 ms (force: subito)
function refreshSlDisplay(force) {
  clearTimeout(slRefreshTimer);
  slRefreshTimer = setTimeout(() => writeSlMk3Display(), force ? 0 : 60);
}
function hookSlInputs(acc) {
  acc.inputs.forEach((inp) => {
    inp.onmidimessage = dispatchMidi;
  });
}
// Accende o spegne il display. Serve il permesso SysEx: il browser lo chiede una volta,
// l'app per Mac lo dà da sola.
async function setSlDisplay(on, quiet) {
  if (!on) {
    slDisplayOn = false;
    return;
  }
  if (!navigator.requestMIDIAccess) return;
  try {
    const acc = await navigator.requestMIDIAccess({ sysex: true });
    if (midiAccess && midiAccess !== acc)
      midiAccess.inputs.forEach((i) => {
        i.onmidimessage = null;
      });
    midiAccess = acc;
    slMidiAccess = acc;
    hookSlInputs(acc);
    // tastiere collegate o scollegate: riaggancia gli ingressi e riaccende il display se serve
    acc.onstatechange = () => {
      hookSlInputs(acc);
      const n = midiStatus();
      const was = slMk3Active;
      slMk3Active = slAllOutputs().some(isSlMk3Port);
      if (slMk3Active && !was) {
        startSlMk3();
        toast("SL MkIII collegata: premi InControl sulla tastiera per vedere Volante sui display", 5000);
      } else if (!slMk3Active && was) toast("SL MkIII scollegata", 2500);
      else if (!slMk3Active)
        toast(
          n
            ? "MIDI: " +
                midiInputs()
                  .map((i) => i.name)
                  .join(", ")
            : "MIDI: nessuna tastiera collegata",
        );
    };
  } catch (e) {
    if (!quiet)
      toast(
        "Il browser non ha dato il permesso SysEx: senza, i display della SL non si possono scrivere",
        4500,
      );
    slDisplayOn = false;
    return;
  }
  slDisplayOn = true;
  slMk3Active = slAllOutputs().some(isSlMk3Port);
  if (slMk3Active) {
    startSlMk3();
    if (!quiet)
      toast(
        slMk3Outputs().some((o) => /incontrol/i.test(o.name))
          ? "SL MkIII collegata: premi InControl sulla tastiera per vedere Volante sui display"
          : "Non vedo la porta InControl: collega la SL MkIII col cavo USB",
        6000,
      );
  }
  midiStatus();
}
// Dopo ACCENDI: se tra le porte c'è una SL MkIII, accende il display da solo.
// Lo fa anche quando la SL viene collegata dopo, appena ottenuto il permesso SysEx.
function autoSlDisplay() {
  const outs = midiAccess ? [...midiAccess.outputs.values()] : [];
  if (outs.some(isSlMk3Port) && !slDisplayOn) return setSlDisplay(true, false);
  if (midiAccess && !slMidiAccess) {
    // nessuna SL adesso: se ne arriva una più tardi, accende il display
    const prev = midiAccess.onstatechange;
    midiAccess.onstatechange = (ev) => {
      if (prev) prev(ev);
      if (!slDisplayOn && [...midiAccess.outputs.values()].some(isSlMk3Port)) setSlDisplay(true, false);
    };
  }
}

// ---- SL MkIII ---------------------------------------------------------------------------------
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
  slMk3LastOut = Date.now();
  slMk3Outputs().forEach((o) => {
    try {
      o.send(b);
    } catch (e) {
      console.warn(e);
    }
  });
}
function writeSlMk3Column(i) {
  const m = SL_LAYOUT[currentScreen],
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
// Schermo centrale (il quinto display, colonna 8 del protocollo SL MkIII): quattro testi da 9
// caratteri. A sinistra lo strumento e il banco, a destra il nome del programma su due righe.
function slMk3CenterTexts() {
  let l1 = ["SYNTH", "DRUMPAD", "POLI 8", "BASSO"][currentScreen] || "",
    l2 = "",
    name = "";
  if (currentScreen === 2) {
    l2 = "BANCO " + (Math.floor(polyState.cur / 8) + 1) + "-" + ((polyState.cur % 8) + 1);
    name = polyProgramName(polyState.cur);
  } else if (currentScreen === 1) {
    l2 = "PROG " + (drumPrograms.cur + 1);
    name = drumPrograms.progs[drumPrograms.cur].name || "";
  } else if (currentScreen === 3) {
    l2 = "PRESET " + String(bassState.cur + 1).padStart(2, "0");
    name = BASS_PRESETS[bassState.cur][0];
  }
  name = toSlAscii(name).toUpperCase().trim();
  // il nome va a capo sulla seconda riga, possibilmente tra due parole
  let r1 = name.slice(0, 9),
    r2 = name.slice(9, 18);
  if (name.length > 9) {
    const cut = name.lastIndexOf(" ", 9);
    if (cut > 0) {
      r1 = name.slice(0, cut);
      r2 = name.slice(cut + 1, cut + 10);
    }
  }
  return [l1, l2, r1, r2];
}
function writeSlMk3Center() {
  const t = slMk3CenterTexts();
  return [
    ...slMk3TextMsg(8, 0, t[0]),
    ...slMk3TextMsg(8, 1, t[1]),
    ...slMk3TextMsg(8, 2, t[2]),
    ...slMk3TextMsg(8, 3, t[3]),
  ];
}
function writeSlMk3Display() {
  if (!slMk3Active || !slMk3Outputs().length) return;
  let b = writeSlMk3Center();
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
// La SL non avvisa quando entri in InControl: se per 3 secondi non è stato mandato niente,
// riscrive i display (poche centinaia di byte), così Volante compare poco dopo aver premuto InControl.
setInterval(() => {
  if (!slDisplayOn || !slMk3Active || document.hidden || Date.now() - slMk3LastOut < 3000) return;
  sendToSlMk3([...SL_MK3_SYSEX_HEADER, 0x01, 0x01, 0xf7]);
  writeSlMk3Display();
}, 1000);
