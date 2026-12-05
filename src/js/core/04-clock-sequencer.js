// =============== CLOCK ===============
// ------------------------------------------------------------------------------------------------
// Sequencer a 8 passi e arpeggiatore. scheduleAhead gira ogni 25 ms e prepara le note dei prossimi
// 120 ms usando l'orologio audio, così il ritmo non dipende dal carico del browser. schedule decide
// cosa suona a ogni passo.
//
// Definisce: playing, nextStepTime, stepIndex, timer, arpPos, slidePrev, stepUiQueue, stepDuration,
//   startClock, stopClock, scheduleAhead, schedule, arpList.
//
// Usa da altri file:
//   core/01-stato.js: STEP_RATES, playMode, seqSettings, steps, synthParams, transpose.
//   core/02-audio.js: audioCtx, clamp, initAudio, now, releaseVoice, startVoice.
//   core/03-tasti.js: arpNotes.
//   core/05-interfaccia.js: highlightStep, renderPlayButton.
// ------------------------------------------------------------------------------------------------
let playing = false,
  nextStepTime = 0,
  stepIndex = 0,
  timer,
  arpPos = 0,
  slidePrev = null,
  stepUiQueue = [];
function stepDuration() {
  return (60 / seqSettings.bpm) * STEP_RATES[seqSettings.rate][1];
}
function startClock() {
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
function stopClock() {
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
function scheduleAhead() {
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
function schedule(k, t, dur) {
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
function arpList() {
  if (!arpNotes.length) return [];
  const b = seqSettings.arpPat === "ord" ? arpNotes.slice() : arpNotes.slice().sort((a, c) => a - c);
  let l = [];
  for (let o = 0; o < seqSettings.arpOct; o++) l = l.concat(b.map((n) => n + 12 * o));
  if (seqSettings.arpPat === "down") l.reverse();
  if (seqSettings.arpPat === "ud" && l.length > 2) l = l.concat(l.slice(1, -1).reverse());
  return l;
}
