// =============== DISPLAY Novation SL MkII (protocollo Automap, template Ableton) ===============
// ------------------------------------------------------------------------------------------------
// Display della Novation SL MkII, pilotato con messaggi SysEx (protocollo Automap, template
// Ableton).
//
// Definisce: SL_MK2_SYSEX_HEADER, slDisplayOn, slMidiAccess, slLastLines, slTempValues,
//   slRefreshTimer, midiSrcSL, midiSrcPads, isSlMk2Port, slAllOutputs, slOutputs, isSlSource,
//   isSlDisplayActive, sendToSlMk2, toSlAscii, slField, SL_MK2_LAYOUT, buildSlLines,
//   writeSlDisplay, refreshSlDisplay, flashSlValue, hookSlInputs, setSlDisplay, renderSlButtons,
//   onSlEncoder.
//
// Usa da altri file:
//   core/02-audio.js: initAudio.
//   core/05-interfaccia.js: knobRegistry.
//   core/06-drumpad.js: curProg, currentScreen.
//   core/08-midi.js: dispatchMidi, midiAccess, midiInit, midiInputs, midiStatus, toast.
//   core/11-display-sl-mk3.js: isSlMk3Port, slMk3Active, slMk3Outputs, startSlMk3,
//   writeSlMk3Display.
//
// Cambia variabili o sostituisce funzioni di altri file: midiAccess, slMk3Active.
// ------------------------------------------------------------------------------------------------
const SL_MK2_SYSEX_HEADER = [0xf0, 0x00, 0x20, 0x29, 0x03, 0x03, 0x12, 0x00, 0x04, 0x00];
let slDisplayOn = false,
  slMidiAccess = null,
  slLastLines = {},
  slTempValues = {},
  slRefreshTimer = null,
  midiSrcSL = false,
  midiSrcPads = false;
try {
  slDisplayOn = localStorage.getItem("v3sl") === "1";
} catch (_) {}
const isSlMk2Port = (p) => /SL\s*MK\s*II(?!I)|SLMKII(?!I)|ZERO\s*SL/i.test((p && p.name) || "");
const slAllOutputs = () =>
  slMidiAccess ? [...slMidiAccess.outputs.values()].filter((o) => o.state !== "disconnected") : [];
const slOutputs = () => {
  const a = slAllOutputs(),
    m = a.filter(isSlMk2Port);
  return m.length ? m : a;
};
const isSlSource = (p) => slDisplayOn && !slMk3Active && (isSlMk2Port(p) || !midiInputs().some(isSlMk2Port));
const isSlDisplayActive = () => slDisplayOn && slOutputs().length > 0;
function sendToSlMk2(b) {
  slOutputs().forEach((o) => {
    try {
      o.send(b);
    } catch (e) {
      console.warn(e);
    }
  });
}
const toSlAscii = (t) =>
  String(t)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/→/g, ">")
    .replace(/[^\x20-\x7E]/g, "");
const slField = (a) =>
  a
    .map((s) =>
      toSlAscii(s || "")
        .toUpperCase()
        .slice(0, 8)
        .padEnd(9, " "),
    )
    .join("");
const SL_MK2_LAYOUT = {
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
function buildSlLines() {
  const m = SL_MK2_LAYOUT[currentScreen],
    now = Date.now(),
    ov = (line, arr) =>
      arr.map((s, i) => {
        const o = slTempValues[line + ":" + i];
        return o && o.until > now ? o.t : s;
      });
  return {
    1: slField(
      ov(
        1,
        m.enc.map((e) => e[1]),
      ),
    ),
    2: slField(ov(2, m.pot)),
    3: slField(curProg().pads.map((p) => p.name || "-")),
    4: slField(ov(4, m.sld)),
  };
}
function writeSlDisplay(force) {
  if (slMk3Active) {
    writeSlMk3Display();
    return;
  }
  if (!isSlDisplayActive()) return;
  const L = buildSlLines();
  for (const line of [1, 2, 3, 4]) {
    const t = L[line];
    if (!force && slLastLines[line] === t) continue;
    slLastLines[line] = t;
    sendToSlMk2([
      ...SL_MK2_SYSEX_HEADER,
      0x02,
      0x01,
      0x00,
      line,
      0x04,
      ...[...t].map((c) => c.charCodeAt(0)),
      0x00,
      0xf7,
    ]);
  }
}
function refreshSlDisplay(force) {
  clearTimeout(slRefreshTimer);
  slRefreshTimer = setTimeout(() => writeSlDisplay(force), force ? 0 : 60);
}
function flashSlValue(line, i, id) {
  const k = knobRegistry[id];
  if (!k) return;
  slTempValues[line + ":" + i] = { t: k.o.fmt(k.o.get()), until: Date.now() + 1200 };
  refreshSlDisplay();
  clearTimeout(flashSlValue["t" + line + i]);
  flashSlValue["t" + line + i] = setTimeout(() => refreshSlDisplay(), 1250);
}
function hookSlInputs(acc) {
  acc.inputs.forEach((inp) => {
    inp.onmidimessage = dispatchMidi;
  });
}
async function setSlDisplay(on, quiet) {
  if (on) {
    if (!navigator.requestMIDIAccess) {
      toast("Questo browser non supporta il MIDI", 3500);
      return;
    }
    try {
      const acc = await navigator.requestMIDIAccess({ sysex: true });
      if (midiAccess && midiAccess !== acc)
        midiAccess.inputs.forEach((i) => {
          i.onmidimessage = null;
        });
      midiAccess = acc;
      slMidiAccess = acc;
      hookSlInputs(acc);
      acc.onstatechange = () => {
        hookSlInputs(acc);
        midiStatus();
        if (slMk3Active && slDisplayOn) {
          startSlMk3();
          return;
        }
        if (isSlDisplayActive()) {
          sendToSlMk2([...SL_MK2_SYSEX_HEADER, 0x01, 0x01, 0xf7]);
          slLastLines = {};
          refreshSlDisplay(true);
        }
      };
    } catch (e) {
      if (!quiet)
        toast("Il browser non ha dato il permesso SysEx: senza, i display non si possono scrivere", 4500);
      slDisplayOn = false;
      renderSlButtons();
      return;
    }
    slDisplayOn = true;
    const outs = slAllOutputs();
    slMk3Active = outs.some(isSlMk3Port);
    if (slMk3Active) {
      startSlMk3();
      if (!quiet)
        toast(
          slMk3Outputs().some((o) => /incontrol/i.test(o.name))
            ? "SL MkIII: premi il tasto InControl sulla tastiera"
            : "Non vedo la porta InControl: collega la SL MkIII col cavo USB",
          6000,
        );
    } else if (!outs.length) {
      if (!quiet) toast("Il browser non vede uscite MIDI: la SL è collegata e accesa?", 5000);
    } else {
      sendToSlMk2([...SL_MK2_SYSEX_HEADER, 0x01, 0x01, 0xf7]);
      slLastLines = {};
      refreshSlDisplay(true);
      if (!quiet)
        toast(
          outs.some(isSlMk2Port)
            ? "Display SL MkII attivi"
            : "Non riconosco la SL dal nome, provo su: " + outs.map((o) => o.name).join(", "),
          6000,
        );
    }
  } else {
    if (isSlDisplayActive()) sendToSlMk2([...SL_MK2_SYSEX_HEADER, 0x01, 0x00, 0xf7]);
    slDisplayOn = false;
    slLastLines = {};
  }
  try {
    localStorage.setItem("v3sl", slDisplayOn ? "1" : "0");
  } catch (_) {}
  renderSlButtons();
  midiStatus();
}
function renderSlButtons() {
  document.querySelectorAll(".slb").forEach((b) => b.classList.toggle("on", slDisplayOn));
}
document.querySelectorAll(".slb").forEach(
  (b) =>
    (b.onclick = async () => {
      initAudio();
      if (!midiAccess) await midiInit(false);
      setSlDisplay(!slDisplayOn);
    }),
);
function onSlEncoder(i, v) {
  const e = SL_MK2_LAYOUT[currentScreen].enc[i];
  if (!e) return;
  const k = knobRegistry[e[0]];
  if (!k) return;
  const d = (v & 0x40 ? -1 : 1) * (v & 0x3f);
  const n = Math.min(1, Math.max(0, k.toN(k.o.get()) + d / 64));
  k.o.set(k.fromN(n));
  k.render();
  k.o.after && k.o.after();
  flashSlValue(1, i, e[0]);
}
addEventListener("pagehide", () => {
  if (isSlDisplayActive() && !slMk3Active) sendToSlMk2([...SL_MK2_SYSEX_HEADER, 0x01, 0x00, 0xf7]);
});
