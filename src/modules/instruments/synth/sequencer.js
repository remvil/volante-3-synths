// ------------------------------------------------------------------------------------------------
// 8-step sequencer and arpeggiator. scheduleAhead runs every 25 ms and schedules the notes of the
// next 120 ms on the audio clock, so the timing does not depend on the browser load.
// ------------------------------------------------------------------------------------------------

import { audioCtx, initAudio } from "../../audio/engine.js";
import { clamp } from "../../core/util.js";
import { STEP_RATES } from "./defaults.js";
import { arpNotes } from "./notes.js";
import { playMode, seqSettings, steps, synthParams, transpose } from "./state.js";
import { highlightStep } from "./steps.js";
import { renderPlayButton } from "./transport.js";
import { now, releaseVoice, startVoice } from "./voice.js";

export let playing = false,
  nextStepTime = 0,
  stepIndex = 0,
  arpPos = 0,
  slidePrev = null,
  stepUiQueue = [];

export let timer;

/** Length of one step in seconds, from BPM and division. */
export function stepDuration() {
  return (60 / seqSettings.bpm) * STEP_RATES[seqSettings.rate][1];
}

/** Starts the sequencer or the arpeggiator. */
export function startClock() {
  initAudio();
  if (playing) return;
  playing = true;
  stepIndex = 0;
  arpPos = 0;
  slidePrev = null;
  nextStepTime = now() + 0.06;
  scheduleAhead();
  renderPlayButton();
}

/** Stops the sequencer or the arpeggiator and its note. */
export function stopClock() {
  if (!playing) return;
  playing = false;
  clearTimeout(timer);
  if (audioCtx) {
    releaseVoice(null, now());
  }
  slidePrev = null;
  stepUiQueue = [];
  highlightStep(-1);
  renderPlayButton();
}

/** Every 25 ms: schedules the steps of the next 120 ms on the audio clock, with swing. */
export function scheduleAhead() {
  if (!playing) return;
  while (nextStepTime < now() + 0.12) {
    const d = stepDuration(),
      dur = d * (stepIndex % 2 === 0 ? 1 + seqSettings.swing : 1 - seqSettings.swing);
    schedule(stepIndex, nextStepTime, dur);
    nextStepTime += dur;
    stepIndex++;
  }
  timer = setTimeout(scheduleAhead, 25);
}

/** Schedules step k at time t, lasting dur: a sequencer step or the next arpeggiator note. */
export function schedule(k, t, dur) {
  if (playMode === "seq") {
    const i = k % seqSettings.len,
      s = steps[i];
    stepUiQueue.push({ i, t });
    if (s.on) {
      const n = clamp(s.n + transpose, 12, 108),
        leg = slidePrev != null;
      if (leg && !synthParams.mono) releaseVoice(slidePrev, t);
      startVoice(n, t, { acc: s.acc, legato: leg && synthParams.mono, glide: Math.min(0.09, dur * 0.5) });
      if (s.sl) slidePrev = n;
      else {
        releaseVoice(n, t + dur * seqSettings.gate);
        slidePrev = null;
      }
    } else if (slidePrev != null) {
      releaseVoice(slidePrev, t);
      slidePrev = null;
    }
  } else if (playMode === "arp") {
    stepUiQueue.push({ i: -2, t });
    const list = arpList();
    if (!list.length) return;
    const n =
      seqSettings.arpPat === "rnd"
        ? list[Math.floor(Math.random() * list.length)]
        : list[arpPos % list.length];
    arpPos++;
    startVoice(n, t, { acc: arpPos % 4 === 1 });
    releaseVoice(n, t + dur * seqSettings.gate);
  }
}

/**
 * The notes the arpeggiator plays, in order: pattern (up, down, up-down, as played) and octaves.
 */
export function arpList() {
  if (!arpNotes.length) return [];
  const b = seqSettings.arpPat === "ord" ? arpNotes.slice() : arpNotes.slice().sort((a, c) => a - c);
  let l = [];
  for (let o = 0; o < seqSettings.arpOct; o++) l = l.concat(b.map((n) => n + 12 * o));
  if (seqSettings.arpPat === "down") l.reverse();
  if (seqSettings.arpPat === "ud" && l.length > 2) l = l.concat(l.slice(1, -1).reverse());
  return l;
}

/** Sets slidePrev from another module. */
export function setSlidePrev(value) {
  return (slidePrev = value);
}
