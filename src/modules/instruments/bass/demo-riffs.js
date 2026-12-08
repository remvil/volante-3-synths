// ------------------------------------------------------------------------------------------------
// The 30 demo bass riffs.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../../audio/engine.js";
import { bassInit, bassKey } from "./engine.js";
import { bOct } from "./panel.js";
import { $ } from "../../ui/dom.js";
import { beforeScreenChange } from "../../ui/screens.js";
import { toast } from "../../ui/toast.js";
import { t } from "../../../i18n/index.js";

/** At start: adds the GIRO menu and button with the 30 demo riffs to the bass screen. */
export function init() {
  // ogni battuta = 16 sedicesimi: nota (es. E1, F#2, Bb1), '-' = tiene, '.' = pausa, 'x' = nota stoppata
  const G = [
    [
      "FUNK IN MI",
      98,
      [
        "E1 - . E1 E2 . D2 . B1 . A1 . G1 A1 . B1",
        "E1 - . E1 . E1 G1 . A1 . G#1 A1 D2 . E2 D2",
        "A1 - . A1 A2 . G2 . E2 . D2 . C2 D2 . E2",
        "E1 - . E1 . E1 G1 . G#1 . A1 B1 D2 . B1 .",
      ],
    ],
    [
      "POLIZIESCO IN LA",
      120,
      ["A1 . A1 . A2 . A1 . G1 . G1 . G2 . G1 .", "F1 . F1 . F2 . F1 . E1 . E1 . E2 . G#1 ."],
    ],
    [
      "INSEGUIMENTO",
      132,
      [
        "D1 D1 D2 D1 D1 D2 D1 C2 D1 D1 D2 D1 F1 G1 A1 C2",
        "Bb1 Bb1 Bb2 Bb1 Bb1 Bb2 Bb1 A1 A1 A1 A2 A1 C2 A1 G1 E1",
      ],
    ],
    [
      "DISCO OTTAVE",
      118,
      ["A1 . A2 . A1 . A2 . D1 . D2 . D1 . D2 .", "G1 . G2 . G1 . G2 . E1 . E2 . E1 . E2 ."],
    ],
    [
      "SOUL ANNI 60",
      104,
      ["C2 - . G1 C2 . E2 . F2 - . C2 F1 . A1 .", "G1 - . D2 G1 . B1 . C2 . G1 . A1 . B1 ."],
    ],
    [
      "FUNK SINCOPATO IN SOL",
      100,
      ["G1 - . G1 . . Bb1 . C2 . . C2 Db2 D2 . F1", "G1 - . G2 . F2 . D2 . C2 . Bb1 . G1 F1 ."],
    ],
    ["SLAP", 108, ["E1 . E2 . x E1 E2 . E1 . E2 D2 . B1 x .", "A1 . A2 . x A1 A2 . G1 . G2 F#2 . D2 x ."]],
    [
      "STRADE DI NOTTE",
      96,
      ["C2 - - . . Eb2 F2 . G2 . . Bb1 . C2 . .", "C2 - - . . Eb2 F2 . F#2 G2 . Bb2 G2 . F2 Eb2"],
    ],
    ["GROOVE LENTO", 84, ["D1 - - - . . A1 . C2 - . D2 . . A1 G1", "F1 - - - . . C2 . E1 - . G1 . A1 . ."]],
    [
      "CAMMINATA NOIR",
      90,
      ["A1 . C2 . D2 . E2 . F2 . E2 . D2 . C#2 .", "D2 . F2 . G2 . A2 . Bb1 . A1 . G#1 . E1 ."],
    ],
    [
      "BOSSA DELLA SPIA",
      110,
      ["A1 - . E1 - . A1 - . . E1 - A1 . . .", "D2 - . A1 - . D2 - . . A1 - D2 . . ."],
    ],
    [
      "ROCK ANNI 70",
      126,
      ["E1 . E1 E1 . E1 E1 . G1 . G1 G1 . A1 A1 .", "E1 . E1 E1 . E1 E1 . D2 . D2 C2 . B1 A1 ."],
    ],
    ["REGGAE", 76, [". . A1 - - . E2 . . . C2 . D2 . E2 .", ". . F1 - - . C2 . . . G1 . A1 . C2 ."]],
    ["AFROBEAT", 112, ["D2 . . D2 . . F2 . . G2 . . A2 . G2 F2", "D2 . . D2 . . F2 . . G2 . . C2 . D2 ."]],
    ["SAMBA FUNK", 104, ["G1 . . G1 . G2 . G1 . . G1 . F2 . D2 .", "C2 . . C2 . C2 . C2 . . F1 . F2 . D2 ."]],
    [
      "FUGA IN DO MINORE",
      138,
      [
        "C1 C1 C2 C1 C1 C2 C1 Eb2 C1 C1 C2 C1 G1 G1 Bb1 B1",
        "Ab1 Ab1 Ab2 Ab1 G1 G1 G2 G1 F1 F1 F2 F1 G1 . G2 .",
      ],
    ],
    [
      "DISCO PULITA",
      120,
      ["E1 . E2 . E1 . E2 . A1 . A2 . A1 . A2 .", "F#1 . F#2 . F#1 . F#2 . B1 . B2 . A1 . G#1 ."],
    ],
    [
      "FUNK FANTASMA",
      96,
      ["A1 x x A1 . . A2 . x A1 . G2 . E2 D2 .", "A1 x x A1 . . C2 . x D2 . E2 . G2 E2 ."],
    ],
    [
      "AUTOSTRADA",
      124,
      ["D1 D1 D1 D1 D1 D1 D1 D1 F1 F1 F1 F1 G1 G1 A1 A1", "D1 D1 D1 D1 D1 D1 D1 D1 C1 C1 C1 C1 C2 C2 A1 G1"],
    ],
    [
      "BLUES",
      100,
      ["E1 - . G#1 B1 - . C#2 D2 - . C#2 B1 - . G#1", "A1 - . C#2 E2 - . F#2 G2 - . F#2 E2 - . C#2"],
    ],
    ["NOTTURNO", 70, ["A1 - - - - - - - E1 - - - G1 - - -", "F1 - - - - - - - E1 - - - E2 - - -"]],
    [
      "TENSIONE",
      100,
      ["E1 . F1 . E1 . F1 . E1 . F1 . Bb1 . A1 .", "E1 . F1 . E1 . F1 . E1 . G1 . F1 . E1 ."],
    ],
    ["GIALLO", 92, ["A1 - . E2 A1 - . E2 G1 - . D2 G1 - . D2", "F1 - . C2 F1 - . C2 E1 - . B1 E1 . G#1 ."]],
    [
      "LIBRARY GROOVE",
      102,
      ["D1 - . D2 . A1 . C2 . D2 . F2 . E2 D2 .", "G1 - . G2 . D2 . F2 . G2 . A2 . G2 F2 ."],
    ],
    [
      "FUNK IN FA",
      104,
      ["F1 - . F1 Ab1 . Bb1 . B1 C2 . Eb2 . F2 . Eb2", "F1 - . F1 . . C2 . Eb2 . C2 . Bb1 . Ab1 G1"],
    ],
    [
      "PIZZICATO IN RE",
      100,
      ["D2 . x D2 . C2 . A1 . . C2 . D2 . F2 .", "G1 . x G1 . F2 . D2 . . C2 . A1 . C2 ."],
    ],
    [
      "DISCO MINORE",
      122,
      ["G1 . G2 . F2 . G2 . D2 . G2 . F2 . G2 .", "Eb1 . Eb2 . D2 . Eb2 . Bb1 . Eb2 . D2 . Eb2 ."],
    ],
    [
      "ACIDO",
      124,
      [
        "C1 C1 C2 C1 Eb1 . C1 G1 C1 Bb1 C1 C2 . C1 Eb2 C1",
        "C1 C1 C2 C1 Eb1 . C1 G1 F1 F2 C1 C2 Bb1 G1 F1 Eb1",
      ],
    ],
    ["BALLATA SOUL", 78, ["C2 - - - . . G1 . A1 - - - . . E1 .", "F1 - - - . . C2 . G1 - - - . . D2 ."]],
    [
      "LA RAPINA",
      128,
      ["E1 . E1 E2 . E1 . G1 . E1 A1 . E1 . Bb1 B1", "E1 . E1 E2 . E1 . G1 . E1 A1 . B1 D2 E2 G2"],
    ],
  ];
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const midi = (t) => {
    const m = /^([A-G])(#|b)?(\d)$/.exec(t);
    return m ? 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) : null;
  };
  // traduce ogni giro in eventi [passo, nota, durata, intensità]
  const parse = (bars) =>
    bars.map((b) => {
      const t = b.trim().split(/\s+/),
        ev = [];
      let last = null;
      t.forEach((x, i) => {
        if (x === "-") {
          if (ev.length && ev[ev.length - 1][0] + ev[ev.length - 1][2] === i) ev[ev.length - 1][2]++;
          return;
        }
        if (x === ".") return;
        if (x === "x") {
          if (last != null) ev.push([i, last, 1, 0.3, 1]);
          return;
        }
        const n = midi(x);
        if (n == null) return;
        last = n;
        ev.push([i, n, 1, i % 4 === 0 ? 0.95 : 0.72, 0]);
      });
      return ev;
    });
  const GR = G.map(([n, bpm, b]) => ({ n, bpm, bars: parse(b) }));
  let sel = 0;
  try {
    sel = Math.min(GR.length - 1, +localStorage.getItem("v3giro") || 0);
  } catch (_) {}
  let on = false,
    t0 = 0,
    step = 0,
    timer = null,
    cur = null;
  const wrap = document.createElement("div");
  wrap.className = "giro";
  wrap.innerHTML =
    '<label class="lab" for="bGiroSel">' +
    t("nav.groove") +
    '</label><select id="bGiroSel"></select><button class="btn" id="bGiro">▶ PLAY</button>';
  $("#bStop").insertAdjacentElement("beforebegin", wrap);
  const S = $("#bGiroSel"),
    btn = $("#bGiro");
  GR.forEach((g, i) => {
    const o = document.createElement("option");
    o.value = i;
    o.textContent = String(i + 1).padStart(2, "0") + " · " + g.n + " · " + g.bpm + " BPM";
    S.appendChild(o);
  });
  S.value = sel;
  S.onchange = () => {
    sel = +S.value;
    try {
      localStorage.setItem("v3giro", sel);
    } catch (_) {}
    if (on) {
      off();
      step = 0;
      t0 = performance.now() + 30;
      toast(GR[sel].n + " · " + GR[sel].bpm + " BPM", 1400);
    }
    S.blur();
  };
  const ST = () => (60 / GR[sel].bpm / 4) * 1000;
  function off() {
    if (cur != null) {
      bassKey(cur, false);
      cur = null;
    }
  }
  function tick() {
    if (!on) return;
    const now = performance.now(),
      g = GR[sel],
      st = ST();
    while (t0 + step * st <= now + 5) {
      const bar = g.bars[Math.floor(step / 16) % g.bars.length],
        s = step % 16,
        ev = bar.find((e) => e[0] === s);
      if (ev) {
        off();
        const n = ev[1] + bOct * 12;
        cur = n;
        bassKey(n, true, ev[3]);
        const len = ev[4] ? st * 0.3 : ev[2] * st * (ev[2] > 1 ? 0.88 : 0.55);
        setTimeout(() => {
          if (cur === n) off();
        }, len);
      }
      step++;
    }
    timer = setTimeout(tick, 8);
  }
  function start() {
    initAudio();
    bassInit();
    on = true;
    step = 0;
    t0 = performance.now() + 40;
    btn.textContent = t("nav.stop");
    btn.classList.add("on");
    tick();
  }
  function stop() {
    on = false;
    clearTimeout(timer);
    off();
    btn.textContent = "▶ PLAY";
    btn.classList.remove("on");
  }
  btn.onclick = () => (on ? stop() : start());
  const so = $("#bStop").onclick;
  $("#bStop").onclick = (e) => {
    stop();
    so && so(e);
  };
  beforeScreenChange((s) => {
    if (s !== 3 && on) stop();
  });
}
