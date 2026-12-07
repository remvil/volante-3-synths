// ------------------------------------------------------------------------------------------------
// Several MIDI keyboards: each one plays the instrument you assign it to (SUONA DA); guided map of
// the MPK Mini.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { bassKey, bassNotesDown } from "../instruments/bass/engine.js";
import { curProg, currentScreen, setCurrentScreen } from "../instruments/drumpad/programs.js";
import { polyHoldOn, polyKey, setPolyHold, yDown } from "../instruments/poly8/keyboard.js";
import { heldNotes, keyOff } from "../instruments/synth/notes.js";
import { midiCCTranslated, onMidi, replaceOnMidi } from "./dispatch.js";
import { vKb3Name, vKb3Port, vKmClick, vKmLab } from "./free-mapping.js";
import { midiInit, midiInputs } from "./input.js";
import { flashMidiActivity } from "./learn-arm.js";
import { learnMode, midiAccess, padLearn } from "./map.js";
import { vMidiLog } from "./midi-log.js";
import { $ } from "../ui/dom.js";
import { vFila, vFilaLabels } from "../ui/program-menu.js";
import { replaceSetScreen, setScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";

export let vKbd;

export function init() {
  const PROFS = ["SL", "MPK", "VOX", "ALTRA"];
  // riconosce la tastiera dal nome della porta USB
  const prof = (src) => {
    const n = (src && src.name) || "";
    if (n && vKb3Port && n === vKb3Port()) return "ALTRA";
    if (/mpk|mk\s*mini/i.test(n)) return "MPK";
    if (/continental|\bvox\b|korg/i.test(n)) return "VOX";
    if (/sl\s*mk|novation|usb midi interface/i.test(n)) return "SL";
    return "ALTRA";
  };
  const INSTR = [0, 2, 3]; // mono, Poli 8, basso
  let RT = { 0: "TUTTE", 2: "TUTTE", 3: "TUTTE" },
    MPK = null;
  try {
    Object.assign(RT, readJSON("v3route", {}));
    MPK = readJSON("v3mpk", null);
  } catch (_) {}
  const saveRT = () => {
    try {
      writeJSON("v3route", RT);
    } catch (_) {}
  };
  // la scelta della tastiera è una sola, vale per tutte le schermate; suona lo strumento che stai guardando
  if (!RT.G) {
    RT.G = INSTR.map((s) => RT[s]).find((x) => x && x !== "TUTTE") || "TUTTE";
  }
  const GSEL = () => RT.G || "TUTTE";
  const target = (p) => null;
  const connected = () => new Set(midiInputs().map(prof));

  // ---------- smistamento dei messaggi ----------
  let wiz = null,
    mpkHint = false,
    ov = null,
    wantK = null;
  const prev = onMidi;
  replaceOnMidi(function (ev) {
    const d = ev.data;
    if (!d || !d.length) return;
    const src = ev.currentTarget || ev.target,
      p = prof(src);
    if (d[0] >= 0xf0) return prev(ev);
    const ty = d[0] & 0xf0,
      ch = (d[0] & 15) + 1,
      a = d[1],
      b = d[2];
    if (wiz && p === "MPK") {
      wizMsg(ty, ch, a, b);
      flashMidiActivity();
      return;
    }
    if (p === "MPK" && !MPK && !mpkHint) {
      mpkHint = true;
      toast("MPK trovata: premi ? per mappare manopole e pad", 4500);
    }
    const t = target(p);
    // MPK mappata: manopole = fila live (1–8) dello strumento, pad = 8 pad del drumpad
    if (p === "MPK" && MPK) {
      if (ty === 0xb0) {
        const k = MPK.knobs.findIndex((x) => x && x.ch === ch && x.cc === a);
        if (k >= 0) {
          flashMidiActivity();
          // Con la fila a forma di MPK (Synth e Poli 8) il posto mostra il parametro collegato
          // con il LEARN, già gestito prima di arrivare qui: un posto libero non muove niente.
          // Prima veniva mandato al posto k della fila della 49SL e muoveva un parametro nascosto.
          const s = t == null ? currentScreen : t;
          if ((s === 0 || s === 2) && vFila && vFila.form && vFila.form(s) === "MPK") return;
          withScreen(t, () => midiCCTranslated(1, 21 + k, b));
          return;
        }
        const q = MPK.pads.findIndex((x) => x && x.t === "c" && x.ch === ch && x.cc === a);
        if (q >= 0) {
          flashMidiActivity();
          midiCCTranslated(1, 51 + q, b > 0 ? 127 : 0);
          return;
        }
      }
      if (ty === 0x90 || ty === 0x80) {
        const q = MPK.pads.findIndex((x) => x && x.t === "n" && x.ch === ch && x.note === a);
        if (q >= 0) {
          flashMidiActivity();
          midiCCTranslated(1, 51 + q, ty === 0x90 && b > 0 ? 127 : 0);
          return;
        }
      }
    }
    // i pulsanti per cambiare strumento e il master non si spostano mai
    if (p !== "MPK" && ty === 0xb0 && (a === 48 || (a >= 76 && a <= 79) || (ch === 1 && a >= 51 && a <= 58)))
      return prev(ev);
    if (t == null) return prev(ev);
    withScreen(t, () => prev(ev));
  });
  // fa elaborare il messaggio come se fosse visibile lo strumento assegnato
  function withScreen(t, fn) {
    if (t == null || t === currentScreen) return fn();
    const s0 = currentScreen;
    setCurrentScreen(t);
    try {
      fn();
    } finally {
      if (currentScreen === t) setCurrentScreen(s0);
    }
  }

  // ---------- fila SUONA DA su ogni strumento ----------
  const rows = [];
  function makeRow(s, host, before) {
    const r = document.createElement("div");
    r.className = "kbdrow";
    r.dataset.s = s;
    r.setAttribute("role", "group");
    r.setAttribute("aria-label", "Suona da");
    r.innerHTML =
      '<span class="lab">SUONA DA</span><div class="seg">' +
      ["TUTTE", ...PROFS]
        .map(
          (p) =>
            '<button data-p="' +
            p +
            '">' +
            (p === "ALTRA" ? (vKb3Name && vKb3Name()) || "ALTRA" : p === "SL" ? "49SL" : p) +
            "</button>",
        )
        .join("") +
      '</div><button class="btn sm kbhelp" aria-label="Mappa delle tastiere">?</button>';
    r.querySelector(".seg").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const p = b.dataset.p;
      RT.G = p;
      INSTR.forEach((o) => {
        RT[o] = "TUTTE";
      });
      saveRT();
      rowsR();
      vMidiLog && vMidiLog.note("Tastiera scelta: " + p);
      if (p !== "TUTTE") {
        if (!midiAccess) midiInit(true).then(rowsR);
        toast(
          "Ascolto solo " +
            p +
            (connected().has(p) ? "" : " (non collegata ora)") +
            ": suona lo strumento che guardi",
          2800,
        );
      } else toast("Ascolto tutte le tastiere", 2200);
    };
    r.querySelector(".kbhelp").onclick = () => mapOpen();
    if (before) host.insertBefore(r, before);
    else host.appendChild(r);
    rows.push(r);
  }
  function rowsR() {
    const c = connected();
    rows.forEach((r) => {
      const s = +r.dataset.s;
      r.querySelectorAll(".seg button").forEach((b) => {
        const p = b.dataset.p;
        b.classList.toggle("on", GSEL() === p);
        b.classList.toggle("conn", p !== "TUTTE" && c.has(p));
        b.title =
          p === "TUTTE"
            ? "Nessuna tastiera dedicata: suona lo strumento visibile"
            : c.has(p)
              ? "Collegata"
              : "Non collegata";
      });
    });
    if (ov && ov.classList.contains("show")) mapR();
  }
  makeRow(0, $("#dock .tr"));
  makeRow(2, $("#ytabs").parentNode);
  makeRow(3, $("#bStop").parentNode, $("#bStop"));
  rowsR();
  setInterval(() => {
    if (midiAccess) rowsR();
  }, 2000);

  // ---------- schermata ? : mappa delle tastiere, e mappatura cliccando sul disegno ----------
  ov = document.createElement("div");
  ov.className = "kbmap";
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-label", "Mappa delle tastiere");
  const kn = (cls, i) =>
    '<button class="km-k ' + cls + '" data-i="' + i + '"><i>' + (i + 1) + "</i><span></span></button>";
  const pd = (cls, i) =>
    '<button class="km-p ' + cls + '" data-i="' + i + '"><em>PAD ' + (i + 1) + "</em><span></span></button>";
  const fd = (i) =>
    '<div class="km-f"><b><i></i></b><em>F' +
    (i + 1) +
    "</em><span>" +
    (i === 7 ? "MASTER" : "—") +
    "</span></div>";
  const R8 = (a) => Array.from({ length: 8 }, (_, i) => a(i)).join("");
  ov.innerHTML =
    '<div class="km km-hide-layouts"><div class="kmh"><b>? · MAPPA DELLE TASTIERE</b><span id="kmMsg">per assegnare un controllo usa LEARN dalla schermata principale</span><button class="btn" id="kmClose">CHIUDI</button></div>' +
    '<section class="kms" id="kmMPK"><div class="kmt"><b>MPK MINI</b><span class="kmc"></span><span class="kma"></span></div><div class="kmb"><div class="km-j">JOYSTICK<br>pitch / mod</div><div class="kmpads">' +
    R8((i) => pd("mpk", i)) +
    '</div><div class="kmknobs">' +
    R8((i) => kn("mpk", i)) +
    '</div></div><div class="kmkeys"></div></section>' +
    '<section class="kms" id="kmSL"><div class="kmt"><b>SL 49</b><span class="kmc"></span><span class="kma"></span></div><div class="kmb"><div class="kmcol"><div class="kmknobs sl">' +
    R8((i) => kn("sl", i)) +
    '</div><div class="kmpads sl">' +
    R8((i) => pd("sl", i)) +
    '</div></div><div class="kmcol"><div class="kmfad">' +
    R8(fd) +
    '</div><div class="kmbtn"><span>1 · SYNTH</span><span>2 · PAD</span><span>3 · POLI 8</span><span>4 · BASSO</span></div><em class="kmnote">▲ ▼ accanto al display: programma precedente / successivo</em></div></div><div class="kmkeys"></div></section>' +
    '<div class="kml"><span><b class="o">●</b> manopole = fila live dello strumento assegnato</span><span><b class="c">■</b> pad = drumpad, da qualunque schermata</span><span>— = libero, assegnabile con LEARN</span></div></div>';
  document.body.appendChild(ov);
  ov.querySelectorAll(".kmkeys").forEach((k, j) => {
    k.innerHTML = "<i></i>".repeat(j ? 29 : 15);
  });
  const NAMES = { 0: "SYNTH MONO", 2: "POLI 8", 3: "BASSO" };
  // le etichette della fila live dello strumento s
  function liveLabels(s) {
    if (vFilaLabels) {
      const v = vFilaLabels(s);
      if (v) return v;
    }
    const sel =
      s === 0 ? "#mlive .knob .kl" : s === 2 ? "#ylive .knob .kl" : s === 3 ? "#bknobs .knob .kl" : null;
    const a = sel ? [...document.querySelectorAll(sel)].map((e) => e.textContent) : [];
    if (s === 0 || s === 2) return R8x((i) => a[i] || "—");
    return R8x((i) => a[i] || "—");
  }
  const R8x = (f) => Array.from({ length: 8 }, (_, i) => f(i));
  function forProf(p) {
    const t = target(p);
    const s = t != null ? t : currentScreen === 1 ? null : currentScreen;
    return { t, s };
  }
  function mapR() {
    const c = connected(),
      pads = curProg().pads;
    [
      ["MPK", "#kmMPK", ".mpk"],
      ["SL", "#kmSL", ".sl"],
    ].forEach(([p, sec, cls]) => {
      const S = $(sec),
        { t, s } = forProf(p);
      S.querySelector(".kmc").textContent = c.has(p) ? "● collegata" : "○ non collegata";
      S.querySelector(".kmc").classList.toggle("on", c.has(p));
      S.querySelector(".kma").innerHTML =
        "SUONA → <b>" +
        (t != null ? NAMES[t] : s != null ? NAMES[s] + " (visibile)" : "strumento visibile") +
        "</b>";
      const L = s != null ? liveLabels(s) : R8x(() => "—");
      S.querySelectorAll(".km-k").forEach((b, i) => {
        const unm = p === "MPK" && !(MPK && MPK.knobs[i]),
          own = vKmLab && vKmLab(p, "k", i);
        b.querySelector("span").textContent = own || (unm ? "non mappata" : L[i]);
        b.classList.toggle("unm", unm && !own);
        b.classList.toggle("own", !!own);
      });
      S.querySelectorAll(".km-p").forEach((b, i) => {
        const unm = p === "MPK" && !(MPK && MPK.pads[i]),
          own = vKmLab && vKmLab(p, "p", i);
        b.querySelector("span").textContent = own || (unm ? "non mappato" : pads[i].name || "VUOTO");
        b.classList.toggle("unm", unm && !own);
        b.classList.toggle("own", !!own);
      });
    });
    ov.querySelectorAll(".km-k.mpk,.km-p.mpk").forEach((b) => {
      const k = b.classList.contains("km-k"),
        i = +b.dataset.i;
      b.classList.toggle("learn", !!wiz && (k ? wiz.step === i && wiz.step < 8 : wiz.step === 8 + i));
    });
    $("#kmMsg").textContent = wiz
      ? wiz.step < 8
        ? "Gira la manopola " + (wiz.step + 1) + " della MPK"
        : "Batti il pad " + (wiz.step - 7) + " della MPK"
      : "per assegnare un controllo usa LEARN dalla schermata principale";
    $("#kmMsg").classList.toggle("learn", !!wiz);
  }
  let mapT = null;
  async function mapOpen() {
    initAudio();
    if (!midiAccess) await midiInit(true);
    ov.classList.add("show");
    mapR();
    clearInterval(mapT);
    mapT = setInterval(() => {
      if (ov.classList.contains("show")) mapR();
    }, 700);
  }
  function mapClose() {
    wiz = null;
    ov.classList.remove("show");
    clearInterval(mapT);
  }
  function needMPK() {
    if (!connected().has("MPK")) {
      toast("Non vedo la MPK: collegala con il cavo USB e riprova", 4000);
      return false;
    }
    return true;
  }
  // mappa tutta la MPK, passo per passo, illuminando sul disegno il controllo da toccare
  function wizStart() {
    if (!needMPK()) return;
    wiz = { step: 0, knobs: [], pads: [] };
    mapR();
  }
  // rimappa un solo controllo (clic sul disegno)
  ov.addEventListener("click", (e) => {
    if (vKmClick && vKmClick(e)) return;
    const b = e.target.closest(".km-k.mpk,.km-p.mpk");
    if (!b || !needMPK()) return;
    const i = +b.dataset.i,
      k = b.classList.contains("km-k");
    wiz = { one: true, step: k ? i : 8 + i };
    mapR();
  });
  function wizMsg(ty, ch, a, b) {
    const s = wiz.step,
      cur = MPK || { knobs: [], pads: [] };
    const usedK = wiz.one ? cur.knobs : wiz.knobs;
    if (s < 8) {
      if (ty !== 0xb0) return;
      if (!wiz.one && wiz.knobs.some((k) => k.ch === ch && k.cc === a)) return;
      const e = { ch, cc: a };
      if (wiz.one) {
        MPK = MPK || { knobs: [], pads: [] };
        MPK.knobs.forEach((k, j) => {
          if (k && k.ch === ch && k.cc === a) MPK.knobs[j] = null;
        });
        MPK.knobs[s] = e;
      } else wiz.knobs.push(e);
    } else {
      let e = null;
      if (ty === 0x90 && b > 0) e = { t: "n", ch, note: a };
      else if (ty === 0xb0 && b > 0 && !usedK.some((k) => k && k.ch === ch && k.cc === a))
        e = { t: "c", ch, cc: a };
      if (!e) return;
      const same = (p) => p && p.t === e.t && p.ch === e.ch && p.note === e.note && p.cc === e.cc;
      if (wiz.one) {
        MPK = MPK || { knobs: [], pads: [] };
        MPK.pads.forEach((p, j) => {
          if (same(p)) MPK.pads[j] = null;
        });
        MPK.pads[s - 8] = e;
      } else {
        if (wiz.pads.some(same)) return;
        wiz.pads.push(e);
      }
    }
    if (wiz.one) {
      saveMPK();
      toast((s < 8 ? "Manopola " + (s + 1) : "Pad " + (s - 7)) + " della MPK mappata ✓", 2000);
      wiz = null;
      mapR();
      return;
    }
    wiz.step++;
    if (wiz.step >= 16) wizEnd();
    else mapR();
  }
  const saveMPK = () => {
    try {
      writeJSON("v3mpk", MPK);
    } catch (_) {}
  };

  // LEARN senza il giro guidato: la manopola mossa sulla MPK prende il posto scelto (o il primo libero) della fila live
  function autoKnob(ch, a) {
    // mod, sustain e «all notes off» non sono manopole; i CC riservati della 49SL (48, 76–79) sulla MPK sì
    if (a === 1 || a === 64 || a === 123) return -1;
    if (
      MPK &&
      ((MPK.knobs || []).some((x) => x && x.ch === ch && x.cc === a) ||
        (MPK.pads || []).some((x) => x && x.t === "c" && x.ch === ch && x.cc === a))
    )
      return -1;
    MPK = MPK || { knobs: [], pads: [] };
    MPK.knobs = MPK.knobs || [];
    MPK.pads = MPK.pads || [];
    let i = wantK;
    if (i == null) {
      for (let j = 0; j < 8; j++) {
        if (!MPK.knobs[j]) {
          i = j;
          break;
        }
      }
    }
    if (i == null || i >= 8) return -1;
    MPK.knobs[i] = { ch, cc: a };
    for (let j = 0; j < 8; j++) if (MPK.knobs[j] === undefined) MPK.knobs[j] = null;
    saveMPK();
    wantK = null;
    toast("Manopola " + (i + 1) + " della MPK riconosciuta", 2200);
    try {
      rowsR();
    } catch (_) {}
    return i;
  }
  function wizEnd() {
    const old = MPK || { knobs: [], pads: [] };
    MPK = { knobs: wiz.knobs, pads: wiz.pads.length ? wiz.pads : old.pads };
    saveMPK();
    wiz = null;
    mapR();
    toast("MPK mappata: manopole → fila live, pad → drumpad", 3500);
  }
  // il pulsante MAPPA TUTTA LA MPK è stato tolto (V2.8, la mappatura si fa con LEARN): la procedura resta qui
  if ($("#kmAll"))
    $("#kmAll").onclick = () => {
      if (wiz && !wiz.one) {
        wiz.step = 16;
        wizEnd();
      } else wizStart();
    };
  $("#kmClose").onclick = mapClose;
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && ov.classList.contains("show")) mapClose();
  });
  // tastiera scelta: le altre porte sono escluse sempre (anche se la scelta non è collegata); i note-off passano per non lasciare note appese
  const blocked = (src, d) => {
    const g = GSEL();
    if (g === "TUTTE" || prof(src) === g) return false;
    if (d && ((d[0] & 0xf0) === 0x80 || ((d[0] & 0xf0) === 0x90 && d[2] === 0))) return false;
    if (learnMode || padLearn || wiz || document.querySelector(".cmdpick.show,.kbmap.show")) return false;
    return true;
  };
  // cambio schermata: l'altro strumento non resta attivo (note tenute, HOLD)
  const oSetScreen = setScreen;
  replaceSetScreen(function () {
    const s0 = currentScreen;
    const r = oSetScreen.apply(this, arguments);
    try {
      if (currentScreen !== s0) {
        if (s0 === 2) {
          [...yDown].forEach((n) => polyKey(n, false));
          if (polyHoldOn) setPolyHold(false);
        } else if (s0 === 3) {
          [...bassNotesDown].forEach((n) => bassKey(n, false));
        } else if (s0 === 0) {
          [...heldNotes].forEach((n) => keyOff(n));
        }
      }
    } catch (_) {}
    return r;
  });
  vKbd = {
    autoKnob,
    wantK: () => wantK,
    wantKnob: (i) => {
      wantK = i;
      toast("Muovi la manopola " + (i + 1) + " della MPK", 4000);
    },
    blocked,
    prof,
    route: () => RT,
    mpk: () => MPK,
    open: mapOpen,
    refresh: () => {
      rowsR();
      if (ov.classList.contains("show")) mapR();
    },
    relearn: (k, i) => {
      if (!needMPK()) return;
      wiz = { one: true, step: k ? i : 8 + i };
      mapR();
    },
    rows: () => rows,
  };
}
