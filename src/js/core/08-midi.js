// =============== MIDI ===============
// ------------------------------------------------------------------------------------------------
// Web MIDI: apertura delle porte, smistamento dei messaggi (onMidi), note e controlli (midiNoteOn,
// midiCC) e MIDI Learn delle manopole. La mappa è midiMap, salvata con la chiave "v3midi".
//
// Definisce: midiAccess, learnMode, learnArmedId, padLearn, midiMap, saveMidiMap, PAD_KNOB_GROUPS,
//   POLY_KNOB_GROUPS, screenOfControl, isKnobCC, midiMapLookup, DEFAULT_CC_SYNTH, DEFAULT_CC_PAD,
//   toastTimer, toast, midiInputs, midiStatus, midiInit, toggleMidi, armKnobForLearn,
//   learnArmTimer, startLearnArmTimeout, markMasterArmed, markArmedKnob, renderCcBadges,
//   applyCcToKnob, showMidiMessage, midiActivityTimer, flashMidiActivity, midiRaw, dispatchMidi,
//   isRawMpkCC, midiCCTranslated, onMidi, padForMidiNote, midiNoteOn, midiNoteOff, learnPending,
//   learnCurrentTarget, physicalControlName, controlName, askLearnConfirm, learnApply, midiCC.
//
// Usa da altri file:
//   core/01-stato.js: holdOn.
//   core/02-audio.js: initAudio, setSynthModWheel.
//   core/03-tasti.js: heldNotes, keyOff, keyOn, releaseUnheld.
//   core/05-interfaccia.js: $, knobRegistry, pitchWheel, setMasterVolume.
//   core/06-drumpad.js: currentScreen, drumPrograms, padRelease, renderPad, saveDrumPrograms,
//   selectedPad, setProg, setScreen, triggerPad.
//   core/09-poli8.js: DEFAULT_CC_POLY, loadPolyProgram, polyKey, polyModWheel, polyPitchWheel,
//   runProgramAction, setPolyHold, yDown.
//   core/10-display-sl-mk2.js: flashSlValue, isSlMk2Port, isSlSource, midiSrcPads, midiSrcSL,
//   onSlEncoder, renderSlButtons.
//   core/11-display-sl-mk3.js: isSlMk3Port, onSlMk3Message.
//   core/12-basso.js: DEFAULT_CC_BASS, bassKey, bassNotesDown, bassPitchWheel, setBassModWheel.
//
// Cambia variabili o sostituisce funzioni di altri file: holdOn, midiSrcPads, midiSrcSL,
//   selectedPad.
// ------------------------------------------------------------------------------------------------
let midiAccess = null,
  learnMode = false,
  learnArmedId = null,
  padLearn = false;
let midiMap = {};
try {
  midiMap = JSON.parse(localStorage.getItem("v3midi") || "{}") || {};
} catch (_) {}
let saveMidiMap = () => {
  try {
    localStorage.setItem("v3midi", JSON.stringify(midiMap));
  } catch (_) {}
};
const PAD_KNOB_GROUPS = ["pvolK", "pknobs", "fxF", "fxR", "fxE"],
  POLY_KNOB_GROUPS = ["poA", "poB", "pmix", "pvcf", "pfe", "pae", "ppm", "plfo", "pvoice"];
function screenOfControl(id) {
  if (!id || id.startsWith("act:")) return currentScreen;
  const p = id.split(":")[0];
  return p === "bknobs" ? 3 : PAD_KNOB_GROUPS.includes(p) ? 1 : POLY_KNOB_GROUPS.includes(p) ? 2 : 0;
}
const isKnobCC = (c) => (c >= 21 && c <= 28) || (c >= 41 && c <= 48) || c === 7 || c === 1 || c === 64;
Object.keys(midiMap).forEach((k) => {
  if (String(midiMap[k]).startsWith("act:")) delete midiMap[k];
});
saveMidiMap();
function midiMapLookup(ch, cc) {
  const gm = midiMap["G|" + ch + ":" + cc];
  if (gm) return gm;
  const v = midiMap[currentScreen + "|" + ch + ":" + cc];
  if (v) return v;
  const g = midiMap[ch + ":" + cc];
  return g && screenOfControl(g) === currentScreen && !g.startsWith("act:") ? g : null;
}
// mappa di base pensata per la Launchkey MK2 (manopole CC21–28, fader CC41–48, fader master CC7)
const DEFAULT_CC_SYNTH = {
  21: "filt:Taglio:0",
  22: "filt:Enfasi:0",
  23: "filt:Inviluppo:0",
  24: "filt:Drive:0",
  25: "aenv:Attacco:0",
  26: "aenv:Decad.:0",
  27: "aenv:Sostegno:0",
  28: "aenv:Rilascio:0",
  41: "oscs:Livello:0",
  42: "oscs:Livello:1",
  43: "oscs:Livello:2",
  44: "mix:Rumore:0",
  45: "lfo:Velocità:0",
  46: "lfo:→ Pitch:0",
  47: "lfo:→ Filtro:0",
  48: "echo:Mix:0",
  7: "mix:Volume:0",
};
const DEFAULT_CC_PAD = {
  21: "fxF:Taglio:0",
  22: "fxF:Enfasi:0",
  23: "fxF:Drive:0",
  24: "fxR:Mix:0",
  25: "fxR:Durata:0",
  26: "fxE:Mix:0",
  27: "fxE:Tempo:0",
  28: "fxE:Ripetiz.:0",
  41: "fxF:Taglio:0",
  42: "fxF:Enfasi:0",
  43: "fxF:Drive:0",
  44: "fxR:Mix:0",
  45: "fxR:Durata:0",
  46: "fxR:Tono:0",
  47: "fxE:Mix:0",
  48: "fxE:Ripetiz.:0",
  7: "pvolK:Volume:0",
};
let toastTimer;
function toast(t, ms = 2400) {
  const el = $("#toast");
  el.textContent = t;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), ms);
}
const midiInputs = () =>
  midiAccess ? [...midiAccess.inputs.values()].filter((i) => i.state !== "disconnected") : [];
function midiStatus() {
  const n = midiInputs().length;
  if (typeof renderSlButtons === "function" && document.getElementById("slBtn"))
    try {
      renderSlButtons();
    } catch (_) {}
  document.querySelectorAll(".midib").forEach((b) => {
    b.classList.toggle("ok", n > 0);
    b.classList.toggle("on", learnMode);
    b.lastChild.textContent = learnMode ? "LEARN" : "MIDI";
  });
  return n;
}
async function midiInit(silent) {
  if (midiAccess) return true;
  if (!navigator.requestMIDIAccess) {
    if (!silent) toast("Questo browser non supporta il MIDI: serve Chrome (Android o computer)", 4500);
    return false;
  }
  try {
    midiAccess = await navigator.requestMIDIAccess({ sysex: false });
  } catch (e) {
    if (!silent) toast("MIDI bloccato qui: apri il file volante3.html in Chrome", 4500);
    return false;
  }
  const hook = () => {
    midiAccess.inputs.forEach((inp) => {
      inp.onmidimessage = dispatchMidi;
    });
    return midiStatus();
  };
  midiAccess.onstatechange = () => {
    const n = hook();
    toast(
      n
        ? "MIDI: " +
            midiInputs()
              .map((i) => i.name)
              .join(", ")
        : "MIDI: nessuna tastiera collegata",
    );
  };
  const n = hook();
  if (!silent || n)
    toast(
      n
        ? "MIDI collegato: " +
            midiInputs()
              .map((i) => i.name)
              .join(", ")
        : "MIDI attivo, ma nessuna tastiera trovata",
      3200,
    );
  return true;
}
async function toggleMidi() {
  initAudio();
  if (!midiAccess) {
    await midiInit(false);
    return;
  }
  if (!learnMode && !midiInputs().length) {
    midiStatus();
    toast("Il browser non vede tastiere MIDI: ricollega la Launchkey e tocca di nuovo MIDI", 4500);
    return;
  }
  learnMode = !learnMode;
  learnArmedId = null;
  padLearn = false;
  document.body.classList.toggle("learn", learnMode);
  markArmedKnob();
  renderCcBadges();
  midiStatus();
  try {
    window.vFila && [0, 2].forEach((x) => vFila.build(x));
  } catch (_) {}
  toast(
    learnMode
      ? "LEARN: tocca una manopola sullo schermo, poi muovi un controllo. Ogni controllo della tastiera viene mostrato qui"
      : "Collegato: " +
          midiInputs()
            .map((i) => i.name)
            .join(", "),
    learnMode ? 3800 : 2500,
  );
}
document.querySelectorAll(".midib").forEach((b) => (b.onclick = toggleMidi));
function armKnobForLearn(id) {
  if (learnArmedId === id) {
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === id) delete midiMap[k];
    });
    saveMidiMap();
    learnArmedId = null;
    markArmedKnob();
    renderCcBadges();
    toast("Collegamento rimosso");
    return;
  }
  learnArmedId = id;
  markArmedKnob();
  startLearnArmTimeout();
  toast("Ora muovi una manopola o un fader della tastiera", 3500);
}
let learnArmTimer;
function startLearnArmTimeout() {
  clearTimeout(learnArmTimer);
  learnArmTimer = setTimeout(() => {
    if (learnArmedId) {
      learnArmedId = null;
      markArmedKnob();
      toast("Learn annullato: nessun controllo ricevuto", 2500);
    }
  }, 12000);
}
function markMasterArmed() {
  document.querySelectorAll(".mfad.armed").forEach((x) => x.classList.remove("armed"));
  if (learnArmedId === "mix:Master:0")
    document.querySelectorAll(".mfad").forEach((x) => x.classList.add("armed"));
}
function markArmedKnob() {
  markMasterArmed();
  document.querySelectorAll(".knob.armed").forEach((k) => k.classList.remove("armed"));
  if (learnArmedId && knobRegistry[learnArmedId]) knobRegistry[learnArmedId].w.classList.add("armed");
}
function renderCcBadges() {
  Object.values(knobRegistry).forEach((k) => k.w.removeAttribute("data-cc"));
  Object.entries(midiMap).forEach(([k, id]) => {
    if (knobRegistry[id]) knobRegistry[id].w.dataset.cc = "CC" + k.split(":")[1];
  });
}
function applyCcToKnob(id, val) {
  const k = knobRegistry[id];
  if (!k) return;
  if (id === "mix:Master:0") {
    setMasterVolume((val / 127) * 1.2);
    return;
  }
  k.o.set(k.fromN(val / 127));
  k.render();
  k.o.after && k.o.after();
  k.w.classList.add("act");
  clearTimeout(k.t);
  k.t = setTimeout(() => k.w.classList.remove("act"), 250);
}
function showMidiMessage(src, d) {
  const ty = d[0] & 0xf0,
    ch = (d[0] & 15) + 1,
    T =
      { 0x80: "NOTA OFF", 0x90: "NOTA", 0xb0: "CC", 0xc0: "PROGRAM", 0xe0: "PITCH", 0xd0: "AFTERTOUCH" }[
        ty
      ] || "0x" + ty.toString(16);
  if (ty === 0x80 || (ty === 0x90 && d[2] === 0)) return;
  toast(
    ((src && src.name) || "?").replace(/novation\s*/i, "") +
      " · CH" +
      ch +
      " · " +
      T +
      " " +
      d[1] +
      (d.length > 2 ? " = " + d[2] : ""),
    4000,
  );
}
let midiActivityTimer;
function flashMidiActivity() {
  document.querySelectorAll(".midib").forEach((b) => b.classList.add("act"));
  clearTimeout(midiActivityTimer);
  midiActivityTimer = setTimeout(
    () => document.querySelectorAll(".midib").forEach((b) => b.classList.remove("act")),
    90,
  );
}
// Ogni messaggio MIDI entra da qui: ricorda da quale porta arriva mentre attraversa
// onMidi e le estensioni che lo avvolgono, così midiCC sa se arriva dalla MPK.
let midiRaw = null;
function dispatchMidi(ev) {
  const prevRaw = midiRaw;
  midiRaw = { src: ev.currentTarget || ev.target, d: ev.data };
  try {
    return onMidi(ev);
  } finally {
    midiRaw = prevRaw;
  }
}
// true se il CC che si sta elaborando è proprio quello mosso sulla MPK. Sulla MPK i
// numeri che sulla 49SL sono riservati (pad 51–58, cambio strumento 76–79, master 48)
// sono manopole normali: per esempio le manopole 7 e 8 della MPK Mini 3 mandano CC 76 e 77.
function isRawMpkCC(cc) {
  if (!midiRaw || !midiRaw.d || (midiRaw.d[0] & 0xf0) !== 0xb0 || midiRaw.d[1] !== cc) return false;
  const src = midiRaw.src;
  if (window.vKbd && vKbd.prof) return vKbd.prof(src) === "MPK";
  return /mpk|mk\s*mini/i.test((src && src.name) || "");
}
// Per i messaggi che l'app traduce da sola (per esempio un pad della MPK che deve suonare
// il pad del drumpad con CC 51–58): li elabora come se non arrivassero da nessuna porta.
function midiCCTranslated(ch, cc, v) {
  const prevRaw = midiRaw;
  midiRaw = null;
  try {
    midiCC(ch, cc, v);
  } finally {
    midiRaw = prevRaw;
  }
}
function onMidi(ev) {
  const d = ev.data;
  if (!d || !d.length) return;
  if (d[0] < 0xf0) flashMidiActivity();
  const src = ev.currentTarget || ev.target;
  if (learnMode && !learnArmedId && d[0] < 0xf0) showMidiMessage(src, d);
  if ((d[0] & 15) === 15 && d[0] < 0xf0 && (/incontrol/i.test((src && src.name) || "") || isSlMk3Port(src))) {
    onSlMk3Message(d);
    return;
  }
  midiSrcSL = isSlSource(src);
  const slIns = midiInputs().filter(isSlMk2Port);
  midiSrcPads = midiSrcSL && !/\b1\b/.test(src.name || "") && (slIns.length > 1 || midiInputs().length > 1);
  const st = d[0],
    ty = st & 0xf0,
    ch = (st & 15) + 1,
    a = d[1],
    b = d[2];
  if (ty === 0x90 && b > 0) midiNoteOn(ch, a, b);
  else if (ty === 0x80 || ty === 0x90) midiNoteOff(ch, a);
  else if (ty === 0xb0) midiCC(ch, a, b);
  else if (ty === 0xe0) {
    const bv = (((b << 7) | a) - 8192) / 8192;
    if (currentScreen === 2) polyPitchWheel(bv);
    else if (currentScreen === 0) pitchWheel(bv);
    else if (currentScreen === 3) bassPitchWheel(bv);
  } else if (ty === 0xc0) {
    if (currentScreen === 2) loadPolyProgram(a % 40);
    else if (currentScreen === 1) setProg(a % 10);
  }
}
function padForMidiNote(ch, n) {
  for (let i = 0; i < 8; i++) {
    const m = drumPrograms.padMidi[i];
    if (m && m.ch === ch && m.note === n) return i;
  }
  if (ch === 10 && n >= 36 && n <= 43 && !drumPrograms.padMidi[n - 36]) return n - 36;
  return -1;
}
function midiNoteOn(ch, n, vel) {
  initAudio();
  if (midiSrcPads && n >= 36 && n <= 43 && !padLearn) {
    if (currentScreen === 1) {
      selectedPad = n - 36;
      triggerPad(n - 36, 0.25 + (0.75 * vel) / 127);
      renderPad();
    }
    return;
  }
  if (padLearn) {
    drumPrograms.padMidi.forEach((m, i) => {
      if (m && m.ch === ch && m.note === n) drumPrograms.padMidi[i] = null;
    });
    drumPrograms.padMidi[selectedPad] = { ch, note: n };
    saveDrumPrograms();
    padLearn = false;
    toast("PAD " + (selectedPad + 1) + " ← nota " + n + " (canale " + ch + ") ✓");
    renderPad();
    return;
  }
  const pi = padForMidiNote(ch, n);
  if (pi >= 0) {
    if (currentScreen === 1) {
      selectedPad = pi;
      triggerPad(pi, 0.25 + (0.75 * vel) / 127);
      renderPad();
    }
    return;
  }
  if (currentScreen === 1) return; // le note non mappate sulla schermata PAD non suonano nulla (niente pad fissi su C3–G3)
  if (currentScreen === 3) {
    bassKey(n, true, 0.2 + (0.8 * vel) / 127);
    return;
  }
  if (currentScreen === 2) {
    polyKey(n, true, 0.2 + (0.8 * vel) / 127);
    return;
  }
  keyOn(n);
}
function midiNoteOff(ch, n) {
  if (bassNotesDown.includes(n)) bassKey(n, false);
  if (yDown.has(n)) polyKey(n, false);
  if (heldNotes.includes(n)) keyOff(n);
  if (midiSrcPads && n >= 36 && n <= 43) {
    padRelease(n - 36);
    return;
  }
  const pi = padForMidiNote(ch, n);
  if (pi >= 0) {
    padRelease(pi);
    return;
  }
  if (currentScreen === 1 && n >= 48 && n < 56) padRelease(n - 48);
}
let learnPending = false;
const learnCurrentTarget = (s, ch, cc) => {
  const g = midiMap["G|" + ch + ":" + cc];
  if (g) return g;
  const v = midiMap[s + "|" + ch + ":" + cc];
  if (v) return v === "none" ? null : v;
  if (ch === 1 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47))) {
    const D = s === 2 ? DEFAULT_CC_POLY : s === 0 ? DEFAULT_CC_SYNTH : null;
    return (D && D[cc]) || null;
  }
  return null;
};
const physicalControlName = (ch, cc) =>
  ch === 1 && cc >= 21 && cc <= 28
    ? "manopola " + (cc - 20)
    : ch === 1 && cc >= 41 && cc <= 48
      ? "fader " + (cc - 40)
      : "CC " + cc;
const controlName = (id) =>
  id.startsWith("act:")
    ? id === "act:prev"
      ? "PROGRAMMA ◀"
      : "PROGRAMMA ▶"
    : window.vCatName
      ? vCatName(id)
      : knobRegistry[id]
        ? knobRegistry[id].o.label
        : id;
function askLearnConfirm(msg, yes, no) {
  const o = document.createElement("div");
  o.style.cssText =
    "position:fixed;inset:0;z-index:99999;background:#000a;display:flex;align-items:center;justify-content:center";
  o.innerHTML =
    '<div style="background:#1c1814;border:1px solid #6a5a4a;border-radius:10px;padding:18px 20px;max-width:380px;color:#e9e1cf;font:14px/1.5 \'IBM Plex Mono\',monospace;box-shadow:0 10px 40px #000"><div style="margin-bottom:14px">' +
    msg +
    '</div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-n>ANNULLA</button><button class="btn on" data-y>CONFERMA</button></div></div>';
  const done = (f) => {
    o.remove();
    removeEventListener("keydown", kd, true);
    f();
  };
  const kd = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      done(no);
    } else if (e.key === "Enter") {
      e.preventDefault();
      done(yes);
    }
  };
  o.querySelector("[data-n]").onclick = () => done(no);
  o.querySelector("[data-y]").onclick = () => done(yes);
  addEventListener("keydown", kd, true);
  document.body.appendChild(o);
  o.querySelector("[data-y]").focus();
}
function learnApply(ch, cc, arm) {
  delete midiMap[ch + ":" + cc];
  if (arm === "mix:Master:0") {
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === "mix:Master:0" || k.endsWith("|" + ch + ":" + cc)) delete midiMap[k];
    });
    midiMap["G|" + ch + ":" + cc] = arm;
  } else {
    const gk = "G|" + ch + ":" + cc;
    if (midiMap[gk] === "mix:Master:0")
      toast(
        "Quel CC era il MASTER: ora comanda " +
          (knobRegistry[arm] ? knobRegistry[arm].o.label : "il nuovo controllo") +
          " (il master resta scollegato)",
        4000,
      );
    delete midiMap[gk];
    midiMap[screenOfControl(arm) + "|" + ch + ":" + cc] = arm;
  }
  if (arm !== "mix:Master:0" && !String(arm).startsWith("act:")) {
    const sc = screenOfControl(arm),
      D = sc === 2 ? DEFAULT_CC_POLY : sc === 0 ? DEFAULT_CC_SYNTH : null;
    Object.keys(midiMap).forEach((k) => {
      if (midiMap[k] === arm && k.startsWith(sc + "|") && k !== sc + "|" + ch + ":" + cc) delete midiMap[k];
    });
    if (D)
      Object.keys(D).forEach((c2) => {
        c2 = +c2;
        if (D[c2] === arm && !(ch === 1 && c2 === cc) && !midiMap[sc + "|1:" + c2])
          midiMap[sc + "|1:" + c2] = "none";
      });
  }
  saveMidiMap();
  const lab = knobRegistry[arm]
    ? knobRegistry[arm].o.label
    : arm === "act:prev"
      ? "PROGRAMMA ◀"
      : "PROGRAMMA ▶";
  learnArmedId = null;
  markArmedKnob();
  renderCcBadges();
  toast("CC " + cc + " → " + lab.toUpperCase() + " ✓");
  try {
    window.vFila && [0, 2].forEach((x) => vFila.build(x));
  } catch (_) {}
}
function midiCC(ch, cc, v) {
  if (ch === 1 && cc >= 51 && cc <= 58 && !isRawMpkCC(cc)) {
    const i = cc - 51;
    if (learnMode && learnArmedId) {
      if (v > 0) toast("CC 51–58 suonano i pad: sono fissi, scegli un altro controllo", 3500);
      return;
    }
    if (v > 0) {
      initAudio();
      selectedPad = i;
      triggerPad(i, 1);
      if (currentScreen === 1) renderPad();
    } else padRelease(i);
    return;
  }
  if (cc >= 76 && cc <= 79 && !isRawMpkCC(cc)) {
    if (v > 0) {
      if (learnMode && learnArmedId)
        toast("I pulsanti SYNTH / PAD / POLY sono fissi: scegli un altro controllo", 3500);
      else setScreen(cc - 76);
    }
    return;
  }
  if (learnMode && learnArmedId && ((cc === 48 && !isRawMpkCC(cc)) || cc === 1)) {
    toast("Fader 8 (master) e mod wheel sono fissi: scegli un altro controllo", 3500);
    return;
  }
  if (learnMode && learnArmedId && learnArmedId.startsWith("act:") && (isKnobCC(cc) || v === 0)) {
    if (v !== 0) toast("Quello è una manopola o un fader: premi un pulsante", 3000);
    return;
  }
  if (learnPending) return;
  if (learnMode && learnArmedId) {
    if (ch === 16 && ((cc >= 21 && cc <= 28) || (cc >= 41 && cc <= 47))) ch = 1;
    const arm = learnArmedId,
      sc = screenOfControl(arm),
      cur = arm === "mix:Master:0" ? null : learnCurrentTarget(sc, ch, cc);
    const go = () => {
      learnApply(ch, cc, arm);
    };
    if (cur && cur !== arm && !String(arm).startsWith("act:")) {
      learnArmedId = null;
      learnPending = true;
      markArmedKnob();
      askLearnConfirm(
        "«" +
          physicalControlName(ch, cc) +
          "» comanda già " +
          controlName(cur) +
          ".<br>Vuoi sostituirla con " +
          controlName(arm) +
          "?",
        () => {
          learnPending = false;
          go();
        },
        () => {
          learnPending = false;
          toast("Annullato");
        },
      );
      return;
    }
    go();
    return;
  }
  let slLine = 0,
    slIdx = 0;
  if (midiSrcSL && !(learnMode && learnArmedId)) {
    if (cc >= 120 && cc <= 127) {
      onSlEncoder(cc - 120, v);
      return;
    }
    if (cc >= 8 && cc <= 15) {
      slLine = 2;
      slIdx = cc - 8;
      cc = 21 + slIdx;
    } else if (cc >= 16 && cc <= 23) {
      slLine = 4;
      slIdx = cc - 16;
      cc = 41 + slIdx;
    } else if (cc === 24 || cc === 25) {
      if (v) runProgramAction(cc === 24 ? "act:prev" : "act:next");
      return;
    }
  }
  if (cc === 48) {
    setMasterVolume((v / 127) * 1.2);
    if (slLine) flashSlValue(slLine, slIdx, "mix:Master:0");
    return;
  }
  if (cc === 1) {
    if (currentScreen === 3) setBassModWheel(v / 127);
    else if (currentScreen === 2) polyModWheel(v / 127);
    else if (currentScreen === 0) setSynthModWheel(v / 127);
    return;
  }
  if (cc === 64 && currentScreen === 2) {
    setPolyHold(v >= 64);
    return;
  }
  if (cc === 64 && currentScreen === 1) return;
  if (cc === 64) {
    const on = v >= 64;
    if (on !== holdOn) {
      holdOn = on;
      $("#hold").classList.toggle("on", holdOn);
      if (!holdOn) releaseUnheld();
    }
    return;
  }
  const id =
    midiMapLookup(ch, cc) ||
    (currentScreen === 3
      ? DEFAULT_CC_BASS
      : currentScreen === 2
        ? DEFAULT_CC_POLY
        : currentScreen
          ? DEFAULT_CC_PAD
          : DEFAULT_CC_SYNTH)[cc];
  if (!id) return;
  if (id.startsWith("act:")) {
    if (v > 0) runProgramAction(id);
    return;
  }
  applyCcToKnob(id, v);
  if (slLine) flashSlValue(slLine, slIdx, id);
}
$("#pUnlink").onclick = () => {
  const m = drumPrograms.padMidi[selectedPad];
  if (!m) return;
  drumPrograms.padMidi[selectedPad] = null;
  saveDrumPrograms();
  renderPad();
  toast("PAD " + (selectedPad + 1) + " scollegato dalla nota " + m.note, 3000);
};
$("#pMidiN").onclick = async () => {
  initAudio();
  if (!midiAccess && !(await midiInit(false))) return;
  padLearn = !padLearn;
  toast(
    padLearn ? "Suona sulla tastiera il pad da collegare al PAD " + (selectedPad + 1) : "Annullato",
    3500,
  );
};
$("#yMidiReset").onclick = () => $("#midiReset").click();
$("#midiReset").onclick = () => {
  midiMap = {};
  saveMidiMap();
  drumPrograms.padMidi = Array(8).fill(null);
  saveDrumPrograms();
  renderCcBadges();
  renderPad();
  toast("Collegamenti MIDI azzerati");
};
