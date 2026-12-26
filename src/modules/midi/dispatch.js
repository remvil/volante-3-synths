// ------------------------------------------------------------------------------------------------
// Routing of incoming MIDI messages (onMidi) and notes (midiNoteOn, midiNoteOff).
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { clamp } from "../core/util.js";
import { bassKey, bassNotesDown } from "../instruments/bass/engine.js";
import { bassPitchWheel } from "../instruments/bass/panel.js";
import { padRelease, triggerPad } from "../instruments/drumpad/audio.js";
import { renderPad, setProg } from "../instruments/drumpad/edit.js";
import {
  drumPrograms,
  saveDrumPrograms,
  selectedPad,
  setSelectedPad,
} from "../instruments/drumpad/programs.js";
import { POLY_PROGRAM_COUNT, loadPolyProgram } from "../instruments/poly8/engine.js";
import { polyKey, polyPitchWheel, yDown } from "../instruments/poly8/keyboard.js";
import { heldNotes, keyOff, keyOn } from "../instruments/synth/notes.js";
import { pitchWheel } from "../instruments/synth/wheels.js";
import { onAftertouch } from "./aftertouch.js";
import { midiCC } from "./cc.js";
import { vKbd } from "./keyboards.js";
import { flashMidiActivity, showMidiMessage } from "./learn-arm.js";
import { learnArmedId, learnMode, padLearn, setPadLearn } from "./map.js";
import { isSlMk3Port, onSlMk3Message } from "./sl-mk3.js";
import { toast } from "../ui/toast.js";
import { currentScreen } from "../ui/screens.js";
import { t } from "../../i18n/index.js";

export let midiRaw = null;

/** Entry point of every MIDI port: remembers which port sent the message (midiRaw), then onMidi. */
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

const midiLayers = [];

/**
 * Puts a layer in front of the MIDI handling. handler(ev, next) gets every incoming message and
 * either handles it or passes it on with next(ev). The layer added last sees the message first;
 * after the last layer comes handleMidiMessage. Today, from the first to see a message:
 * midi-log (log), learn-switches (switches with LEARN), free-mapping (third keyboard and free
 * mapping), learn-per-instrument (learned links), keyboards (which instrument each keyboard plays).
 */
export function addMidiLayer(handler) {
  midiLayers.push(handler);
}

/** Handles an incoming MIDI message: through the layers, then handleMidiMessage. */
export function onMidi(ev) {
  return passToLayer(midiLayers.length - 1, ev);
}

function passToLayer(i, ev) {
  return i < 0 ? handleMidiMessage(ev) : midiLayers[i](ev, (e) => passToLayer(i - 1, e));
}

/**
 * The base handling of a MIDI message, after the layers: SL MkIII InControl messages, notes,
 * control changes, pitch bend, aftertouch and program change, for the instrument on screen.
 */
export function handleMidiMessage(ev) {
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
    const bv = pitchBendValue(a, b);
    if (currentScreen === 2) polyPitchWheel(bv);
    else if (currentScreen === 0) pitchWheel(bv);
    else if (currentScreen === 3) bassPitchWheel(bv);
  } else if (ty === 0xd0) onAftertouch(a);
  else if (ty === 0xc0) {
    if (currentScreen === 2) loadPolyProgram(a % POLY_PROGRAM_COUNT);
    else if (currentScreen === 1) setProg(a % 10);
  }
}

/** Dead zone of the pitch bend around the center, as a fraction of the range (as for the on-screen wheel). */
const BEND_DEAD_ZONE = 0.04;

/**
 * Pitch bend message (LSB a, MSB b) as a value from -1 to 1. Near the center it is 0: the MPK Mini
 * joystick, let go, does not always come back to exactly 8192, and the note would stay a little
 * bent. Outside the dead zone the value is rescaled, so the ends still reach -1 and 1; the top is
 * reached at MSB 127, also from controllers that always send LSB 0.
 */
export function pitchBendValue(a, b) {
  const raw = ((b << 7) | a) - 8192;
  const v = clamp(raw / (raw > 0 ? 8064 : 8192), -1, 1);
  if (Math.abs(v) <= BEND_DEAD_ZONE) return 0;
  return clamp((v - Math.sign(v) * BEND_DEAD_ZONE) / (1 - BEND_DEAD_ZONE), -1, 1);
}

/**
 * Drumpad pad played by note n on channel ch: a learned pad note, or channel 10 notes 36–43; -1 if
 * none.
 */
export function padForMidiNote(ch, n) {
  for (let i = 0; i < 8; i++) {
    const m = drumPrograms.padMidi[i];
    if (m && m.ch === ch && m.note === n) return i;
  }
  if (ch === 10 && n >= 36 && n <= 43 && !drumPrograms.padMidi[n - 36]) return n - 36;
  return -1;
}

/** MIDI note on: learns the pad note, plays a pad, or plays the instrument on screen. */
export function midiNoteOn(ch, n, vel) {
  initAudio();
  if (padLearn) {
    drumPrograms.padMidi.forEach((m, i) => {
      if (m && m.ch === ch && m.note === n) drumPrograms.padMidi[i] = null;
    });
    drumPrograms.padMidi[selectedPad] = { ch, note: n };
    saveDrumPrograms();
    setPadLearn(false);
    toast(t("fmt.padLinkedToNote", selectedPad + 1, n, ch));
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

/** MIDI note off: releases the note on every instrument and the pad. */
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
