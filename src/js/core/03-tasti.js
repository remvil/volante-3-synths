// =============== TASTI: routing ===============
const heldNotes = [];
let arpNotes = [];
function keyOn(n) {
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
      sel = (sel + 1) % seqSettings.len;
      renderPads();
    } else if (playing) {
      transpose = n - steps[0].n;
      renderTranspose();
    } else startVoice(n, now(), { legato: heldNotes.length > 1 });
  }
}
function keyOff(n) {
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
function releaseUnheld() {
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
function panic() {
  stopClock();
  voices.slice().forEach((v) => v.stop());
  heldNotes.length = 0;
  arpNotes = [];
  document.querySelectorAll(".down").forEach((k) => k.classList.remove("down"));
}
