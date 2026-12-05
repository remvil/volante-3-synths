// =============== CLOCK ===============
let playing = false,
  nextT = 0,
  stepN = 0,
  timer,
  arpPos = 0,
  slidePrev = null,
  uiQ = [];
function stepDur() {
  return (60 / R.bpm) * RATES[R.rate][1];
}
function startClock() {
  initAudio();
  if (playing) return;
  playing = true;
  stepN = 0;
  arpPos = 0;
  slidePrev = null;
  nextT = now() + 0.06;
  tick();
  playR();
}
function stopClock() {
  if (!playing) return;
  playing = false;
  clearTimeout(timer);
  if (ac) {
    engOff(null, now());
  }
  slidePrev = null;
  uiQ = [];
  setCur(-1);
  playR();
}
function tick() {
  if (!playing) return;
  while (nextT < now() + 0.12) {
    const d = stepDur(),
      dur = d * (stepN % 2 === 0 ? 1 + R.swing : 1 - R.swing);
    schedule(stepN, nextT, dur);
    nextT += dur;
    stepN++;
  }
  timer = setTimeout(tick, 25);
}
function schedule(k, t, dur) {
  if (mode === "seq") {
    const i = k % R.len,
      s = steps[i];
    uiQ.push({ i, t });
    if (s.on) {
      const n = clamp(s.n + trans, 12, 108),
        leg = slidePrev != null;
      if (leg && !P.mono) engOff(slidePrev, t);
      engOn(n, t, { acc: s.acc, legato: leg && P.mono, glide: Math.min(0.09, dur * 0.5) });
      if (s.sl) slidePrev = n;
      else {
        engOff(n, t + dur * R.gate);
        slidePrev = null;
      }
    } else if (slidePrev != null) {
      engOff(slidePrev, t);
      slidePrev = null;
    }
  } else if (mode === "arp") {
    uiQ.push({ i: -2, t });
    const list = arpList();
    if (!list.length) return;
    const n = R.arpPat === "rnd" ? list[Math.floor(Math.random() * list.length)] : list[arpPos % list.length];
    arpPos++;
    engOn(n, t, { acc: arpPos % 4 === 1 });
    engOff(n, t + dur * R.gate);
  }
}
function arpList() {
  if (!arpNotes.length) return [];
  const b = R.arpPat === "ord" ? arpNotes.slice() : arpNotes.slice().sort((a, c) => a - c);
  let l = [];
  for (let o = 0; o < R.arpOct; o++) l = l.concat(b.map((n) => n + 12 * o));
  if (R.arpPat === "down") l.reverse();
  if (R.arpPat === "ud" && l.length > 2) l = l.concat(l.slice(1, -1).reverse());
  return l;
}
