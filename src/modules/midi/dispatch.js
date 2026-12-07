// ------------------------------------------------------------------------------------------------
// Routing of incoming MIDI messages (onMidi) and notes (midiNoteOn, midiNoteOff).
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { bassKey, bassNotesDown } from "../instruments/bass/engine.js";
import { bassPitchWheel } from "../instruments/bass/panel.js";
import { padRelease, triggerPad } from "../instruments/drumpad/audio.js";
import { renderPad, setProg } from "../instruments/drumpad/edit.js";
import {
  currentScreen,
  drumPrograms,
  saveDrumPrograms,
  selectedPad,
  setSelectedPad,
} from "../instruments/drumpad/programs.js";
import { loadPolyProgram } from "../instruments/poly8/engine.js";
import { polyKey, polyPitchWheel, yDown } from "../instruments/poly8/keyboard.js";
import { heldNotes, keyOff, keyOn } from "../instruments/synth/notes.js";
import { pitchWheel } from "../instruments/synth/wheels.js";
import { midiCC } from "./cc.js";
import { vKbd } from "./keyboards.js";
import { flashMidiActivity, showMidiMessage } from "./learn-arm.js";
import { learnArmedId, learnMode, padLearn, setPadLearn } from "./map.js";
import { isSlMk3Port, onSlMk3Message } from "./sl-mk3.js";
import { toast } from "../ui/toast.js";

export let midiRaw = null;

export function dispatchMidi(ev) {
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
// sono manopole normali: per esempio le manopole 7 e 8 della MPK Mini MK2 mandano CC 76 e 77.
// «mk mini» serve perché la MPK Mini MK2 si presenta al computer anche come «MK Mini MK2».
export function isRawMpkCC(cc) {
  if (!midiRaw || !midiRaw.d || (midiRaw.d[0] & 0xf0) !== 0xb0 || midiRaw.d[1] !== cc) return false;
  const src = midiRaw.src;
  if (vKbd && vKbd.prof) return vKbd.prof(src) === "MPK";
  return /mpk|mk\s*mini/i.test((src && src.name) || "");
}

// Per i messaggi che l'app traduce da sola (per esempio un pad della MPK che deve suonare
// il pad del drumpad con CC 51–58): li elabora come se non arrivassero da nessuna porta.
export function midiCCTranslated(ch, cc, v) {
  const prevRaw = midiRaw;
  midiRaw = null;
  try {
    midiCC(ch, cc, v);
  } finally {
    midiRaw = prevRaw;
  }
}

export function onMidi(ev) {
  const d = ev.data;
  if (!d || !d.length) return;
  if (d[0] < 0xf0) flashMidiActivity();
  const src = ev.currentTarget || ev.target;
  if (learnMode && !learnArmedId && d[0] < 0xf0) showMidiMessage(src, d);
  if ((d[0] & 15) === 15 && d[0] < 0xf0 && (/incontrol/i.test((src && src.name) || "") || isSlMk3Port(src))) {
    onSlMk3Message(d);
    return;
  }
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

export function padForMidiNote(ch, n) {
  for (let i = 0; i < 8; i++) {
    const m = drumPrograms.padMidi[i];
    if (m && m.ch === ch && m.note === n) return i;
  }
  if (ch === 10 && n >= 36 && n <= 43 && !drumPrograms.padMidi[n - 36]) return n - 36;
  return -1;
}

export function midiNoteOn(ch, n, vel) {
  initAudio();
  if (padLearn) {
    drumPrograms.padMidi.forEach((m, i) => {
      if (m && m.ch === ch && m.note === n) drumPrograms.padMidi[i] = null;
    });
    drumPrograms.padMidi[selectedPad] = { ch, note: n };
    saveDrumPrograms();
    setPadLearn(false);
    toast("PAD " + (selectedPad + 1) + " ← nota " + n + " (canale " + ch + ") ✓");
    renderPad();
    return;
  }
  const pi = padForMidiNote(ch, n);
  if (pi >= 0) {
    if (currentScreen === 1) {
      setSelectedPad(pi);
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

export function midiNoteOff(ch, n) {
  if (bassNotesDown.includes(n)) bassKey(n, false);
  if (yDown.has(n)) polyKey(n, false);
  if (heldNotes.includes(n)) keyOff(n);
  const pi = padForMidiNote(ch, n);
  if (pi >= 0) {
    padRelease(pi);
    return;
  }
  if (currentScreen === 1 && n >= 48 && n < 56) padRelease(n - 48);
}

/** Replaces onMidi (an extension wraps it). */
export function replaceOnMidi(fn) {
  onMidi = fn;
}
