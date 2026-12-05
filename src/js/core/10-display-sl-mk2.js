// =============== DISPLAY Novation SL MkII (protocollo Automap, template Ableton) ===============
// ------------------------------------------------------------------------------------------------
// Display della Novation SL MkII, pilotato con messaggi SysEx (protocollo Automap, template
// Ableton).
//
// Definisce: SL_HDR, slOn, slAcc, slLast, slOvr, slT, midiSrcSL, midiSrcPads, isSL, slAllOuts,
//   slOuts, slIsSrc, slActive, slSend, slAscii, slFld, SLMAP, slLines, slWrite, slRefresh, slFlash,
//   slHook, slEnable, slR, slEnc.
//
// Usa da altri file:
//   core/02-audio.js: initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: curProg, currentScreen.
//   core/08-midi.js: midiAcc, midiInit, midiIns, midiStatus, onMidi, toast.
//   core/11-display-sl-mk3.js: isSL3, sl3, sl3Outs, sl3Start, sl3Write.
//
// Cambia variabili o sostituisce funzioni di altri file: midiAcc, sl3.
// ------------------------------------------------------------------------------------------------
const SL_HDR = [0xf0, 0x00, 0x20, 0x29, 0x03, 0x03, 0x12, 0x00, 0x04, 0x00];
let slOn = false,
  slAcc = null,
  slLast = {},
  slOvr = {},
  slT = null,
  midiSrcSL = false,
  midiSrcPads = false;
try {
  slOn = localStorage.getItem("v3sl") === "1";
} catch (_) {}
const isSL = (p) => /SL\s*MK\s*II(?!I)|SLMKII(?!I)|ZERO\s*SL/i.test((p && p.name) || "");
const slAllOuts = () => (slAcc ? [...slAcc.outputs.values()].filter((o) => o.state !== "disconnected") : []);
const slOuts = () => {
  const a = slAllOuts(),
    m = a.filter(isSL);
  return m.length ? m : a;
};
const slIsSrc = (p) => slOn && !sl3 && (isSL(p) || !midiIns().some(isSL));
const slActive = () => slOn && slOuts().length > 0;
function slSend(b) {
  slOuts().forEach((o) => {
    try {
      o.send(b);
    } catch (e) {
      console.warn(e);
    }
  });
}
const slAscii = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/→/g, ">")
    .replace(/[^\x20-\x7E]/g, "");
const slFld = (a) =>
  a
    .map((s) =>
      slAscii(s || "")
        .toUpperCase()
        .slice(0, 8)
        .padEnd(9, " "),
    )
    .join("");
const SLMAP = {
  3: {
    enc: [
      ["bknobs:Taglio:0", "TAGLIO"],
      ["bknobs:Risonanza:0", "RISON."],
      ["bknobs:Inviluppo:0", "INVILUPP"],
      ["bknobs:Decad.:0", "DECAD."],
      ["bknobs:Glide:0", "GLIDE"],
      ["bknobs:Drive:0", "DRIVE"],
      ["bknobs:Volume:0", "VOLUME"],
      ["bknobs:Volume:0", "VOLUME"],
    ],
    pot: ["TAGLIO", "RISON.", "INVILUPP", "DECAD.", "GLIDE", "DRIVE", "VOLUME", ""],
    sld: ["", "", "", "", "", "", "", "MASTER"],
  },
  0: {
    enc: [
      ["filt:Tastiera:0", "TASTIERA"],
      ["perf:Glide:0", "GLIDE"],
      ["perf:Bend:0", "BEND"],
      ["echo:Tempo:0", "ECO TEMP"],
      ["echo:Ripetiz.:0", "ECO RIP"],
      ["oscs:Intonaz.:1", "OSC2 TUN"],
      ["oscs:Intonaz.:2", "OSC3 TUN"],
      ["mix:Volume:0", "VOLUME"],
    ],
    pot: ["TAGLIO", "ENFASI", "INV.FILT", "DRIVE", "ATTACCO", "DECAD.", "SOSTEGNO", "RILASCIO"],
    sld: ["OSC1", "OSC2", "OSC3", "RUMORE", "LFO VEL", "LFO>PIT", "LFO>FIL", "MASTER"],
  },
  1: {
    enc: [
      ["pknobs:Volume:0", "PAD VOL"],
      ["pknobs:Intonaz.:0", "PAD TUN"],
      ["pknobs:Attacco:0", "PAD ATT"],
      ["pknobs:Rilascio:0", "PAD REL"],
      ["pknobs:Pan:0", "PAD PAN"],
      ["fxR:Tono:0", "RIV TONO"],
      ["fxR:Pre-del.:0", "PRE-DEL"],
      ["pvolK:Volume:0", "VOLUME"],
    ],
    pot: ["FILTRO", "ENFASI", "DRIVE", "RIV MIX", "RIV DUR", "ECO MIX", "ECO TEMP", "ECO RIP"],
    sld: ["FILTRO", "ENFASI", "DRIVE", "RIV MIX", "RIV DUR", "RIV TONO", "ECO MIX", "MASTER"],
  },
  2: {
    enc: [
      ["poA:Freq:0", "OSC A"],
      ["poB:Fine:0", "B FINE"],
      ["pmix:Osc A:0", "MIX A"],
      ["pmix:Osc B:0", "MIX B"],
      ["pmix:Rumore:0", "RUMORE"],
      ["ppm:Osc B:0", "PM OSC B"],
      ["plfo:Quantità:0", "LFO QTA"],
      ["pvoice:Eco:0", "ECO"],
    ],
    pot: ["TAGLIO", "RISON.", "INV.FILT", "POLYMOD", "OSC B", "PW A", "LFO VEL", "GLIDE"],
    sld: ["V.ATT", "V.DEC", "V.SUS", "V.REL", "F.ATT", "F.DEC", "F.SUS", "MASTER"],
  },
};
function slLines() {
  const m = SLMAP[currentScreen],
    now = Date.now(),
    ov = (line, arr) =>
      arr.map((s, i) => {
        const o = slOvr[line + ":" + i];
        return o && o.until > now ? o.t : s;
      });
  return {
    1: slFld(
      ov(
        1,
        m.enc.map((e) => e[1]),
      ),
    ),
    2: slFld(ov(2, m.pot)),
    3: slFld(curProg().pads.map((p) => p.name || "-")),
    4: slFld(ov(4, m.sld)),
  };
}
function slWrite(force) {
  if (sl3) {
    sl3Write();
    return;
  }
  if (!slActive()) return;
  const L = slLines();
  for (const line of [1, 2, 3, 4]) {
    const t = L[line];
    if (!force && slLast[line] === t) continue;
    slLast[line] = t;
    slSend([...SL_HDR, 0x02, 0x01, 0x00, line, 0x04, ...[...t].map((c) => c.charCodeAt(0)), 0x00, 0xf7]);
  }
}
function slRefresh(force) {
  clearTimeout(slT);
  slT = setTimeout(() => slWrite(force), force ? 0 : 60);
}
function slFlash(line, i, id) {
  const k = knobRegistry[id];
  if (!k) return;
  slOvr[line + ":" + i] = { t: k.o.fmt(k.o.get()), until: Date.now() + 1200 };
  slRefresh();
  clearTimeout(slFlash["t" + line + i]);
  slFlash["t" + line + i] = setTimeout(() => slRefresh(), 1250);
}
function slHook(acc) {
  acc.inputs.forEach((inp) => {
    inp.onmidimessage = onMidi;
  });
}
async function slEnable(on, quiet) {
  if (on) {
    if (!navigator.requestMIDIAccess) {
      toast("Questo browser non supporta il MIDI", 3500);
      return;
    }
    try {
      const acc = await navigator.requestMIDIAccess({ sysex: true });
      if (midiAcc && midiAcc !== acc)
        midiAcc.inputs.forEach((i) => {
          i.onmidimessage = null;
        });
      midiAcc = acc;
      slAcc = acc;
      slHook(acc);
      acc.onstatechange = () => {
        slHook(acc);
        midiStatus();
        if (sl3 && slOn) {
          sl3Start();
          return;
        }
        if (slActive()) {
          slSend([...SL_HDR, 0x01, 0x01, 0xf7]);
          slLast = {};
          slRefresh(true);
        }
      };
    } catch (e) {
      if (!quiet)
        toast("Il browser non ha dato il permesso SysEx: senza, i display non si possono scrivere", 4500);
      slOn = false;
      slR();
      return;
    }
    slOn = true;
    const outs = slAllOuts();
    sl3 = outs.some(isSL3);
    if (sl3) {
      sl3Start();
      if (!quiet)
        toast(
          sl3Outs().some((o) => /incontrol/i.test(o.name))
            ? "SL MkIII: premi il tasto InControl sulla tastiera"
            : "Non vedo la porta InControl: collega la SL MkIII col cavo USB",
          6000,
        );
    } else if (!outs.length) {
      if (!quiet) toast("Il browser non vede uscite MIDI: la SL è collegata e accesa?", 5000);
    } else {
      slSend([...SL_HDR, 0x01, 0x01, 0xf7]);
      slLast = {};
      slRefresh(true);
      if (!quiet)
        toast(
          outs.some(isSL)
            ? "Display SL MkII attivi"
            : "Non riconosco la SL dal nome, provo su: " + outs.map((o) => o.name).join(", "),
          6000,
        );
    }
  } else {
    if (slActive()) slSend([...SL_HDR, 0x01, 0x00, 0xf7]);
    slOn = false;
    slLast = {};
  }
  try {
    localStorage.setItem("v3sl", slOn ? "1" : "0");
  } catch (_) {}
  slR();
  midiStatus();
}
function slR() {
  document.querySelectorAll(".slb").forEach((b) => b.classList.toggle("on", slOn));
}
document.querySelectorAll(".slb").forEach(
  (b) =>
    (b.onclick = async () => {
      initAudio();
      if (!midiAcc) await midiInit(false);
      slEnable(!slOn);
    }),
);
function slEnc(i, v) {
  const e = SLMAP[currentScreen].enc[i];
  if (!e) return;
  const k = knobRegistry[e[0]];
  if (!k) return;
  const d = (v & 0x40 ? -1 : 1) * (v & 0x3f);
  const n = Math.min(1, Math.max(0, k.toN(k.o.get()) + d / 64));
  k.o.set(k.fromN(n));
  k.render();
  k.o.after && k.o.after();
  slFlash(1, i, e[0]);
}
addEventListener("pagehide", () => {
  if (slActive() && !sl3) slSend([...SL_HDR, 0x01, 0x00, 0xf7]);
});
