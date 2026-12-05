// =============== TASTI: routing ===============
const held = [];
let arpNotes = [];
function keyOn(n) {
  initAudio();
  if (held.includes(n)) return;
  held.push(n);
  markKey(n, true);
  if (mode === "keys") {
    engOn(n, now(), { legato: held.length > 1 });
  } else if (mode === "arp") {
    if (holdOn && held.length === 1) arpNotes = [];
    if (!arpNotes.includes(n)) arpNotes.push(n);
    if (!playing) startClock();
  } else {
    if (rec) {
      steps[sel].n = n;
      steps[sel].on = 1;
      engOn(n, now());
      engOff(n, now() + 0.22);
      sel = (sel + 1) % R.len;
      renderPads();
    } else if (playing) {
      trans = n - steps[0].n;
      trR();
    } else engOn(n, now(), { legato: held.length > 1 });
  }
}
function keyOff(n) {
  const i = held.indexOf(n);
  if (i < 0) return;
  held.splice(i, 1);
  markKey(n, false);
  if (!ac) return;
  if (mode === "arp") {
    if (!holdOn) {
      arpNotes = arpNotes.filter((x) => x !== n);
      if (!arpNotes.length) stopClock();
    }
    return;
  }
  if (mode === "seq" && (rec || playing)) return;
  if (holdOn) return;
  if (P.mono) {
    if (held.length) engOn(held[held.length - 1], now(), { legato: true });
    else engOff(null, now());
  } else engOff(n, now());
}
function releaseUnheld() {
  if (!ac) return;
  if (mode === "arp") {
    arpNotes = held.slice();
    if (!arpNotes.length) stopClock();
    return;
  }
  if (P.mono) {
    if (!held.length) engOff(null, now());
  } else voices.filter((v) => !held.includes(v.note)).forEach((v) => v.release(now()));
}
function panic() {
  stopClock();
  voices.slice().forEach((v) => v.stop());
  held.length = 0;
  arpNotes = [];
  document.querySelectorAll(".down").forEach((k) => k.classList.remove("down"));
}
