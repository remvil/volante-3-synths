// ------------------------------------------------------------------------------------------------
// Free mapping from the keyboard map (? key), a third keyboard of any kind, the menu of common
// keyboards.
// ------------------------------------------------------------------------------------------------

import { readJSON, writeJSON } from "../core/storage.js";
import { renderPad } from "../instruments/drumpad/edit.js";
import { curProg, drumPrograms, saveDrumPrograms } from "../instruments/drumpad/programs.js";
import { liveSlots } from "../live/slots-store.js";
import { catalogName, controlCatalog } from "../ui/control-catalog.js";
import { addMidiLayer } from "./dispatch.js";
import { midiInputs } from "./input.js";
import { vKbd } from "./keyboards.js";
import { flashMidiActivity, renderCcBadges } from "./learn-arm.js";
import { midiAccess, midiMap, saveMidiMap } from "./map.js";
import { knobRegistry } from "../ui/dom.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

export let vCmdName, vKb3Name, vKb3Port, vKmClick, vKmLab;

/**
 * At start: builds the keyboard map (? key) with free mapping, the third keyboard and the menu of
 * common keyboards.
 */
export function init() {
  const STR = ["MINI", "SAMP", "POLI", "BASS"];
  // ---------- tastiere comuni: solo la forma (tasti, manopole, fader, pad). I numeri dei controlli si prendono col learn ----------
  const MODELS = [
    { id: "gen", name: t("live.genericKeyboard"), keys: 49, k: 8, f: 0, p: 8, re: null },
    { id: "minilab3", name: "Arturia MiniLab 3", keys: 25, k: 8, f: 4, p: 8, re: /minilab/i },
    { id: "keylabe49", name: "Arturia KeyLab Essential 49", keys: 49, k: 9, f: 9, p: 8, re: /keylab/i },
    {
      id: "lkmini3",
      name: "Novation Launchkey Mini MK3",
      keys: 25,
      k: 8,
      f: 0,
      p: 8,
      re: /launchkey\s*mini/i,
    },
    {
      id: "lk49",
      name: "Novation Launchkey 49 MK3",
      keys: 49,
      k: 8,
      f: 9,
      p: 8,
      re: /launchkey(?!\s*mini)/i,
    },
    { id: "oxy49", name: "M-Audio Oxygen Pro 49", keys: 49, k: 8, f: 9, p: 8, re: /oxygen/i },
    { id: "ks49", name: "M-Audio Keystation 49 MK3", keys: 49, k: 0, f: 1, p: 0, re: /keystation/i },
    { id: "voxcont", name: "Vox Continental", keys: 61, k: 0, f: 9, p: 0, re: /continental|\bvox\b/i },
    { id: "mkair37", name: "Korg microKEY Air 37", keys: 37, k: 0, f: 0, p: 0, re: /microkey/i },
    { id: "nano2", name: "Korg nanoKONTROL2", keys: 0, k: 8, f: 8, p: 0, re: /nanokontrol/i },
    { id: "lx25", name: "Nektar Impact LX25+", keys: 25, k: 8, f: 1, p: 8, re: /impact/i },
  ];
  let K3 = null;
  try {
    K3 = readJSON("v3kb3", null);
  } catch (_) {}
  const saveK3 = () => {
    try {
      writeJSON("v3kb3", K3);
    } catch (_) {}
  };
  const model = () => MODELS.find((m) => m.id === (K3 && K3.model)) || MODELS[0];
  vKb3Port = () => (K3 && K3.port) || "";
  vKb3Name = () => (K3 && K3.name ? K3.name.toUpperCase().slice(0, 10) : "");

  // ---------- nomi dei comandi ----------
  function cmdName(id) {
    if (!id) return "";
    if (id.startsWith("live:")) {
      const i = +id.slice(5),
        L = liveSlots(),
        d = L && L.panels[L.cur].slots[i];
      return "LIVE " + (i + 1) + (d ? " · " + catalogName(d.id).split(" · ")[1] : "");
    }
    if (id === "act:prev") return t("msg.programPrev");
    if (id === "act:next") return t("msg.programNext");
    if (id === "mix:Master:0") return "MASTER";
    return knobRegistry[id] ? catalogName(id) : "";
  }
  vCmdName = cmdName;
  const G = (ch, cc, pf) => (pf && midiMap["K" + pf + "|" + ch + ":" + cc]) || midiMap["G|" + ch + ":" + cc];
  // collegamento di un controllo di una tastiera precisa (pf): non si scontra con lo stesso CC di un'altra tastiera
  function setG(ch, cc, id, pf) {
    const key = ch + ":" + cc,
      mine = "K" + pf + "|" + key;
    delete midiMap[mine];
    if (midiMap["G|" + key] && String(midiMap["G|" + key]).startsWith("live:")) delete midiMap["G|" + key];
    if (id && id.startsWith("live:"))
      Object.keys(midiMap).forEach((k) => {
        if (midiMap[k] === id && k.startsWith("K" + pf + "|")) delete midiMap[k];
      });
    if (id) midiMap[mine] = id;
    saveMidiMap();
    renderCcBadges();
  }

  // ---------- finestra "cosa deve fare?" con tutti i comandi di Volante ----------
  const pk = document.createElement("div");
  pk.className = "cmdpick";
  pk.setAttribute("role", "dialog");
  pk.setAttribute("aria-label", t("aria.chooseCommand"));
  pk.innerHTML =
    '<div class="cpbox"><div class="cph"><b id="cpT"></b><span id="cpS"></span><button class="btn" id="cpX">' +
    t("keyboards.cancel") +
    '</button></div><div class="seg cptabs" id="cpTabs"></div><div class="cpbody" id="cpBody"></div><div class="cpf" id="cpF"></div></div>';
  document.body.appendChild(pk);
  let pkCb = null,
    pkTab = 0;
  function pick(title, sub, extra, cb) {
    pkCb = cb;
    pk.querySelector("#cpT").textContent = title;
    pk.querySelector("#cpS").textContent = sub || "";
    pk.querySelector("#cpF").innerHTML = extra
      .map((x, i) => '<button class="btn" data-x="' + i + '">' + x[0] + "</button>")
      .join("");
    pk.querySelector("#cpF").onclick = (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      const x = extra[+b.dataset.x];
      pkClose();
      x[1]();
    };
    pk.querySelector("#cpBody").onclick = bodyClick;
    pkR();
    pk.classList.add("show");
  }
  function pkClose() {
    pk.classList.remove("show");
    pkCb = null;
  }
  function pkR() {
    pk.querySelector("#cpTabs").innerHTML = [...STR, "LIVE", "ALTRO"]
      .map(
        (t, i) => '<button data-t="' + i + '" class="' + (i === pkTab ? "on" : "") + '">' + t + "</button>",
      )
      .join("");
    let h = "";
    if (pkTab < 4) {
      const g = {};
      controlCatalog()
        .filter((x) => x.s === pkTab)
        .forEach((x) => (g[x.grp] = g[x.grp] || []).push(x));
      h = Object.entries(g)
        .map(
          ([n, a]) =>
            '<div class="lvgrp">' +
            n +
            '</div><div class="lvchips">' +
            a.map((x) => '<button class="lvchip" data-id="' + x.id + '">' + x.name + "</button>").join("") +
            "</div>",
        )
        .join("");
    } else if (pkTab === 4) {
      h =
        '<div class="lvgrp">' +
        t("live.livePageSlots") +
        '</div><div class="lvchips">' +
        Array.from(
          { length: 16 },
          (_, i) => '<button class="lvchip" data-id="live:' + i + '">' + cmdName("live:" + i) + "</button>",
        ).join("") +
        "</div>";
    } else
      h =
        '<div class="lvgrp">' +
        t("live.general") +
        '</div><div class="lvchips"><button class="lvchip" data-id="mix:Master:0">MASTER</button><button class="lvchip" data-id="act:prev">' +
        t("msg.programPrev") +
        '</button><button class="lvchip" data-id="act:next">' +
        t("msg.programNext") +
        "</button></div>";
    pk.querySelector("#cpBody").innerHTML = h;
  }
  pk.querySelector("#cpTabs").onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    pkTab = +b.dataset.t;
    pkR();
  };
  function bodyClick(e) {
    const b = e.target.closest(".lvchip");
    if (!b) return;
    const cb = pkCb;
    pkClose();
    cb && cb(b.dataset.id);
  }
  pk.querySelector("#cpX").onclick = pkClose;
  pk.addEventListener("click", (e) => {
    if (e.target === pk) pkClose();
  });

  // ---------- ascolto: il prossimo controllo mosso su quella tastiera ----------
  let wait = null,
    waitT;
  function listen(o) {
    wait = o;
    clearTimeout(waitT);
    waitT = setTimeout(() => {
      if (wait) {
        wait = null;
        toast(t("live.noControlReceivedTry"), 2500);
        refresh();
      }
    }, 15000);
    toast(o.msg, 15000);
    refresh();
  }
  addMidiLayer(function (ev, next) {
    const d = ev.data;
    if (wait && d && d.length && d[0] < 0xf0) {
      const src = ev.currentTarget || ev.target,
        ty = d[0] & 0xf0,
        ch = (d[0] & 15) + 1,
        a = d[1],
        b = d[2];
      const p = vKbd ? vKbd.prof(src) : "";
      if (!wait.prof || wait.prof === p) {
        if (wait.kind === "cc" && ty === 0xb0) {
          if (p !== "MPK" && ((ch === 1 && a >= 51 && a <= 58) || (a >= 76 && a <= 79) || a === 48)) {
            toast(t("live.thisControlIsFixed"), 3000);
            return;
          }
          const w = wait;
          wait = null;
          clearTimeout(waitT);
          flashMidiActivity();
          w.done(ch, a);
          refresh();
          return;
        }
        if (wait.kind === "note" && ty === 0x90 && b > 0) {
          const w = wait;
          wait = null;
          clearTimeout(waitT);
          flashMidiActivity();
          w.done(ch, a);
          refresh();
          return;
        }
      }
    }
    return next(ev);
  });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (pk.classList.contains("show")) pkClose();
      else if (wait) {
        wait = null;
        toast(t("live.cancelled"), 1500);
        refresh();
      }
    }
  });

  // ---------- schermata ? : clic su manopola o pad = scegli il comando ----------
  function mpkMap() {
    return (vKbd && vKbd.mpk()) || null;
  }
  vKmLab = (p, kind, i) => {
    if (p === "MPK") {
      const m = mpkMap();
      if (kind === "k") {
        const k = m && m.knobs[i];
        return k && G(k.ch, k.cc, "MPK") ? cmdName(G(k.ch, k.cc, "MPK")) : null;
      }
      const q = m && m.pads[i];
      if (q && q.t === "n") {
        const j = drumPrograms.padMidi.findIndex((x) => x && x.ch === q.ch && x.note === q.note);
        if (j >= 0) return "DRUMPAD " + (j + 1);
      }
      return null;
    }
    if (p === "SL" && kind === "k") {
      const c = SLK[i];
      return c && G(c.ch, c.cc, "SL") ? cmdName(G(c.ch, c.cc, "SL")) : null;
    }
    return null;
  };
  let SLK = [];
  try {
    SLK = readJSON("v3slk", []) || [];
  } catch (_) {}
  vKmClick = (e) => {
    const b = e.target.closest(".km-k.mpk,.km-k.sl,.km-p.mpk");
    if (!b) return false;
    const i = +b.dataset.i,
      isK = b.classList.contains("km-k"),
      isMPK = b.classList.contains("mpk");
    if (!isK) {
      // pad della MPK: quale pad del drumpad suona
      const m = mpkMap(),
        q = m && m.pads[i];
      pickPad(
        t("fmt.mpkPadName", i + 1),
        q && q.t === "n" ? q : null,
        [[t("live.reLearnThisPad"), () => vKbd.relearn(false, i)]],
        null,
      );
      return true;
    }
    const name = t(isMPK ? "fmt.knobName" : "fmt.slKnobName", i + 1);
    const phys = isMPK ? mpkMap() && mpkMap().knobs[i] : SLK[i];
    const extra = [
      [
        t("live.liveShortcutDefault"),
        () => {
          if (phys) setG(phys.ch, phys.cc, null, isMPK ? "MPK" : "SL");
          toast(name + ": torna alla fila live", 2200);
          refresh();
        },
      ],
    ];
    if (isMPK) extra.push([t("live.reLearnThisKnob"), () => vKbd.relearn(true, i)]);
    pick(name, t("live.whatShouldItDo"), extra, (id) => {
      if (phys) {
        setG(phys.ch, phys.cc, id, isMPK ? "MPK" : "SL");
        toast(name + " → " + cmdName(id) + " ✓", 2500);
        refresh();
        return;
      }
      listen({
        kind: "cc",
        prof: isMPK ? "MPK" : "SL",
        msg: t("fmt.turnOnKeyboard", name.toLowerCase()),
        done: (ch, cc) => {
          if (!isMPK) {
            SLK[i] = { ch, cc };
            try {
              writeJSON("v3slk", SLK);
            } catch (_) {}
          }
          setG(ch, cc, id, isMPK ? "MPK" : "SL");
          toast(name + " → " + cmdName(id) + " ✓", 2500);
        },
      });
    });
    return true;
  };
  // scelta del pad del drumpad per un pad fisico
  function pickPad(title, known, extra, onSet) {
    pick(title, t("live.whichDrumPadShould"), extra, null);
    pk.querySelector("#cpTabs").innerHTML = "";
    pk.querySelector("#cpBody").innerHTML =
      '<div class="lvgrp">' +
      t("live.drumPads") +
      '</div><div class="lvchips">' +
      Array.from(
        { length: 8 },
        (_, j) =>
          '<button class="lvchip" data-pad="' + j + '">PAD ' + (j + 1) + " · " + curProgName(j) + "</button>",
      ).join("") +
      "</div>";
    pk.querySelector("#cpBody").onclick = (e) => {
      const b = e.target.closest("[data-pad]");
      if (!b) return;
      const j = +b.dataset.pad;
      pkClose();
      const set = (ch, note) => {
        drumPrograms.padMidi.forEach((m, x) => {
          if (m && m.ch === ch && m.note === note) drumPrograms.padMidi[x] = null;
        });
        drumPrograms.padMidi[j] = { ch, note };
        saveDrumPrograms();
        renderPad();
        onSet && onSet(ch, note);
        toast(title + " → DRUMPAD " + (j + 1) + " ✓", 2500);
        refresh();
      };
      if (known) set(known.ch, known.note);
      else listen({ kind: "note", prof: onSet ? "ALTRA" : null, msg: t("live.hitThePadOn"), done: set });
    };
  }
  function curProgName(j) {
    try {
      return curProg().pads[j].name || "";
    } catch (_) {
      return "";
    }
  }

  // ---------- TASTIERA 3: scheda nella schermata ? ----------
  const km = document.querySelector(".kbmap .km"),
    leg = km && km.querySelector(".kml");
  const sec = document.createElement("section");
  sec.className = "kms kb3";
  sec.id = "kmK3";
  if (km) km.insertBefore(sec, leg);
  function k3R() {
    if (!km) return;
    const m = model(),
      ins = midiInputs().map((x) => x.name),
      c = K3 && K3.port && ins.includes(K3.port);
    const nm = (K3 && K3.name) || t("ui.keyboard3"),
      rt = vKbd ? vKbd.route() : {};
    let dest = null;
    for (const s of [0, 2, 3]) if (rt[s] === "ALTRA") dest = s;
    const slots = (n, kind) =>
      Array.from({ length: n }, (_, i) => {
        const c = K3 && K3.ctl && K3.ctl[kind + i];
        let lab = "+ LEARN";
        if (c) {
          if (kind === "p") {
            const j = drumPrograms.padMidi.findIndex((x) => x && x.ch === c.ch && x.note === c.note);
            lab = j >= 0 ? "DRUMPAD " + (j + 1) : "—";
          } else lab = cmdName(G(c.ch, c.cc, "ALTRA")) || "—";
        }
        return kind === "p"
          ? '<button class="km-p k3 ' +
              (c ? "own" : "unm") +
              '" data-k="' +
              kind +
              i +
              '"><em>PAD ' +
              (i + 1) +
              "</em><span>" +
              lab +
              "</span></button>"
          : '<button class="km-k k3 ' +
              (kind === "f" ? "fad " : "") +
              (c ? "own" : "unm") +
              '" data-k="' +
              kind +
              i +
              '"><i>' +
              (kind === "f" ? "F" : "") +
              (i + 1) +
              "</i><span>" +
              lab +
              "</span></button>";
      }).join("");
    sec.innerHTML =
      '<div class="kmt"><b>' +
      nm.toUpperCase() +
      '</b><span class="kmc ' +
      (c ? "on" : "") +
      '">' +
      (K3 && K3.port
        ? c
          ? t("keyboards.connected2")
          : t("keyboards.notConnected2")
        : t("live.noPortChosen")) +
      '</span><span class="kma">' +
      t("keyboards.plays") +
      " <b>" +
      (dest != null ? STR[dest] : t("keyboards.visibleInstrument")) +
      "</b></span></div>" +
      '<div class="k3f"><label>' +
      t("live.name") +
      '<input id="k3Name" maxlength="18" value="' +
      ((K3 && K3.name) || "") +
      '" placeholder="' +
      t("live.stageKeyboard") +
      '"></label>' +
      "<label>" +
      t("live.midiPort") +
      '<select id="k3Port"><option value="">' +
      t("live.choose") +
      "</option>" +
      [...new Set([...(K3 && K3.port ? [K3.port] : []), ...ins])]
        .map((n) => "<option" + (K3 && K3.port === n ? " selected" : "") + ">" + n + "</option>")
        .join("") +
      "</select></label>" +
      "<label>" +
      t("live.model") +
      '<select id="k3Model">' +
      MODELS.map(
        (x) =>
          '<option value="' + x.id + '"' + (x.id === m.id ? " selected" : "") + ">" + x.name + "</option>",
      ).join("") +
      "</select></label>" +
      '<span class="k3info">' +
      [
        m.keys && t("fmt.keysCount", m.keys),
        t("fmt.knobsCount", m.k),
        m.f && t("fmt.fadersCount", m.f),
        m.p && t("fmt.padsCount", m.p),
      ]
        .filter(Boolean)
        .join(" · ") +
      '</span><button class="btn" id="k3All">' +
      t("live.mapAll") +
      '</button><button class="btn" id="k3Clr">' +
      t("live.clear") +
      "</button></div>" +
      '<div class="kmb">' +
      (m.p ? '<div class="kmpads">' + slots(Math.min(8, m.p), "p") + "</div>" : "") +
      (m.k
        ? '<div class="kmknobs k3k" style="grid-template-columns:repeat(' +
          Math.min(m.k, 9) +
          ',86px)">' +
          slots(m.k, "k") +
          "</div>"
        : "") +
      (m.f
        ? '<div class="kmknobs k3k" style="grid-template-columns:repeat(' +
          m.f +
          ',72px)">' +
          slots(m.f, "f") +
          "</div>"
        : "") +
      "</div>" +
      (m.keys
        ? '<div class="kmkeys">' + "<i></i>".repeat(Math.round((m.keys * 7) / 12)) + "</div>"
        : '<div style="height:12px"></div>');
    sec.querySelector("#k3Name").onchange = (e) => {
      K3 = K3 || {};
      K3.name = e.target.value.trim();
      saveK3();
      renameRows();
      k3R();
    };
    sec.querySelector("#k3Port").onchange = (e) => {
      K3 = K3 || {};
      K3.port = e.target.value;
      const g = MODELS.find((x) => x.re && x.re.test(K3.port));
      if (g && !K3.model) K3.model = g.id;
      if (!K3.name && K3.port) K3.name = K3.port.split(/[\s:]/)[0].slice(0, 12);
      saveK3();
      renameRows();
      k3R();
    };
    sec.querySelector("#k3Model").onchange = (e) => {
      K3 = K3 || {};
      K3.model = e.target.value;
      saveK3();
      k3R();
    };
    sec.querySelector("#k3All").onclick = () => k3Wizard();
    sec.querySelector("#k3Clr").onclick = () => {
      if (K3 && K3.ctl) {
        Object.values(K3.ctl).forEach((c) => {
          if (c.cc != null) setG(c.ch, c.cc, null, "ALTRA");
        });
        K3.ctl = {};
        saveK3();
      }
      toast(t("fmt.mapCleared", nm), 2200);
      k3R();
    };
  }
  function renameRows() {
    if (!vKbd) return;
    vKbd.rows().forEach((r) => {
      const b = r.querySelector('[data-p="ALTRA"]');
      if (b) b.textContent = vKb3Name() || t("check.otherKeyboard");
    });
    vKbd.refresh();
  }
  function needPort() {
    if (!K3 || !K3.port) {
      toast(t("live.chooseTheKeyboardMidi"), 3000);
      return false;
    }
    return true;
  }
  sec.addEventListener("click", (e) => {
    const b = e.target.closest(".k3[data-k]");
    if (!b || !needPort()) return;
    const key = b.dataset.k,
      kind = key[0],
      i = +key.slice(1);
    k3Slot(kind, i);
  });
  function k3Slot(kind, i, then) {
    const nm = (K3.name || t("ui.keyboard3")).toUpperCase(),
      lab = kind === "p" ? "PAD " + (i + 1) : kind === "f" ? "FADER " + (i + 1) : t("fmt.knobName", i + 1);
    K3.ctl = K3.ctl || {};
    if (kind === "p") {
      const kn = K3.ctl["p" + i];
      pickPad(
        nm + " · " + lab,
        kn || null,
        [
          [
            t("live.remove"),
            () => {
              if (kn) {
                const j = drumPrograms.padMidi.findIndex((x) => x && x.ch === kn.ch && x.note === kn.note);
                if (j >= 0) {
                  drumPrograms.padMidi[j] = null;
                  saveDrumPrograms();
                }
              }
              delete K3.ctl["p" + i];
              saveK3();
              k3R();
            },
          ],
        ],
        (ch, note) => {
          K3.ctl["p" + i] = { ch, note };
          saveK3();
        },
      );
      return;
    }
    const phys = K3.ctl[kind + i];
    pick(
      nm + " · " + lab,
      t("live.whatShouldItDo"),
      [
        [
          t("live.remove"),
          () => {
            if (phys) setG(phys.ch, phys.cc, null, "ALTRA");
            delete K3.ctl[kind + i];
            saveK3();
            k3R();
          },
        ],
      ],
      (id) => {
        if (phys) {
          setG(phys.ch, phys.cc, id, "ALTRA");
          k3R();
          then && then();
          return;
        }
        listen({
          kind: "cc",
          prof: "ALTRA",
          msg: t(kind === "f" ? "fmt.moveFaderOf" : "fmt.moveKnobOf", i + 1, nm),
          done: (ch, cc) => {
            K3.ctl[kind + i] = { ch, cc };
            saveK3();
            setG(ch, cc, id, "ALTRA");
            toast(lab + " → " + cmdName(id) + " ✓", 2200);
            k3R();
            then && then();
          },
        });
      },
    );
  }
  // MAPPA TUTTA: per ogni manopola e fader, in ordine, scegli il comando e muovi il controllo
  function k3Wizard() {
    if (!needPort()) return;
    const m = model(),
      list = [
        ...Array.from({ length: m.k }, (_, i) => ["k", i]),
        ...Array.from({ length: m.f }, (_, i) => ["f", i]),
      ];
    let n = 0;
    const step = () => {
      if (n >= list.length) {
        toast(t("live.mapComplete"), 2500);
        return;
      }
      const [k, i] = list[n++];
      k3Slot(k, i, step);
    };
    step();
  }
  // aggiornamento quando la schermata ? è aperta
  function refresh() {
    if (document.querySelector(".kbmap.show")) k3R();
    if (vKbd) vKbd.refresh();
  }
  setInterval(() => {
    if (document.querySelector(".kbmap.show") && !sec.contains(document.activeElement)) k3R();
  }, 1500);
  // riconoscimento automatico: una tastiera nuova e conosciuta propone la scheda TASTIERA 3
  let hinted = false;
  setInterval(() => {
    if (hinted || !midiAccess || (K3 && K3.port)) return;
    const n = midiInputs()
      .map((x) => x.name)
      .find((n) => MODELS.some((m) => m.re && m.re.test(n)) && !/mpk/i.test(n));
    if (n) {
      hinted = true;
      const m = MODELS.find((m) => m.re && m.re.test(n));
      toast(t("fmt.keyboard3Found", m.name), 5000);
    }
  }, 3000);
  renameRows();
  k3R();
}
