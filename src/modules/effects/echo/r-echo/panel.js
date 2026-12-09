// ------------------------------------------------------------------------------------------------
// R-ECHO panel: the dashboard designed in the prototype (tape window with moving heads, needle VU,
// compact MODE dial, tempo/repeats/levels box, TAP, BYPASS, 1·2·3 / VINTAGE, sliders at the bottom).
//
//   mountREchoPanel(host, ctx)
//     ctx.get(key) / ctx.set(key, v) / ctx.def(key)   the R-ECHO parameters (see engine.js DEFAULTS)
//     ctx.analyser()                                  AnalyserNode of the engine, or null
//     ctx.tap()                                       one TAP hit: head 1 time in seconds, or null
//     ctx.register / ctx.learning / ctx.arm           optional, for MIDI Learn (see panel-kit.js)
//   returns { refresh() } to redraw after the parameters changed from outside (program, MIDI).
// Interface texts come from t("key") (src/i18n), as everywhere in Volante.
// ------------------------------------------------------------------------------------------------

import { MODES, RATIOS, headTime, loopGain, repeatsText, describeMode } from "./engine.js";
import {
  injectPanelCss,
  addPanelCss,
  knob,
  slider,
  button,
  vuMeter,
  animate,
  pct,
  ms,
} from "../../common/panel-kit.js";
import { t } from "../../../../i18n/index.js";

addPanelCss(`
.fx-recho .fx-row1{grid-template-columns:minmax(0,1.15fr) 200px minmax(0,1.25fr)}
@media(max-width:980px){.fx-recho .fx-row1{grid-template-columns:minmax(0,1fr) 200px}.fx-recho .fx-main{grid-column:1/-1}}
@media(max-width:620px){.fx-recho .fx-row1{grid-template-columns:minmax(0,1fr)}}
.fx-mode{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px}
.fx-dial{width:100px;height:100px;position:relative;touch-action:none;user-select:none}
.fx-dial .fx-kn{position:absolute;left:24px;top:24px;width:52px;height:52px}
.fx-dial .fx-n{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px;border:0;background:none;color:#dfe8cf;font:500 11px Oswald,'Arial Narrow',sans-serif;cursor:pointer;border-radius:50%;padding:0}
.fx-dial .fx-n.on{background:var(--cream);color:var(--green2)}
.fx-mdesc{font-size:13px;text-align:center;line-height:1.3;cursor:help}
.fx-mdesc b{font:500 15px Oswald,'Arial Narrow',sans-serif;letter-spacing:.04em;display:block}
`);

const RX = 116,
  SPAN = 120;

/**
 * Builds the R-ECHO dashboard inside host; ctx gives the settings and the MIDI Learn (see the
 * header). Returns { el, refresh }.
 */
export function mountREchoPanel(host, ctx) {
  injectPanelCss();
  const root = document.createElement("section");
  root.className = "fx-k fx-panel fx-recho";
  root.setAttribute("aria-label", "R-ECHO");
  root.innerHTML = `
  <div class="fx-row1">
    <div>
      <div class="fx-brand"><b>R-ECHO</b><span>${t("fx.rEchoSub")}</span></div>
      <div class="fx-win"><svg data-r="tape" viewBox="0 0 560 204" role="img" aria-label="${t("check.tapeAndHeads")}"></svg></div>
      <div class="fx-box fx-levels" data-r="lev"></div>
    </div>
    <div class="fx-mid">
      <div class="fx-vum"><svg data-r="vu" viewBox="0 0 200 112" role="img" aria-label="${t("check.inputVu")}"></svg></div>
      <div class="fx-box fx-mode">
        <div class="fx-dial" data-r="dial"><div class="fx-kn" tabindex="0" role="slider" aria-label="${t("check.mode")}"></div></div>
        <div class="fx-mdesc" data-r="mdesc"></div>
      </div>
    </div>
    <div class="fx-box fx-main">
      <h2>${t("fx.rEchoMain")}</h2>
      <div class="fx-knobs" data-r="main"></div>
      <div class="fx-btns" data-r="btns"></div>
      <p class="fx-note" data-r="tapInfo">${t("fx.tapHint")}</p>
    </div>
  </div>
  <div class="fx-sliders" data-r="sl" aria-label="${t("check.fineAdjustments")}"></div>`;
  host.appendChild(root);
  const $ = (r) => root.querySelector(`[data-r="${r}"]`);
  const get = ctx.get,
    headT = () => headTime(get("rate"));
  const draws = [];

  // ---------- tape ----------
  const tape = $("tape");
  {
    const head = (k, lab) =>
      `<g data-h="${k}" class="fx-hd"><rect x="-11" y="100" width="22" height="26" rx="3" fill="#3a3e44" stroke="#0008"/><rect x="-8" y="96" width="16" height="6" fill="#8b8f96"/><circle class="gl" cx="0" cy="113" r="17" fill="#f2b33d" opacity="0"/><text class="lb" x="0" y="146" text-anchor="middle" font-family="Oswald,sans-serif" font-size="14">${lab}</text><text class="ms" x="0" y="163" text-anchor="middle" font-family="Barlow,sans-serif" font-size="12"></text></g>`;
    let h =
      '<defs><linearGradient id="fxRxG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5b4a2c"/><stop offset="1" stop-color="#2d2416"/></linearGradient></defs>';
    h +=
      '<rect x="18" y="38" width="524" height="74" rx="37" fill="none" stroke="url(#fxRxG)" stroke-width="10"/>';
    h +=
      '<rect class="tp" x="18" y="38" width="524" height="74" rx="37" fill="none" stroke="#a88a52" stroke-width="2" stroke-dasharray="3 9"/>';
    h +=
      '<circle cx="58" cy="75" r="20" fill="#2a2d31" stroke="#555a61" stroke-width="2"/><circle cx="502" cy="75" r="14" fill="#2a2d31" stroke="#555a61" stroke-width="2"/>';
    for (let k = 1; k <= 3; k++)
      h += `<rect x="${RX + SPAN * k - 12}" y="99" width="24" height="28" rx="3" fill="none" stroke="#6c7076" stroke-dasharray="3 3"/>`;
    h += `<path d="M${RX} 132 H${RX + SPAN * 3}" stroke="#3a3e44"/>`;
    h += `<g transform="translate(84 0)"><rect x="-11" y="100" width="22" height="26" rx="3" fill="#6c7076" stroke="#0008"/><text x="0" y="146" text-anchor="middle" font-family="Oswald,sans-serif" font-size="14" fill="#e9e4d4">C</text></g>`;
    h += `<g transform="translate(${RX} 0)"><rect x="-11" y="100" width="22" height="26" rx="3" fill="#d8442e" stroke="#0008"/><text x="0" y="146" text-anchor="middle" font-family="Oswald,sans-serif" font-size="14" fill="#e9e4d4">R</text></g>`;
    h += head(1, "T1") + head(2, "T2") + head(3, "T3");
    let coil = "";
    for (let i = 0; i < 18; i++) coil += `${i ? "L" : "M"}${170 + i * 12} ${i % 2 ? 190 : 180}`;
    h += `<text class="spT" x="96" y="191" font-family="Oswald,sans-serif" font-size="14">${t("fx.spring")}</text><path class="spC" d="${coil}" fill="none" stroke-width="2"/>`;
    tape.innerHTML = h;
  }
  function drawTape() {
    const r = RATIOS[get("ratio")] || RATIOS.reg,
      m = MODES[get("mode")],
      T = headT();
    [0, 1, 2].forEach((i) => {
      const g = tape.querySelector(`[data-h="${i + 1}"]`),
        on = m[i];
      g.style.transform = `translateX(${RX + SPAN * r[i]}px)`;
      g.querySelector("rect").setAttribute("fill", on ? "#f2b33d" : "#3a3e44");
      g.querySelector(".gl").setAttribute("opacity", on ? 0.2 : 0);
      g.querySelector(".lb").setAttribute("fill", on ? "#e9e4d4" : "#7d7869");
      const t = g.querySelector(".ms");
      t.textContent = ms(T * r[i]);
      t.setAttribute("fill", on ? "#cfc6ad" : "#5f5b50");
    });
    const sp = m[3];
    tape.querySelector(".spT").setAttribute("fill", sp ? "#e9e4d4" : "#7d7869");
    tape.querySelector(".spC").setAttribute("stroke", sp ? "#f2b33d" : "#3a3e44");
  }
  draws.push(drawTape);

  // ---------- VU and tape motion ----------
  const vu = vuMeter($("vu")),
    tp = tape.querySelector(".tp");
  let dash = 0;
  animate(root, (dt) => {
    dash -= (dt * 16) / headT();
    tp.setAttribute("stroke-dashoffset", dash.toFixed(1));
    vu.update(ctx.analyser());
  });

  // ---------- mode dial ----------
  const dial = $("dial"),
    dk = dial.querySelector(".fx-kn");
  for (let i = 1; i <= 12; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fx-n";
    b.textContent = i;
    b.dataset.m = i;
    const a = ((-150 + (i - 1) * (300 / 11)) * Math.PI) / 180;
    b.style.transform = `translate(${Math.sin(a) * 40}px,${-Math.cos(a) * 40}px)`;
    b.setAttribute("aria-label", t("fmt.modeN", i));
    b.onclick = () => setMode(i);
    dial.appendChild(b);
  }
  function drawMode() {
    const m = get("mode");
    dk.style.setProperty("--a", -150 + (m - 1) * (300 / 11) + "deg");
    dk.setAttribute("aria-valuenow", m);
    dial.querySelectorAll(".fx-n").forEach((b) => b.classList.toggle("on", +b.dataset.m === m));
    const md = $("mdesc");
    md.innerHTML = "<b>" + t("fmt.fxModeN", m) + "</b>";
    md.title = t("fmt.modeDescribed", m, describeMode(m));
    md.setAttribute("aria-label", md.title);
  }
  function setMode(m) {
    ctx.set("mode", Math.min(12, Math.max(1, m)));
    drawMode();
    drawTape();
  }
  draws.push(drawMode);
  // the dial is learnable as a knob from 1 to 12
  const modeId = ctx.register
    ? ctx.register(t("fx.mode"), {
        label: t("fx.mode"),
        min: 1,
        max: 12,
        step: 1,
        def: ctx.def("mode"),
        get: () => get("mode"),
        set: (v) => setMode(Math.round(v)),
        fmt: (v) => v + " · " + describeMode(v),
        render: () => (drawMode(), drawTape()),
        el: dial,
      })
    : null;
  if (modeId) dial.dataset.kid = modeId;
  let my0, mv0;
  dk.addEventListener("pointerdown", (e) => {
    if (modeId && ctx.learning && ctx.learning()) {
      e.preventDefault();
      ctx.arm(modeId);
      return;
    }
    dk.setPointerCapture(e.pointerId);
    my0 = e.clientY;
    mv0 = get("mode");
  });
  dk.addEventListener("pointermove", (e) => {
    if (!dk.hasPointerCapture(e.pointerId)) return;
    const m = Math.round(mv0 + (my0 - e.clientY) / 18);
    if (m !== get("mode")) setMode(m);
  });
  dk.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowRight") (setMode(get("mode") + 1), e.preventDefault());
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") (setMode(get("mode") - 1), e.preventDefault());
  });

  // ---------- levels, tempo and repeats ----------
  const db = (v) => (v <= 0 ? "-∞ dB" : (v >= 0.5 ? "+" : "") + (20 * Math.log10(v * 2)).toFixed(1) + " dB");
  draws.push(knob($("lev"), ctx, "inLvl", t("fx.input"), { fmt: db }).draw);
  draws.push(knob($("lev"), ctx, "outLvl", t("synth.output"), { fmt: (v) => db(v * 0.625) }).draw);
  const main = $("main");
  draws.push(
    knob(main, ctx, "rate", t("fx.speed"), {
      fmt: (v) => t("fmt.fxTapeSpeed", pct(v), ms(headT())),
      after: drawTape,
    }).draw,
  );
  const rep = knob(main, ctx, "repeat", t("fx.repeats"), {
    fmt: (v) => repeatsText(v),
    after: () => drawFb(),
  });
  const fb = document.createElement("output");
  fb.style.color = "#a8c08c";
  fb.style.fontSize = "12px";
  rep.out.insertAdjacentElement("afterend", fb);
  const drawFb = () => (fb.textContent = "feedback " + pct(loopGain(get("repeat")) / 1.15));
  draws.push(rep.draw, drawFb);
  draws.push(knob(main, ctx, "echo", t("fx.echoLevel")).draw);
  draws.push(knob(main, ctx, "spring", t("pad.reverb")).draw);

  // ---------- TAP, BYPASS, spacing ----------
  const btns = $("btns");
  button(btns, t("fx.tap"), () => {
    const d = ctx.tap();
    if (d) {
      $("tapInfo").textContent = t("fmt.fxTapHead1", ms(d));
      refresh();
    }
  });
  const byp = button(btns, t("fx.bypass"), () => (ctx.set("bypass", !get("bypass")), drawBtns()), "red");
  const seg = document.createElement("span");
  seg.className = "fx-seg";
  seg.setAttribute("role", "group");
  seg.setAttribute("aria-label", t("check.headDistance"));
  btns.appendChild(seg);
  const r1 = button(seg, "1·2·3", () => (ctx.set("ratio", "reg"), drawBtns(), drawTape()));
  const r2 = button(seg, t("fx.vintage"), () => (ctx.set("ratio", "old"), drawBtns(), drawTape()));
  function drawBtns() {
    byp.classList.toggle("on", !!get("bypass"));
    byp.setAttribute("aria-pressed", !!get("bypass"));
    r1.classList.toggle("on", get("ratio") !== "old");
    r2.classList.toggle("on", get("ratio") === "old");
  }
  draws.push(drawBtns);

  // ---------- sliders ----------
  const sl = $("sl"),
    eq = (v) => (v >= 0.5 ? "+" : "") + Math.round((v - 0.5) * 24) + " dB";
  draws.push(slider(sl, ctx, "drive", t("fx.drive")).draw);
  draws.push(slider(sl, ctx, "wow", t("fx.wowFlutter")).draw);
  draws.push(slider(sl, ctx, "width", t("fx.echoWidth"), { fmt: (v) => (v < 0.05 ? "mono" : pct(v)) }).draw);
  draws.push(slider(sl, ctx, "sat", t("fx.saturation")).draw);
  draws.push(slider(sl, ctx, "bass", t("fx.eqBass"), { fmt: eq }).draw);
  draws.push(slider(sl, ctx, "treble", t("fx.eqTreble"), { fmt: eq }).draw);
  draws.push(
    slider(sl, ctx, "wear", t("fx.tapeWear"), {
      fmt: (v) => (v < 0.2 ? t("fx.tapeNew") : v < 0.6 ? t("fx.tapeUsed") : t("fx.tapeWorn")),
    }).draw,
  );
  draws.push(slider(sl, ctx, "hiss", t("fx.hiss")).draw);

  function refresh() {
    draws.forEach((f) => f());
  }
  refresh();
  return { refresh, el: root };
}
