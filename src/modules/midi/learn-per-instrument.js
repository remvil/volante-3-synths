// ------------------------------------------------------------------------------------------------
// MIDI Learn on every instrument, with a separate map per instrument, and RESET MIDI.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { readJSON } from "../core/storage.js";
import { padRelease, triggerPad } from "../instruments/drumpad/audio.js";
import { renderPad } from "../instruments/drumpad/edit.js";
import { drumPrograms, saveDrumPrograms, setSelectedPad } from "../instruments/drumpad/programs.js";
import { runProgramAction } from "../instruments/poly8/midi.js";
import { midiCC } from "./cc.js";
import { midiNoteOn, padForMidiNote, addMidiLayer } from "./dispatch.js";
import { vKb3Port } from "./free-mapping.js";
import { vKbd } from "./keyboards.js";
import { applyCcToKnob, flashMidiActivity, renderCcBadges } from "./learn-arm.js";
import {
  learnArmedId,
  learnMode,
  midiMap,
  midiResetDone,
  padLearn,
  saveMidiMap,
  screenOfControl,
} from "./map.js";
import { isSlMk3Port } from "./sl-mk3.js";
import { $, knobRegistry } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import { currentScreen, setCurrentScreen } from "../ui/screens.js";

export let vMidiReset;

/**
 * At start: keeps a MIDI map per instrument, gives learned links priority over the default map, and
 * wires RESET MIDI.
 */
export function init() {
  const NOMI = { 0: "MINI", 1: "SAMP", 2: "POLI", 3: "BASS" };
  const prof = (src) => {
    const n = (src && src.name) || "";
    if (n && vKb3Port && n === vKb3Port()) return "ALTRA";
    if (/mpk|mk\s*mini/i.test(n)) return "MPK";
    if (/continental|\bvox\b|korg/i.test(n)) return "VOX";
    if (/sl\s*mk|novation|usb midi interface/i.test(n)) return "SL";
    return "";
  };
  const route = () => {
    try {
      return readJSON("v3route", {});
    } catch (_) {
      return {};
    }
  };
  const targetOf = (p) => {
    if (!p) return null;
    const r = route();
    for (const s of [0, 2, 3]) if (r[s] === p) return s;
    return null;
  };
  // collegamento imparato: prima lo strumento suonato da quella tastiera, poi quello visibile, poi gli altri
  const learned = (s, ch, cc) => {
    const k = ch + ":" + cc;
    if (midiMap["G|" + k]) return midiMap["G|" + k];
    if (midiMap[s + "|" + k]) return midiMap[s + "|" + k];
    for (const o of [currentScreen, 0, 1, 2, 3]) if (midiMap[o + "|" + k]) return midiMap[o + "|" + k];
    return null;
  };
  addMidiLayer(function (ev, next) {
    const d = ev.data;
    if (!d || !d.length || d[0] >= 0xf0) return next(ev);
    const ty = d[0] & 0xf0,
      ch = (d[0] & 15) + 1,
      a = d[1],
      b = d[2],
      src = ev.currentTarget || ev.target;
    // in LEARN il controllo arriva così com'è: la MPK non viene dirottata sulla fila live
    if (
      learnMode &&
      ty === 0xb0 &&
      prof(src) === "MPK" &&
      vKbd &&
      vKbd.autoKnob &&
      (learnArmedId || vKbd.wantK() != null)
    ) {
      const r = vKbd.autoKnob(ch, a);
      if (!learnArmedId) {
        flashMidiActivity();
        if (!r.bound)
          toast("Ora tocca il controllo del pannello da collegare e muovi di nuovo la manopola", 4000);
        return;
      }
    }
    if (learnMode && learnArmedId && ty === 0xb0) {
      flashMidiActivity();
      midiCC(ch, a, b);
      return;
    }
    if (padLearn && prof(src) === "MPK" && (ty === 0x90 || ty === 0x80)) {
      flashMidiActivity();
      if (ty === 0x90 && b > 0) midiNoteOn(ch, a, b);
      return;
    }
    // pad della MPK collegati col learn ai pad del drumpad: suonano da qualunque schermata
    if ((prof(src) === "MPK" || prof(src) === "ALTRA") && (ty === 0x90 || ty === 0x80)) {
      const pi = padForMidiNote(ch, a);
      if (pi >= 0 && drumPrograms.padMidi[pi]) {
        flashMidiActivity();
        if (ty === 0x90 && b > 0) {
          initAudio();
          setSelectedPad(pi);
          triggerPad(pi, 0.25 + (0.75 * b) / 127);
          if (currentScreen === 1) renderPad();
        } else padRelease(pi);
        return;
      }
    }
    // un collegamento imparato vince sempre sulla mappa di partenza
    if (
      ty === 0xb0 &&
      !learnMode &&
      !(ch === 16 && a >= 21 && a <= 28 && (/incontrol/i.test((src && src.name) || "") || isSlMk3Port(src)))
    ) {
      const pf = prof(src),
        t = targetOf(pf),
        s = t == null ? currentScreen : t,
        // i numeri riservati della 49SL (master 48, pad 51–58, cambio strumento 76–79) si
        // possono collegare solo dalla MPK: dalle altre tastiere fanno sempre il loro lavoro
        reservedForSl = a === 48 || (a >= 76 && a <= 79) || (ch === 1 && a >= 51 && a <= 58),
        id =
          (pf && midiMap["K" + pf + "|" + ch + ":" + a]) ||
          (reservedForSl && pf !== "MPK" ? null : learned(s, ch, a));
      if (id && (knobRegistry[id] || id.startsWith("act:"))) {
        flashMidiActivity();
        if (id.startsWith("act:")) {
          if (b > 0) {
            const s0 = currentScreen;
            setCurrentScreen(s);
            try {
              runProgramAction(id);
            } finally {
              setCurrentScreen(s0);
            }
          }
        } else applyCcToKnob(id, b);
        return;
      }
    }
    return next(ev);
  });
  // RESET MIDI dello strumento s: i suoi collegamenti
  function resetScr(s) {
    Object.keys(midiMap).forEach((k) => {
      const id = midiMap[k];
      if (k.startsWith(s + "|") || (!k.includes("|") && screenOfControl(id) === s)) delete midiMap[k];
    });
    saveMidiMap();
    if (s === 1) {
      drumPrograms.padMidi = Array(8).fill(null);
      saveDrumPrograms();
      renderPad();
    }
    midiResetDone({ screen: s });
    renderCcBadges();
    toast("Collegamenti MIDI azzerati: " + NOMI[s]);
  }
  // RESET TOTALE: tutti gli strumenti, la pagina LIVE, la MPK, PITCH e MOD. Il fader 8 della 49SL
  // resta il master: non è un collegamento, è fisso nel codice (midi/cc.js).
  function resetAll() {
    Object.keys(midiMap).forEach((k) => delete midiMap[k]);
    saveMidiMap();
    drumPrograms.padMidi = Array(8).fill(null);
    saveDrumPrograms();
    renderPad();
    midiResetDone({ all: true });
    renderCcBadges();
    toast("Tutti i collegamenti MIDI azzerati. Il fader 8 resta il master", 3500);
  }
  // RESET MIDI chiede cosa azzerare: solo lo strumento in cui sei, oppure tutto
  function askReset(s) {
    const o = document.createElement("div");
    o.className = "rstask";
    o.setAttribute("role", "dialog");
    o.setAttribute("aria-label", "RESET MIDI");
    o.innerHTML =
      '<div class="rstbox"><b>RESET MIDI</b>' +
      "<p><span></span><span>Azzera i collegamenti MIDI di questo strumento.</span></p>" +
      "<p><span>TUTTO</span><span>Azzera tutti gli strumenti, la pagina LIVE, le manopole della MPK, PITCH e MOD. Il fader 8 resta il master.</span></p>" +
      '<div class="rstbtn"><button class="btn" data-r="no">ANNULLA</button><button class="btn" data-r="one"></button><button class="btn" data-r="all">TUTTO</button></div></div>';
    o.querySelector("p span").textContent = "SOLO " + NOMI[s];
    o.querySelector("[data-r=one]").textContent = "SOLO " + NOMI[s];
    const done = (what) => {
      o.remove();
      removeEventListener("keydown", kd, true);
      if (what === "one") resetScr(s);
      else if (what === "all") resetAll();
    };
    const kd = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        done("no");
      }
    };
    o.addEventListener("click", (e) => {
      const b = e.target.closest("[data-r]");
      if (b) done(b.dataset.r);
      else if (e.target === o) done("no");
    });
    addEventListener("keydown", kd, true);
    document.body.appendChild(o);
    o.querySelector("[data-r=no]").focus();
  }
  vMidiReset = resetScr;
  const mr = $("#midiReset"),
    yr = $("#yMidiReset");
  if (mr) mr.onclick = () => askReset(0);
  if (yr) yr.onclick = () => askReset(2);
  // Pad e Basso: RESET MIDI accanto al tasto MIDI, visibile durante il LEARN
  [
    ["#midiP", 1],
    ["#midiB", 3],
  ].forEach(([sel, s]) => {
    const m = $(sel);
    if (!m) return;
    const r = document.createElement("button");
    r.className = "btn mreset";
    r.textContent = "RESET MIDI";
    r.onclick = () => askReset(s);
    m.insertAdjacentElement("afterend", r);
  });
  // quando entri in LEARN dice in quale strumento stai collegando
  document.querySelectorAll(".midib").forEach((b) =>
    b.addEventListener("click", () =>
      setTimeout(() => {
        if (learnMode)
          toast(
            "LEARN " + NOMI[currentScreen] + ": tocca una manopola, poi muovi un controllo della tastiera",
            4000,
          );
      }, 0),
    ),
  );
}
