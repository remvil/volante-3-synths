// ------------------------------------------------------------------------------------------------
// Synth notes: keyOn and keyOff add and remove a note from heldNotes and decide whether to play it,
// pass it to the arpeggiator or transpose the sequencer. panic stops everything.
// ------------------------------------------------------------------------------------------------

import { audioCtx, initAudio, voices } from "../../audio/engine.js";
import { markKey } from "./keyboard.js";
import { playing, startClock, stopClock } from "./sequencer.js";
import {
  holdOn,
  playMode,
  rec,
  sel,
  seqSettings,
  setSel,
  setTranspose,
  steps,
  synthParams,
} from "./state.js";
import { renderPads } from "./steps.js";
import { renderTranspose } from "./transport.js";
import { now, releaseVoice, startVoice } from "./voice.js";

export const heldNotes = [];

export let arpNotes = [];

/**
 * Synth note n pressed. TASTI: plays it. ARP: adds it to the arpeggio. SEQ: with REC writes it into
 * the selected step, while playing transposes the sequence, otherwise plays it.
 */
export function keyOn(n) {
  initAudio();
  if (heldNotes.includes(n)) return;
  heldNotes.push(n);
  markKey(n, true);
  if (playMode === "keys") {
    startVoice(n, now(), { legato: heldNotes.length > 1 });
  } else if (playMode === "arp") {
    if (holdOn && heldNotes.length === 1) arpNotes = [];
    if (!arpNotes.includes(n)) arpNotes.push(n);
    if (!playing) startClock();
  } else {
    if (rec) {
      steps[sel].n = n;
      steps[sel].on = 1;
      startVoice(n, now());
      releaseVoice(n, now() + 0.22);
      setSel((sel + 1) % seqSettings.len);
      renderPads();
    } else if (playing) {
      setTranspose(n - steps[0].n);
      renderTranspose();
    } else startVoice(n, now(), { legato: heldNotes.length > 1 });
  }
}

/** Synth note n released: stops it, or leaves it to HOLD, the arpeggiator or the sequencer. */
export function keyOff(n) {
  const i = heldNotes.indexOf(n);
  if (i < 0) return;
  heldNotes.splice(i, 1);
  markKey(n, false);
  if (!audioCtx) return;
  if (playMode === "arp") {
    if (!holdOn) {
      arpNotes = arpNotes.filter((x) => x !== n);
      if (!arpNotes.length) stopClock();
    }
    return;
  }
  if (playMode === "seq" && (rec || playing)) return;
  if (holdOn) return;
  if (synthParams.mono) {
    if (heldNotes.length) startVoice(heldNotes[heldNotes.length - 1], now(), { legato: true });
    else releaseVoice(null, now());
  } else releaseVoice(n, now());
}

/** Releases every Synth note whose key is no longer pressed (used when HOLD turns off). */
export function releaseUnheld() {
  if (!audioCtx) return;
  if (playMode === "arp") {
    arpNotes = heldNotes.slice();
    if (!arpNotes.length) stopClock();
    return;
  }
  if (synthParams.mono) {
    if (!heldNotes.length) releaseVoice(null, now());
  } else voices.filter((v) => !heldNotes.includes(v.note)).forEach((v) => v.release(now()));
}

/** Stops the clock and every Synth note, and clears the keys held. */
export function panic() {
  stopClock();
  voices.slice().forEach((v) => v.stop());
  heldNotes.length = 0;
  arpNotes = [];
  document.querySelectorAll(".down").forEach((k) => k.classList.remove("down"));
}
