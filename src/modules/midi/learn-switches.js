// ------------------------------------------------------------------------------------------------
// Panel switches (waves, HOLD, MONO, steps, programs...) linkable to keys and pads with LEARN.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { readJSON, writeJSON } from "../core/storage.js";
import { catalogName } from "../ui/control-catalog.js";
import { addMidiLayer } from "./dispatch.js";
import { needMIDI } from "./input.js";
import { vKbd } from "./keyboards.js";
import {
  applyCcToKnob,
  flashMidiActivity,
  markArmedKnob,
  interceptArmKnobForLearn,
  startLearnArmTimeout,
} from "./learn-arm.js";
import { controlName, learnApply } from "./learn.js";
import { afterMidiReset, learnArmedId, learnMode, midiMap, screenOfControl, setLearnArmedId } from "./map.js";
import { sendToSlMk3, slDisplayOn, slMk3Active } from "./sl-mk3.js";
import {
  findLink,
  keyInUse,
  linkedKeys,
  linkToReplace,
  moveKey,
  removeLink,
  screenOfSwitch,
  setLink,
  upgradeLinks,
} from "./switch-links.js";
import { askConfirm } from "../ui/confirm.js";
import { knobRegistry } from "../ui/dom.js";
import { currentScreen } from "../ui/screens.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

export let __led, __sa, __tgList, __tgSupp, vTg;

const extra = new Map();

/** Adds a button of a page as a switch that LEARN can link to a key or pad (the LIVE page). */
export function addLearnSwitch(id, text, el) {
  extra.set(el, { id, text });
}

/**
 * At start: lets the panel switches (waves, HOLD, MONO, steps, programs…) and the wheels be linked
 * to keys, pads and wheels with LEARN.
 */
export function init() {
  let TG = {},
    SLT = { b: [], p: [] },
    WH = {},
    slotArm = null,
    pend = null,
    pendT = 0;
  const setPend = (v) => {
    pend = v;
    clearTimeout(pendT);
    if (v)
      pendT = setTimeout(() => {
        pend = null;
        slotArm = null;
        paint();
      }, 15000);
  };
  try {
    WH = readJSON("v3wh", {}) || {};
    TG = upgradeLinks(readJSON("v3tg", {}));
    SLT = readJSON("v3slt", null) || SLT;
  } catch (_) {}
  const save = () => {
    try {
      writeJSON("v3tg", TG);
      writeJSON("v3wh", WH);
      writeJSON("v3slt", SLT);
    } catch (_) {}
  };
  // elenco degli interruttori: id → {label, el}
  function list() {
    const m = {};
    const add = (id, label, el) => {
      if (el && !Object.values(m).some((x) => x.el === el)) m[id] = { label, el };
    };
    document.querySelectorAll(".rocker").forEach((e, i) => add("tg:osc" + (i + 1), "OSC " + (i + 1), e));
    add("tg:hold", "HOLD", document.getElementById("hold"));
    add("tg:mono", "MONO", document.getElementById("mono"));
    document
      .querySelectorAll(".ytog")
      .forEach((e) => add("tg:y:" + e.textContent.trim(), e.textContent.trim().toUpperCase(), e));
    add("tg:yuni", "UNI", document.getElementById("yUni"));
    add("tg:yhold", "HOLD P", document.getElementById("yHold"));
    add("tg:fx", t("pad.effects"), document.getElementById("fxOn"));
    extra.forEach(({ id, text }, el) => add(id, text, el));
    // tutti gli altri bottoni di Synth, Poli 8 e Pad (non il basso)
    const NO = ".live,.progdd,#midiLog,.kbmap,.kbdrow,.flseg,.lvh,.lang,#start,.tabs,.fxbox";
    const BAD = (e) =>
      e.closest(NO) ||
      e.matches(
        ".midib,.recb,.fxHead,.kbhelp,.lvnav,.pnbtn,.lvtog,#hToPad,#hToPoly,#hToBass,#padToPoly,#padToBass,#yToPad,#bToPad,#midiReset,#yMidiReset,#rnd,#clr,#def,#bkExp,#bkImp,#mSave,#mSaveIn,#mFact,#yToSynth,#yToBass,#ylcd,#yBanks,#lcdBtn,#trV,#toSynth,#pDone,#pClose,#pMidiN,#pUnlink,#pRemove",
      ) ||
      (e.closest("#ptop,#ytop") && !e.dataset.act) ||
      e.closest("#ytabs,#modeSeg") ||
      e.closest("#pads,.ytop") ||
      !(e.textContent.trim() || e.getAttribute("aria-label") || e.dataset.v);
    const WV = { sine: "SIN", triangle: "TRI", shark: "SHARK", sawtooth: "SAW", square: "SQR", pulse: "PUL" };
    const cnt = {};
    ["#panel", "#dock", "#polyScreen", "#padScreen"].forEach((rs) => {
      const R = document.querySelector(rs);
      if (!R) return;
      R.querySelectorAll("button").forEach((e) => {
        if (BAD(e)) return;
        const a = e.closest("[id]:not(" + rs + ")"),
          aid = a ? a.id : rs.slice(1),
          txt = (e.dataset.v || e.textContent.trim() || e.getAttribute("aria-label") || "")
            .replace(/\s+/g, " ")
            .slice(0, 18);
        let lab = txt.toUpperCase();
        if (aid === "oscs") {
          const row = e.closest(".oscrow");
          lab =
            "O" + (Array.prototype.indexOf.call(a.children, row) + 1) + " " + WV[e.dataset.v || ""] || lab;
          if (!WV[e.dataset.v || ""])
            lab = "O" + (Array.prototype.indexOf.call(a.children, row) + 1) + " " + txt.toUpperCase();
        } else if (aid === "lfoWave") lab = "LFO " + (WV[e.dataset.v] || txt.toUpperCase());
        else if (aid === "poA") lab = "A " + lab;
        else if (aid === "poB") lab = "B " + lab;
        else if (aid === "pvcf") lab = "VCF " + lab;
        else if (aid === "ppm") lab = "MOD " + lab;
        else if (aid === "plfo") lab = "LFO " + lab;
        else if (aid === "ybanks") lab = t("fmt.bankNumber", txt.charAt(0));
        else if (aid === "yprogs") lab = "PR " + txt.slice(0, 3);
        else if (e.classList.contains("st"))
          lab = "STEP " + (e.getAttribute("aria-label") || "").replace(/\D/g, "");
        else if (aid === "pgrid") lab = "PAD " + txt.charAt(0);
        else if (aid === "sceneBtns") lab = "SC " + txt.slice(0, 5).toUpperCase();
        else if (aid === "psw")
          lab =
            "COL " +
            txt
              .replace(/COLORE\s*/i, "")
              .slice(0, 5)
              .toUpperCase();
        else if (aid === "pmodeSeg") lab = txt.toUpperCase();
        const IDL = {
          yPrev: "PROG ◀",
          yNext: "PROG ▶",
          pPrev: "PROG ◀",
          pNext: "PROG ▶",
          play: "PLAY",
          stPlay: "SEQ ▶",
          panic: "STOP",
          bpmDn: "BPM −",
          bpmUp: "BPM +",
          octDn: "OTT −",
          octUp: "OTT +",
          yOctDn: "OTT −",
          yOctUp: "OTT +",
          yStop: "STOP",
          tap: t("fx.tap"),
          lock: "LOCK",
          rec: "REC",
        };
        if (IDL[aid]) lab = IDL[aid];
        else if (aid === "modeSeg") lab = txt.toUpperCase();
        else if (aid === "arpSeg") lab = "ARP " + txt.toUpperCase();
        else if (aid === "arpOctSeg") lab = "ARP OT " + txt;
        else if (aid === "ytabs") lab = "TAB " + txt.toUpperCase();
        else if (aid === "toolSeg") lab = "STR " + txt.toUpperCase();
        else if (/^yP5/i.test(aid)) lab = "P5 " + txt.slice(0, 5).toUpperCase();
        const idx = (cnt[rs + aid] = (cnt[rs + aid] || 0) + 1);
        add("tg:" + rs.slice(1) + ":" + aid + ":" + idx, lab, e);
      });
    });
    return m;
  }
  __tgList = () => list();
  __sa = () => ({ slotArm, pend });
  const keyOf = (ty, ch, n) => (ty === "n" ? "n" : "c") + ch + ":" + n;
  const kind = (k) => "b";
  function slotOf(k, mp) {
    const t = kind(k),
      a = SLT[t],
      lo = mp ? 21 : 0,
      n = mp ? 29 : 21;
    let i = a.indexOf(k);
    if (i >= 0 && (mp ? i >= 21 : i < 21)) return t + i;
    for (i = lo; i < n; i++)
      if (!a[i]) {
        a[i] = k;
        return t + i;
      }
    return null;
  }
  const whName = (id) => {
    const n = catalogName(id);
    return (n.split(" · ")[1] || (knobRegistry[id] ? knobRegistry[id].o.label : id)).toUpperCase();
  };
  const label = (id) => {
    const m = list()[id];
    return m ? m.label : id.replace("tg:", "");
  };
  // conferma prima di sostituire un collegamento esistente
  let busy = false;
  /** Links wheel wn (pitch or mod) to control target, asking first if it drives something else. */
  function linkWheel(wn, target) {
    confirmRepl(wheelConflict(wn, target), () => {
      Object.keys(WH).forEach((q) => {
        if (WH[q] === target) delete WH[q];
      });
      WH[wn] = target;
      save();
      toast((wn === "mod" ? "MOD" : "PITCH") + " → " + whName(target) + " ✓", 2200);
      setPend(null);
      paint();
    });
  }
  /**
   * Without a device: puts switch target on slot si using the key the slot already has. A slot
   * with no saved key needs a keyboard to learn one.
   */
  function linkSlotKey(si, target) {
    const k = SLT.b[si];
    if (!k) {
      toast(t("msg.learnNeedsDevice"), 4000);
      paint();
      return;
    }
    confirmRepl(keyConflicts(k, target, si), () => {
      setLink(TG, k, target);
      save();
      toast(t("fmt.keyLinked", label(target)), 2200);
      paint();
    });
  }
  const physK = (k) =>
    k[0] === "n" ? t("fmt.physNote", k.slice(1).split(":")[1]) : "CC " + k.slice(1).split(":")[1];
  const oldOfKey = (k, screen) => {
    const sw = linkToReplace(TG, k, screen);
    if (sw) return label(sw);
    const m = /^c(\d+):(\d+)$/.exec(k);
    if (!m) return null;
    const hit = Object.keys(midiMap).find(
      (q) =>
        q.endsWith("|" + m[1] + ":" + m[2]) &&
        (screen === "G" || q.startsWith(screen + "|") || q.startsWith("G|")) &&
        midiMap[q] &&
        midiMap[q] !== "none",
    );
    return hit ? controlName(midiMap[hit]) : null;
  };
  function confirmRepl(lines, yes) {
    if (!lines.length) {
      yes();
      return;
    }
    busy = true;
    setLearnArmedId(null);
    slotArm = null;
    setPend(null);
    try {
      markArmedKnob();
    } catch (_) {}
    paint();
    askConfirm(
      lines.join("<br>") + "<br>" + t("msg.replaceIt"),
      () => {
        busy = false;
        yes();
        paint();
      },
      () => {
        busy = false;
        toast(t("live.cancelled"));
        paint();
      },
    );
  }
  function keyConflicts(k, target, slotI) {
    const L = [],
      screen = target ? screenOfSwitch(target) : currentScreen,
      o = oldOfKey(k, screen);
    if (o && (!target || linkToReplace(TG, k, screen) !== target))
      L.push(target ? t("fmt.keyDrivesNew", physK(k), o, label(target)) : t("fmt.keyDrives", physK(k), o));
    if (slotI != null) {
      const ok = SLT.b[slotI];
      const was = ok && ok !== k ? linkToReplace(TG, ok, screen) : null;
      if (was && was !== target) L.push(t("fmt.slotHas", label(was), physK(ok)));
    }
    // the LIVE commands work on every screen: warn also when the key does something built in
    if (!o && target && target.startsWith("tg:live:")) {
      const use = builtInUse(k);
      if (use) L.push(use);
    }
    return L;
  }
  /** What key k does without any link, as a warning line (null: nothing). */
  function builtInUse(k) {
    if (k[0] === "n") return t("fmt.keyPlays", physK(k));
    const [ch, cc] = k.slice(1).split(":").map(Number);
    const use =
      cc === 1 || cc === 7 || cc === 64
        ? "live.useWheel"
        : cc >= 76 && cc <= 79
          ? "live.useInstrument"
          : cc === 48
            ? "live.useMaster"
            : ch === 1 && cc >= 51 && cc <= 58
              ? "live.usePads"
              : ch === 16 && [51, 52, 81, 82, 102, 103].includes(cc)
                ? "live.useProgram"
                : ch === 16 && cc >= 83 && cc <= 88
                  ? "live.useBank"
                  : null;
    return use ? t("fmt.keyBuiltIn", physK(k), t(use)) : null;
  }
  function wheelConflict(wn, target) {
    const o = WH[wn];
    return o && o !== target && knobRegistry[o]
      ? [t("fmt.wheelDrives", wn === "mod" ? "MOD" : "PITCH", whName(o), whName(target))]
      : [];
  }
  function apply(ty, ch, n, mp) {
    const arm = learnArmedId,
      k = keyOf(ty, ch, n);
    if (busy) return;
    const go = () => {
      const sl = slotOf(k, mp);
      if (!sl) {
        toast(t("msg.slotsFull"), 3000);
        return;
      }
      setLink(TG, k, arm);
      save();
      setLearnArmedId(null);
      markArmedKnob();
      toast((ty === "n" ? t("fmt.physNote", n) : "CC " + n) + " → " + label(arm) + " ✓", 2200);
      paint();
    };
    confirmRepl(keyConflicts(k, arm, null), go);
  }
  vTg = {
    drop: (x, y, id) => {
      const el = document.elementFromPoint(x, y),
        c = el && el.closest && el.closest(".slx [data-t],.flpads [data-t],.slx [data-w]");
      if (!c) return false;
      const isT = String(id).startsWith("tg:");
      setPend(null);
      setLearnArmedId(null);
      try {
        markArmedKnob();
      } catch (_) {}
      if (c.dataset.w) {
        if (isT) {
          toast(t("msg.wheelsDriveKnobs"), 2500);
          return true;
        }
        // without a device the wheel cannot be moved, and it has no CC to learn: link it at once
        if (!needMIDI()) {
          linkWheel(c.dataset.w, id);
          return true;
        }
        slotArm = { t: "w", n: c.dataset.w, target: id };
        toast(t("fmt.nowMoveWheel", c.dataset.w === "mod" ? "MOD" : "PITCH"), 4500);
      } else {
        if (!isT) {
          toast(t("msg.keysTakeSwitches"), 2500);
          return true;
        }
        // without a device: the slot keeps the key it already has, or it cannot be learned now
        if (!needMIDI()) {
          linkSlotKey(+c.dataset.t.slice(1), id);
          return true;
        }
        slotArm = { t: "b", i: +c.dataset.t.slice(1), target: id };
        toast(t("msg.pressKeyHere"), 4500);
      }
      paint();
      return true;
    },
  };
  let td = null;
  document.addEventListener(
    "selectstart",
    (e) => {
      if (td || drag0()) e.preventDefault();
    },
    true,
  );
  const drag0 = () => false;
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (!learnMode || e.button) return;
      const b = e.target.closest && e.target.closest("button");
      if (!b || b.closest(".live")) return;
      const L = list(),
        id = Object.keys(L).find((i) => L[i].el === b);
      if (!id) return;
      e.preventDefault();
      td = { id, x: e.clientX, y: e.clientY, moved: false, g: null };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!td) return;
      if (!td.moved && Math.hypot(e.clientX - td.x, e.clientY - td.y) > 8) {
        td.moved = true;
        td.g = document.createElement("div");
        td.g.className = "flghost";
        td.g.textContent = "⠿ " + label(td.id);
        document.body.appendChild(td.g);
      }
      if (td.g) {
        td.g.style.left = e.clientX + 12 + "px";
        td.g.style.top = e.clientY + 8 + "px";
      }
    },
    true,
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!td) return;
      const d = td;
      td = null;
      if (d.g) d.g.remove();
      if (d.moved) {
        __tgSupp = 1;
        setTimeout(() => {
          __tgSupp = 0;
        }, 80);
        vTg.drop(e.clientX, e.clientY, d.id);
      }
    },
    true,
  );
  // clic su un interruttore del pannello in LEARN: lo arma
  document.addEventListener(
    "click",
    (e) => {
      if (!learnMode) return;
      if (__tgSupp) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      const b = e.target.closest && e.target.closest("button");
      if (!b || b.closest(".live")) return;
      const L = list(),
        id = Object.keys(L).find((i) => L[i].el === b);
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      if (pend && pend.k) {
        const pk = pend.k;
        confirmRepl(keyConflicts(pk, id, null), () => {
          setLink(TG, pk, id);
          save();
          toast(t("fmt.keyLinked", label(id)), 2200);
          setPend(null);
          paint();
        });
        return;
      }
      if (learnArmedId === id) {
        Object.keys(TG).forEach((q) => {
          if (TG[q] === id) delete TG[q];
        });
        save();
        setLearnArmedId(null);
        markArmedKnob();
        toast(t("msg.mappingRemoved"));
        paint();
        return;
      }
      if (!needMIDI()) {
        toast(t("msg.learnNeedsDevice"), 4000);
        return;
      }
      setLearnArmedId(id);
      markArmedKnob();
      startLearnArmTimeout();
      toast(t("msg.pressKeyOrPad"), 3500);
    },
    true,
  );
  interceptArmKnobForLearn((id) => {
    if (pend && pend.w && knobRegistry[id]) {
      const w = pend.w;
      confirmRepl(wheelConflict(w, id), () => {
        Object.keys(WH).forEach((q) => {
          if (WH[q] === id) delete WH[q];
        });
        WH[w] = id;
        save();
        toast((w === "mod" ? "MOD" : "PITCH") + " → " + whName(id) + " ✓", 2200);
        setPend(null);
        paint();
      });
      return true;
    }
    return false;
  });
  // messaggi MIDI: in LEARN si impara, fuori si comanda l'interruttore
  addMidiLayer(function (ev, next) {
    const d = ev.data;
    if (!d || !d.length || d[0] >= 0xf0) return next(ev);
    const ty = d[0] & 0xf0,
      ch = (d[0] & 15) + 1,
      a = d[1],
      b = d[2];
    const fromMpk = !!(vKbd && vKbd.prof && vKbd.prof(ev.currentTarget || ev.target) === "MPK");
    const wn = ty === 0xe0 ? "pitch" : ty === 0xb0 && a === 1 ? "mod" : null;
    if (busy && learnMode) return;
    if (learnMode && slotArm) {
      if (slotArm.t === "w") {
        if (wn) {
          flashMidiActivity();
          if (slotArm.target) {
            const t = slotArm.target;
            confirmRepl(wheelConflict(wn, t), () => {
              Object.keys(WH).forEach((q) => {
                if (WH[q] === t) delete WH[q];
              });
              WH[wn] = t;
              save();
              toast((wn === "mod" ? "MOD" : "PITCH") + " → " + whName(t) + " ✓", 2200);
            });
            slotArm = null;
          } else {
            setPend({ w: wn });
            slotArm = null;
            toast(t("fmt.wheelKnown", wn === "mod" ? "MOD" : "PITCH"), 4500);
          }
          paint();
        }
        return;
      }
      if (ty === 0x80) return;
      const isN = ty === 0x90 && b > 0,
        isC =
          ty === 0xb0 &&
          b > 0 &&
          !((ch === 16 || ch === 1) && ((a >= 21 && a <= 28) || (a >= 41 && a <= 48))) &&
          a !== 1;
      if (isN || isC) {
        flashMidiActivity();
        const k = keyOf(isN ? "n" : "c", ch, a),
          si = slotArm.i,
          tgt = slotArm.target;
        const go = () => {
          const ok = SLT.b[si];
          if (ok && ok !== k) moveKey(TG, ok, k);
          SLT.b.forEach((q, i) => {
            if (q === k) SLT.b[i] = null;
          });
          SLT.b[si] = k;
          if (tgt) {
            setLink(TG, k, tgt);
            save();
            toast(t("fmt.keyLinked", label(tgt)), 2200);
            paint();
          } else {
            save();
            setPend({ k });
            toast(t("msg.keyKnown"), 4500);
            paint();
          }
        };
        slotArm = null;
        confirmRepl(keyConflicts(k, tgt, si), go);
        paint();
      }
      return;
    }

    if (wn && learnMode && learnArmedId && knobRegistry[learnArmedId]) {
      flashMidiActivity();
      const arm = learnArmedId;
      confirmRepl(wheelConflict(wn, arm), () => {
        Object.keys(WH).forEach((q) => {
          if (WH[q] === arm) delete WH[q];
        });
        WH[wn] = arm;
        save();
        setLearnArmedId(null);
        markArmedKnob();
        toast((wn === "mod" ? "MOD" : "PITCH") + " → " + whName(arm) + " ✓", 2200);
        paint();
      });
      return;
    }
    if (wn && !learnMode && WH[wn] && knobRegistry[WH[wn]]) {
      flashMidiActivity();
      applyCcToKnob(WH[wn], wn === "mod" ? b : Math.round((((b << 7) | a) / 16383) * 127));
      return;
    }
    const isTg = learnMode && learnArmedId && String(learnArmedId).startsWith("tg:");
    // a knob learned on a CC that presses a switch: ask before taking it away
    const armScreen = !isTg && learnMode && learnArmedId ? screenOfControl(learnArmedId) : null;
    const taken = armScreen == null ? null : linkToReplace(TG, keyOf("c", ch, a), armScreen);
    if (taken && ty === 0xb0 && b > 0) {
      const arm = learnArmedId,
        k = keyOf("c", ch, a);
      confirmRepl([t("fmt.keyDrivesNew", physK(k), label(taken), controlName(arm))], () => {
        removeLink(TG, k, armScreen);
        save();
        learnApply(ch, a, arm);
      });
      return;
    }
    if (isTg) {
      if (ty === 0x90 && b > 0) {
        flashMidiActivity();
        apply("n", ch, a, fromMpk);
        return;
      }
      if (ty === 0x80 || ty === 0x90) return;
      if (ty === 0xb0) {
        if (b === 0) return;
        if ((ch === 16 || ch === 1) && ((a >= 21 && a <= 28) || (a >= 41 && a <= 48))) {
          toast(t("msg.thatIsAKnobPad"), 3000);
          return;
        }
        flashMidiActivity();
        apply("c", ch, a, fromMpk);
        return;
      }
    }
    if (!learnMode) {
      if (ty === 0x90 || ty === 0x80 || ty === 0xb0) {
        const k = keyOf(ty === 0xb0 ? "c" : "n", ch, a),
          id = findLink(TG, k, currentScreen);
        if (id) {
          const m = list()[id];
          flashMidiActivity();
          if (m && ((ty === 0x90 && b > 0) || (ty === 0xb0 && b > 0))) {
            initAudio();
            m.el.click();
            paint();
          }
          return;
        }
      }
    }
    return next(ev);
  });
  const rowScreen = (c) => (c.closest("#polyScreen") ? 2 : 0);
  const linkOf = (c, k) => k && findLink(TG, k, rowScreen(c));
  // nella fila live: etichette e stato; clic sul posto = premi; doppio clic in LEARN = libera
  function paint() {
    const L = list();
    document.querySelectorAll(".slx [data-t],.flpads [data-t]").forEach((c) => {
      const t = c.dataset.t,
        k = SLT[t[0]][+t.slice(1)],
        id = linkOf(c, k),
        m = id && L[id],
        lost = !!k && !m && !keyInUse(TG, k);
      c.classList.toggle("has", !!m);
      c.classList.toggle("on", !!m && m.el.classList.contains("on"));
      if (c.classList.contains("flpad")) {
        const sp = c.querySelector("span");
        if (sp) sp.textContent = m ? m.label : lost ? "?" : c.dataset.d || "—";
      } else c.textContent = m ? m.label : lost ? "?" : c.dataset.d || "";
      c.title = m ? m.label + " (" + k + ")" : "";
    });
    document.querySelectorAll(".slx [data-w]").forEach((w) => {
      const id = WH[w.dataset.w],
        k = id && knobRegistry[id],
        sp = w.querySelector("span"),
        th = w.querySelector("i");
      sp.textContent = k ? whName(id) : w.dataset.w === "mod" ? "MOD" : "PITCH";
      w.classList.toggle("has", !!k);
      if (k) th.style.top = (1 - Math.min(1, Math.max(0, k.toN(k.o.get())))) * (w.clientHeight - 18) + "px";
    });
    document.querySelectorAll(".slx [data-t],.flpads [data-t],.slx [data-w]").forEach((c) => {
      const on =
        !!slotArm &&
        (c.dataset.w
          ? slotArm.t === "w" && slotArm.n === c.dataset.w
          : slotArm.t === "b" && "b" + slotArm.i === c.dataset.t);
      c.classList.toggle("tgarmed", on);
    });
    Object.keys(L).forEach((i) => L[i].el.classList.add("tgk"));
    Object.keys(L).forEach((i) => L[i].el.classList.toggle("tgarmed", learnArmedId === i));
  }
  document.addEventListener("click", (e) => {
    const w = e.target.closest && e.target.closest(".slx [data-w]"),
      c0 = e.target.closest && e.target.closest(".slx [data-t],.flpads [data-t]");
    if (learnMode && (w || c0)) {
      setPend(null);
      setLearnArmedId(null);
      try {
        markArmedKnob();
      } catch (_) {}
      if (!needMIDI()) {
        if (w) {
          // the wheel is known without moving it: now tap the control to link
          setPend({ w: w.dataset.w });
          toast(t("fmt.wheelChosen", w.dataset.w === "mod" ? "MOD" : "PITCH"), 4500);
        } else toast(t("msg.learnNeedsDevice"), 4000);
        paint();
        return;
      }
      slotArm = w ? { t: "w", n: w.dataset.w } : { t: "b", i: +c0.dataset.t.slice(1) };
      toast(w ? t("fmt.moveWheel", w.dataset.w === "mod" ? "MOD" : "PITCH") : t("msg.pressKeyForSlot"), 4500);
      paint();
      return;
    }
  });
  document.addEventListener("click", (e) => {
    const c = e.target.closest && e.target.closest(".slx [data-t],.flpads [data-t]");
    if (!c) return;
    const t = c.dataset.t,
      k = SLT[t[0]][+t.slice(1)],
      id = linkOf(c, k),
      m = id && list()[id];
    if (m && !learnMode) {
      initAudio();
      m.el.click();
      paint();
    }
  });
  // RESET MIDI libera anche le rotelle (PITCH, MOD) collegate a un parametro dello strumento:
  // prima restavano collegate, e senza la fila della 49SL non si potevano più liberare.
  // RESET TOTALE libera tutte le rotelle e i tasti collegati agli interruttori.
  afterMidiReset((what) => {
    Object.keys(WH).forEach((w) => {
      if (what.all || screenOfControl(WH[w]) === what.screen) delete WH[w];
    });
    if (what.all) {
      TG = {};
      SLT = { b: [], p: [] };
    }
    save();
    paint();
  });
  document.addEventListener("dblclick", (e) => {
    const w = e.target.closest && e.target.closest(".slx [data-w]");
    if (w && learnMode) {
      delete WH[w.dataset.w];
      save();
      paint();
      toast(t("msg.wheelFree"));
      return;
    }
    const c = e.target.closest && e.target.closest(".slx [data-t],.flpads [data-t]");
    if (!c || !learnMode) return;
    const st = c.dataset.t,
      k = SLT[st[0]][+st.slice(1)];
    if (!k) return;
    removeLink(TG, k, rowScreen(c));
    if (!keyInUse(TG, k)) SLT[st[0]][+st.slice(1)] = null;
    save();
    paint();
    toast(t("msg.slotFree"));
  });
  // luce sui tasti della SL: acceso quando l'interruttore del pannello è acceso (LED InControl: CC o nota sul canale 16, numero = quello del tasto)
  const LED_ON = 0x40,
    LED_OFF = 0;
  let ledPrev = {},
    ledAct = false;
  const isOn = (el) =>
    el.classList.contains("on") || el.classList.contains("sel") || el.getAttribute("aria-pressed") === "true";
  const ledMsg = (k, v) => {
    const m = /^([nc])(\d+):(\d+)$/.exec(k);
    return m ? [m[1] === "n" ? 0x9f : 0xbf, +m[3], v] : null;
  };
  function ledSync() {
    const act =
      typeof slDisplayOn !== "undefined" && slDisplayOn && typeof slMk3Active !== "undefined" && slMk3Active;
    if (!act) {
      ledAct = false;
      return;
    }
    if (!ledAct) {
      ledAct = true;
      ledPrev = {};
    }
    const L = list(),
      now = {};
    const mk = new Set((SLT.b || []).slice(21));
    linkedKeys(TG).forEach((k) => {
      if (mk.has(k)) return;
      const m = L[findLink(TG, k, currentScreen)];
      if (m) now[k] = isOn(m.el) ? LED_ON : LED_OFF;
    });
    Object.keys(ledPrev).forEach((k) => {
      if (!(k in now)) {
        const b = ledMsg(k, LED_OFF);
        if (b) sendToSlMk3(b);
      }
    });
    Object.keys(now).forEach((k) => {
      if (ledPrev[k] !== now[k]) {
        const b = ledMsg(k, now[k]);
        if (b) sendToSlMk3(b);
      }
    });
    ledPrev = now;
  }
  __led = () => ({ ledPrev });
  setInterval(() => {
    if (!document.hidden) {
      paint();
      try {
        ledSync();
      } catch (_) {}
    }
  }, 150);
}
