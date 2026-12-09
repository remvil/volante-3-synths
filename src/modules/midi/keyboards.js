// ------------------------------------------------------------------------------------------------
// Several MIDI keyboards: each one plays the instrument you assign it to (SUONA DA); guided map of
// the MPK Mini.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { bassKey, bassNotesDown } from "../instruments/bass/engine.js";
import { curProg } from "../instruments/drumpad/programs.js";
import { polyHoldOn, polyKey, setPolyHold, yDown } from "../instruments/poly8/keyboard.js";
import { heldNotes, keyOff } from "../instruments/synth/notes.js";
import { midiCCTranslated, addMidiLayer } from "./dispatch.js";
import { vKb3Name, vKb3Port, vKmClick, vKmLab } from "./free-mapping.js";
import { midiInit, midiInputs } from "./input.js";
import { flashMidiActivity, renderCcBadges } from "./learn-arm.js";
import { afterMidiReset, learnMode, midiAccess, midiMap, padLearn, saveMidiMap } from "./map.js";
import { vMidiLog } from "./midi-log.js";
import { $ } from "../ui/dom.js";
import { vRow, vRowLabels } from "../ui/program-menu.js";
import { currentScreen, afterScreenChange, setCurrentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

export let vKbd;

/**
 * At start: recognises each keyboard from its port name, lets each one play its own instrument
 * (SUONA DA), and builds the guided map of the MPK Mini.
 */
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
  addMidiLayer(function (ev, next) {
    const d = ev.data;
    if (!d || !d.length) return;
    const src = ev.currentTarget || ev.target,
      p = prof(src);
    if (d[0] >= 0xf0) return next(ev);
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
      toast(t("keyboards.mpkFoundPressTo"), 5000);
    }
    const tgt = target(p);
    // MPK mappata: manopole = fila live (1–8) dello strumento, pad = 8 pad del drumpad
    if (p === "MPK" && MPK) {
      if (ty === 0xb0) {
        const k = MPK.knobs.findIndex((x) => x && x.ch === ch && x.cc === a);
        if (k >= 0) {
          flashMidiActivity();
          // Con la fila a forma di MPK (Synth e Poli 8) il posto mostra il parametro collegato
          // con il LEARN, già gestito prima di arrivare qui: un posto libero non muove niente.
          // Prima veniva mandato al posto k della fila della 49SL e muoveva un parametro nascosto.
          const s = tgt == null ? currentScreen : tgt;
          if ((s === 0 || s === 2) && vRow && vRow.form && vRow.form(s) === "MPK") return;
          withScreen(tgt, () => midiCCTranslated(1, 21 + k, b));
          return;
        }
        const q = MPK.pads.findIndex((x) => x && x.t === "c" && x.ch === ch && x.cc === a);
        if (q >= 0) {
          flashMidiActivity();
          midiCCTranslated(1, 51 + q, b > 0 ? 127 : 0);
          return;
        }
        // Una manopola che la fila non conosce (per esempio dopo un cambio di programma sulla MPK)
        // non muove il posto della 49SL con lo stesso numero: il CC 21 muoveva il Taglio di nascosto.
        // I collegamenti imparati con LEARN sono già passati prima di qui.
        const s = tgt == null ? currentScreen : tgt;
        if (
          (s === 0 || s === 2) &&
          vRow &&
          vRow.form &&
          vRow.form(s) === "MPK" &&
          ((a >= 21 && a <= 28) || (a >= 41 && a <= 48))
        )
          return;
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
      return next(ev);
    if (tgt == null) return next(ev);
    withScreen(tgt, () => next(ev));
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
    r.setAttribute("aria-label", t("keyboards.playFrom2"));
    r.innerHTML =
      '<span class="lab">' +
      t("keyboards.playFrom") +
      '</span><div class="seg">' +
      ["TUTTE", ...PROFS]
        .map(
          (p) =>
            '<button data-p="' +
            p +
            '">' +
            (p === "TUTTE"
              ? t("keyboards.all")
              : p === "ALTRA"
                ? (vKb3Name && vKb3Name()) || t("check.otherKeyboard")
                : p === "SL"
                  ? "49SL"
                  : p) +
            "</button>",
        )
        .join("") +
      '</div><button class="btn sm kbhelp" aria-label="' +
      t("keyboards.keyboardMap") +
      '">?</button>';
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
            ? t("keyboards.noDedicatedKeyboardPlays")
            : c.has(p)
              ? t("keyboards.connected")
              : t("keyboards.notConnected");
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
  ov.setAttribute("aria-label", t("keyboards.keyboardMap"));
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
    '<div class="km km-hide-layouts"><div class="kmh"><b>' +
    t("keyboards.keyboardMap2") +
    '</b><span id="kmMsg">' +
    t("keyboards.toAssignAControl") +
    '</span><button class="btn" id="kmClose">' +
    t("nav.close") +
    "</button></div>" +
    '<section class="kms" id="kmMPK"><div class="kmt"><b>MPK MINI</b><span class="kmc"></span><span class="kma"></span></div><div class="kmb"><div class="km-j">' +
    t("keyboards.joystick") +
    "<br>" +
    t("keyboards.pitchMod") +
    '</div><div class="kmpads">' +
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
    '</div><div class="kmbtn"><span>1 · MINI</span><span>2 · SAMP</span><span>3 · POLI</span><span>4 · BASS</span></div><em class="kmnote">' +
    t("keyboards.nextToTheDisplay") +
    '</em></div></div><div class="kmkeys"></div></section>' +
    '<div class="kml"><span><b class="o">●</b> ' +
    t("keyboards.knobsLiveRowOf") +
    '</span><span><b class="c">■</b> ' +
    t("keyboards.padsDrumPadFrom") +
    "</span><span>" +
    t("keyboards.freeAssignableWithLearn") +
    "</span></div></div>";
  document.body.appendChild(ov);
  ov.querySelectorAll(".kmkeys").forEach((k, j) => {
    k.innerHTML = "<i></i>".repeat(j ? 29 : 15);
  });
  const NAMES = { 0: "MINI", 2: "POLI", 3: "BASS" };
  // le etichette della fila live dello strumento s
  function liveLabels(s) {
    if (vRowLabels) {
      const v = vRowLabels(s);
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
        { t: tgt, s } = forProf(p);
      S.querySelector(".kmc").textContent = c.has(p)
        ? t("keyboards.connected2")
        : t("keyboards.notConnected2");
      S.querySelector(".kmc").classList.toggle("on", c.has(p));
      S.querySelector(".kma").innerHTML =
        "SUONA → <b>" +
        (tgt != null
          ? NAMES[tgt]
          : s != null
            ? t("fmt.visible", NAMES[s])
            : t("keyboards.visibleInstrument")) +
        "</b>";
      const L = s != null ? liveLabels(s) : R8x(() => "—");
      S.querySelectorAll(".km-k").forEach((b, i) => {
        const unm = p === "MPK" && !(MPK && MPK.knobs[i]),
          own = vKmLab && vKmLab(p, "k", i);
        b.querySelector("span").textContent = own || (unm ? t("keyboards.notMapped") : L[i]);
        b.classList.toggle("unm", unm && !own);
        b.classList.toggle("own", !!own);
      });
      S.querySelectorAll(".km-p").forEach((b, i) => {
        const unm = p === "MPK" && !(MPK && MPK.pads[i]),
          own = vKmLab && vKmLab(p, "p", i);
        b.querySelector("span").textContent =
          own || (unm ? t("keyboards.notMapped2") : pads[i].name || "VUOTO");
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
        ? t("fmt.mpkTurnKnob", wiz.step + 1)
        : t("fmt.mpkHitPad", wiz.step - 7)
      : t("keyboards.toAssignAControl");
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
      toast(t("keyboards.mpkNotFoundConnect"), 4000);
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
      toast(s < 8 ? t("fmt.mpkKnobMapped", s + 1) : t("fmt.mpkPadMapped", s - 7), 2000);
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
  // RESET TOTALE: Volante dimentica le manopole e i pad della MPK (si reimparano con LEARN)
  afterMidiReset((what) => {
    if (!what.all) return;
    MPK = null;
    clearWant();
    try {
      localStorage.removeItem("v3mpk");
    } catch (_) {}
    try {
      rowsR();
      if (vRow) [0, 2].forEach((s) => vRow.build(s));
    } catch (_) {}
  });

  // LEARN senza il giro guidato: la manopola mossa sulla MPK prende il posto scelto (o il primo libero)
  // della fila live. Restituisce il posto preso (-1 se nessuno) e se il parametro trascinato sul posto
  // è stato collegato (bound).
  function autoKnob(ch, a) {
    const no = { slot: -1, bound: false };
    // mod, sustain e «all notes off» non sono manopole; i CC riservati della 49SL (48, 76–79) sulla MPK sì
    if (a === 1 || a === 64 || a === 123) return no;
    MPK = MPK || { knobs: [], pads: [] };
    MPK.knobs = MPK.knobs || [];
    MPK.pads = MPK.pads || [];
    if (MPK.pads.some((x) => x && x.t === "c" && x.ch === ch && x.cc === a)) return no;
    const known = MPK.knobs.findIndex((x) => x && x.ch === ch && x.cc === a);
    let i = wantK;
    if (i == null) {
      if (known >= 0) return no;
      for (let j = 0; j < 8; j++) {
        if (!MPK.knobs[j]) {
          i = j;
          break;
        }
      }
    }
    if (i == null || i >= 8) return no;
    const bind = wantBind;
    clearWant();
    moveKnob(i, ch, a);
    if (bind) {
      midiMap[bind.s + "|" + ch + ":" + a] = bind.id;
      saveMidiMap();
    }
    renderCcBadges();
    toast(bind && bind.name ? t("fmt.mpkKnobLinked", i + 1, bind.name) : t("fmt.mpkKnobKnown", i + 1), 2200);
    try {
      rowsR();
      if (vRow) [0, 2].forEach((s) => vRow.build(s));
    } catch (_) {}
    return { slot: i, bound: !!bind };
  }
  // Il posto i della fila passa alla manopola (ch, a). Se la manopola era su un altro posto, i due
  // posti si scambiano; i collegamenti seguono il posto. Serve quando sulla MPK si cambia programma:
  // le stesse manopole mandano altri CC e la fila li impara di nuovo, senza perdere i collegamenti.
  function moveKnob(i, ch, a) {
    const old = MPK.knobs[i],
      j = MPK.knobs.findIndex((x) => x && x.ch === ch && x.cc === a);
    if (j !== i) {
      MPK.knobs[i] = { ch, cc: a };
      if (j >= 0) MPK.knobs[j] = old || null;
      if (old) {
        // collegamenti per strumento ("0|1:20") e della mappa ? ("KMPK|1:20")
        const nk = ch + ":" + a,
          ok = old.ch + ":" + old.cc,
          moved = {};
        Object.keys(midiMap).forEach((k) => {
          const m = /^(\d+|KMPK)\|(\d+:\d+)$/.exec(k);
          if (!m || (m[2] !== nk && m[2] !== ok)) return;
          moved[m[1] + "|" + (m[2] === nk ? ok : nk)] = midiMap[k];
          delete midiMap[k];
        });
        Object.assign(midiMap, moved);
        saveMidiMap();
      }
    }
    for (let q = 0; q < 8; q++) if (MPK.knobs[q] === undefined) MPK.knobs[q] = null;
    saveMPK();
  }
  // posto scelto per la prossima manopola girata in LEARN, con il parametro trascinato lì sopra
  let wantBind = null,
    wantT = 0;
  function setWant(i, bind) {
    wantK = i;
    wantBind = bind || null;
    clearTimeout(wantT);
    wantT = setTimeout(clearWant, 15000);
  }
  function clearWant() {
    wantK = null;
    wantBind = null;
    clearTimeout(wantT);
  }
  function wizEnd() {
    const old = MPK || { knobs: [], pads: [] };
    MPK = { knobs: wiz.knobs, pads: wiz.pads.length ? wiz.pads : old.pads };
    saveMPK();
    wiz = null;
    mapR();
    toast(t("keyboards.mpkMappedKnobsLive"), 3500);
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
  afterScreenChange((s, s0) => {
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
  });
  vKbd = {
    autoKnob,
    wantK: () => wantK,
    // posto i della fila: la prossima manopola girata in LEARN lo prende; con bind ({s, id, name})
    // collega anche il parametro trascinato sul posto
    wantKnob: (i, bind) => {
      setWant(i, bind);
      toast(bind ? t("fmt.mpkTurnKnobFor", bind.name) : t("fmt.mpkMoveKnob", i + 1), 4000);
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
