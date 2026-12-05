// ===== V2.4.0 · vista Mac: fila live, pannello senza schede, corde del basso =====
// ------------------------------------------------------------------------------------------------
// V2.4.0. Vista per schermi larghi: fila di controlli live, pannello senza schede, corde del basso.
//
// Usa da altri file:
//   ../moduli/componenti/manopola.js: knob.
//   core/05-interfaccia.js: $, knobRegistry.
//   core/06-drumpad.js: currentScreen, polyEl, setScreen.
//   core/08-midi.js: DEFAULT_CC_SYNTH, midiMap, screenOfControl.
//   core/09-poli8.js: DEFAULT_CC_POLY, renderPolyPrograms.
//   core/11-basso.js: bassKey, bassNotesDown.
//
// Cambia variabili o sostituisce funzioni di altri file: bassKey, screenOfControl, setScreen.
// ------------------------------------------------------------------------------------------------
(function () {
  const deskQ = () => innerWidth >= 1000 && innerHeight >= 520 && !matchMedia("(pointer:coarse)").matches;
  const isD = () => document.body.classList.contains("desk");
  const oldIdS = screenOfControl;
  screenOfControl = (id) => {
    const p = (id || "").split(":")[0];
    return p === "mlive" ? 0 : p === "ylive" ? 2 : old(id);
  };
  function old(id) {
    return oldIdS(id);
  }
  const LR = { 0: [], 2: [] };
  function liveRow(after, scr, DEF, idp) {
    const sec = document.createElement("section");
    sec.className = "live";
    sec.innerHTML =
      '<div class="lvh"><b>SHORTCUT LIVE</b><span>= manopole 1–8 della tastiera</span></div><div class="lvk" id="' +
      idp +
      '"></div>';
    after.insertAdjacentElement("afterend", sec);
    const box = sec.querySelector(".lvk");
    for (let i = 0; i < 8; i++) {
      const cc = 21 + i,
        id = midiMap[scr + "|1:" + cc] || DEF[cc],
        t = knobRegistry[id];
      const cell = document.createElement("div");
      cell.className = "lvc";
      cell.innerHTML = "<i>" + (i + 1) + "</i>";
      box.appendChild(cell);
      if (!t) {
        cell.classList.add("free");
        cell.insertAdjacentHTML("beforeend", '<div class="lvfree">LIBERA</div>');
        continue;
      }
      const LBL = {
        "poB:Freq": "Freq B",
        "poA:PW": "PW A",
        "plfo:Velocità": "LFO vel.",
        "ppm:Inv. filtro": "Poly-Mod",
        "pvoice:Glide": "Glide",
      };
      const o = Object.assign({}, t.o, {
        label: LBL[id.split(":").slice(0, 2).join(":")] || t.o.label,
        after: () => {
          t.o.after && t.o.after();
          t.render();
        },
      });
      LR[scr].push(knob(cell, o));
    }
  }
  liveRow($("#presets"), 0, DEFAULT_CC_SYNTH, "mlive");
  liveRow(document.querySelector("#polyScreen .ytabs"), 2, DEFAULT_CC_POLY, "ylive");
  setInterval(() => {
    if (!isD() || document.hidden) return;
    (LR[currentScreen] || []).forEach((r) => r());
  }, 120);
  // banchi del Poli 8 sulla vista Mac
  const yb = document.createElement("button");
  yb.className = "btn";
  yb.id = "yBanks";
  yb.textContent = "BANCHI";
  $("#ytabs").insertAdjacentElement("afterend", yb);
  const showProg = (on) => {
    polyEl.classList.toggle("showprog", on);
    yb.classList.toggle("on", on);
    if (on) renderPolyPrograms();
    fitAll();
  };
  yb.onclick = () => showProg(!polyEl.classList.contains("showprog"));
  const lcdOld = $("#ylcd").onclick;
  $("#ylcd").onclick = (e) => {
    if (isD()) showProg(!polyEl.classList.contains("showprog"));
    else lcdOld && lcdOld(e);
  };
  // adatta il pannello all'altezza della finestra
  function fit(box, items, hz) {
    items.forEach((e) => (e.style.zoom = ""));
    if (!isD()) return;
    const ok = (z) => {
      items.forEach((e) => (e.style.zoom = z));
      return (
        box.scrollHeight <= box.clientHeight + 1 &&
        (!hz || items.every((e) => e.scrollWidth <= e.clientWidth + 2))
      );
    };
    for (let z = 1; z > 0.4; z -= 0.025) if (ok(z)) return;
    ok(0.4);
  }
  function fitAll() {
    fit($("#panel"), [...document.querySelectorAll("#panel>.mod")]);
    const yp = $("#ypanel");
    if (polyEl.classList.contains("showprog"))
      [...yp.querySelectorAll(".ygrp")].forEach((e) => (e.style.zoom = ""));
    else fit(yp, [...yp.querySelectorAll(".ygrp,.y8prog")], true);
  }
  window.fitAll = fitAll;
  // corde del basso
  const fig = document.createElement("figure");
  fig.className = "fret";
  const SP = (1400 - 48) / 15,
    STR = [
      [43, "SOL", 16],
      [38, "RE", 38],
      [33, "LA", 60],
      [28, "MI", 82],
    ];
  let g =
    '<svg viewBox="0 0 1400 96" role="img" aria-label="Corde del basso: il punto acceso indica corda e tasto della nota suonata"><rect x="48" y="6" width="1352" height="86" rx="3" fill="#2a1c12"/><line x1="48" y1="6" x2="48" y2="92" stroke="#e8dcc8" stroke-width="5"/>';
  for (let f = 1; f <= 15; f++)
    g +=
      '<line x1="' +
      (48 + f * SP) +
      '" y1="6" x2="' +
      (48 + f * SP) +
      '" y2="92" stroke="#6b5640" stroke-width="2"/>';
  [3, 5, 7, 9, 15].forEach(
    (f) => (g += '<circle cx="' + (48 + (f - 0.5) * SP) + '" cy="49" r="4" fill="#5a4838"/>'),
  );
  g +=
    '<circle cx="' +
    (48 + 11.5 * SP) +
    '" cy="27" r="4" fill="#5a4838"/><circle cx="' +
    (48 + 11.5 * SP) +
    '" cy="71" r="4" fill="#5a4838"/>';
  STR.forEach(([n, l, y], i) => {
    g +=
      '<line x1="48" y1="' +
      y +
      '" x2="1400" y2="' +
      y +
      '" stroke="#d9d2c4" stroke-width="' +
      (1.4 + i * 0.5) +
      '"/><text x="14" y="' +
      (y + 4) +
      '" fill="#d9ccb8" font-size="11" font-family="Oswald,sans-serif" text-anchor="middle">' +
      l +
      "</text>";
  });
  g +=
    '<g id="fdot" style="display:none"><circle r="11" fill="#ff8a3a" opacity=".35"/><circle r="7" fill="#ff9b4a"/></g></svg><figcaption id="fcap"></figcaption>';
  fig.innerHTML = g;
  $("#bpresets").insertAdjacentElement("afterend", fig);
  const IT = ["DO", "DO#", "RE", "RE#", "MI", "FA", "FA#", "SOL", "SOL#", "LA", "LA#", "SI"];
  const itN = (n) => IT[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);
  function fretR() {
    const dot = $("#fdot"),
      cap = $("#fcap");
    if (!dot) return;
    const n = bassNotesDown.length ? bassNotesDown[bassNotesDown.length - 1] : null;
    if (n == null) {
      dot.style.display = "none";
      cap.textContent = "";
      return;
    }
    let best = null;
    STR.forEach(([o, l, y]) => {
      const f = n - o;
      if (f >= 0 && f <= 15 && (!best || f < best.f)) best = { f, l, y };
    });
    if (!best) {
      dot.style.display = "none";
      cap.textContent =
        "STAI SUONANDO: " + itN(n) + (n < 28 ? " · sotto il MI basso" : " · oltre il tasto 15");
      return;
    }
    const x = best.f ? 48 + (best.f - 0.5) * SP : 36;
    dot.setAttribute("transform", "translate(" + x + " " + best.y + ")");
    dot.style.display = "";
    cap.textContent =
      "STAI SUONANDO: " + itN(n) + " · corda " + best.l + (best.f ? ", tasto " + best.f : ", a vuoto");
  }
  const bk0 = bassKey;
  bassKey = function (n, on, vel) {
    bk0(n, on, vel);
    fretR();
  };
  // attiva / disattiva la vista Mac
  function deskSet() {
    document.body.classList.toggle("desk", deskQ());
    if (!isD()) polyEl.classList.remove("showprog");
    requestAnimationFrame(fitAll);
  }
  addEventListener("resize", deskSet);
  deskSet();
  const ss = setScreen;
  setScreen = function (s) {
    ss(s);
    setTimeout(fitAll, 40);
  };
  setTimeout(fitAll, 600);
  document.fonts && document.fonts.ready.then(fitAll);
})();
