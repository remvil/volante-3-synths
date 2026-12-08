// ------------------------------------------------------------------------------------------------
// ENSEMBLE panel, as in the prototype: on the left the rotor of the three LFOs 120° apart and the
// delay of the three lines over the last seconds; MODE box (I / II / I+II); depth, speed, level;
// sliders at the bottom.
//
//   mountEnsemblePanel(host, ctx, opts)
//     ctx as in r-echo/panel.js (get, set, def, analyser, register…), keys of ensemble DEFAULTS
//     opts.power: { get(), set(on) }   adds an ON/OFF button (in Volante the ensemble can be off)
//     opts.sends: true                 adds the box "MANDATE AGLI ECHI" with ctx keys send1 and send2
//     opts.title: subtitle next to the name (for example the instrument)
//   returns { refresh() }
// ------------------------------------------------------------------------------------------------

import { MODES, PHASES, lfoHz, sweep, toneHz, describeMode } from "./engine.js";
import { injectPanelCss, addPanelCss, knob, slider, button, animate, pct } from "../../common/panel-kit.js";
import { t } from "../../../../i18n/index.js";

addPanelCss(`
.fx-ens .fx-row1{grid-template-columns:minmax(0,1.35fr) 190px minmax(0,1fr)}
@media(max-width:980px){.fx-ens .fx-row1{grid-template-columns:minmax(0,1fr) 190px}.fx-ens .fx-main{grid-column:1/-1}}
@media(max-width:620px){.fx-ens .fx-row1{grid-template-columns:minmax(0,1fr)}}
.fx-col1{display:flex;flex-direction:column}.fx-col1 .fx-win{flex:1;display:flex;align-items:center}
.fx-emode{flex:1;display:flex;flex-direction:column;gap:6px}
.fx-emode .fx-b{width:100%;min-height:34px;display:flex;justify-content:space-between;align-items:center;gap:8px;text-align:left}
.fx-emode .fx-b small{font:400 12px Barlow,sans-serif;letter-spacing:0;color:inherit;opacity:.8}
.fx-emode .fx-mdesc2{font-size:12px;line-height:1.3;color:#dfe8cf;margin:auto 0 0}
.fx-ens .fx-main .fx-note{color:#dfe8cf;margin-top:10px}
.fx-sends{margin-top:10px;background:var(--green2)}
.fx-off .fx-win,.fx-off .fx-main .fx-knobs,.fx-off .fx-sliders{opacity:.45}
`);

const CX = 74,
  CY = 75,
  R = 50,
  X0 = 170,
  X1 = 548,
  LANE = [32, 75, 118],
  N = 190,
  PAN = [t("fx.panLeft"), "C", t("fx.panRight")];

/**
 * Builds the ENSEMBLE dashboard inside host; opts.title changes the title, opts.power adds the
 * on/off switch, opts.sends the ECO 1 and ECO 2 sends. Returns { el, refresh }.
 */
export function mountEnsemblePanel(host, ctx, opts = {}) {
  injectPanelCss();
  const root = document.createElement("section");
  root.className = "fx-k fx-panel fx-ens";
  root.setAttribute("aria-label", t("fx.ensemble"));
  root.innerHTML = `
  <div class="fx-row1">
    <div class="fx-col1">
      <div class="fx-brand"><b>${t("fx.ensemble")}</b><span data-r="sub">${t("fx.ensSub")}</span></div>
      <div class="fx-win"><svg data-r="lines" viewBox="0 0 560 150" role="img" aria-label="${t("check.ensembleLfos")}"></svg></div>
    </div>
    <div class="fx-mid">
      <div class="fx-box fx-emode" data-r="mode" role="group" aria-label="${t("check.mode")}">
        <h2>${t("fx.mode")}</h2>
        <p class="fx-mdesc2" data-r="mdesc"></p>
      </div>
    </div>
    <div class="fx-box fx-main">
      <h2>${t("fx.ensMain")}</h2>
      <div class="fx-knobs" data-r="main"></div>
      <p class="fx-note" data-r="hz"></p>
    </div>
  </div>
  <div class="fx-sliders" data-r="sl" aria-label="${t("check.fineAdjustments")}"></div>`;
  host.appendChild(root);
  const $ = (r) => root.querySelector(`[data-r="${r}"]`);
  const get = ctx.get,
    draws = [];
  if (opts.title) $("sub").textContent = opts.title;

  // ---------- rotor and lines ----------
  const svg = $("lines"),
    HIST = [[], [], []];
  {
    let h = `<circle cx="${CX}" cy="${CY}" r="${R}" fill="none" stroke="#3a3e44" stroke-width="2"/>`;
    h += `<circle cx="${CX}" cy="${CY}" r="${R - 14}" fill="none" stroke="#26292d" stroke-dasharray="2 5"/>`;
    h += `<circle cx="${CX}" cy="${CY}" r="4" fill="#6c7076"/>`;
    [0, 1, 2].forEach((i) => {
      h += `<line class="sp${i}" x1="${CX}" y1="${CY}" x2="${CX}" y2="${CY}" stroke="#a88a52" stroke-width="1.5" opacity=".6"/><circle class="dt${i}" r="7" fill="#f2b33d" stroke="#0008"/><text class="dn${i}" font-family="Oswald,sans-serif" font-size="11" fill="#1b1407" text-anchor="middle">${i + 1}</text>`;
    });
    h += `<path d="M${X0 - 14} 8 V142" stroke="#26292d"/>`;
    LANE.forEach((y, i) => {
      h += `<path d="M${X0} ${y} H${X1}" stroke="#26292d" stroke-dasharray="2 4"/>`;
      h += `<text x="${X0 - 6}" y="${y + 4}" font-family="Oswald,sans-serif" font-size="12" fill="#7d7869" text-anchor="end">${i + 1}</text>`;
      h += `<polyline class="tr${i}" fill="none" stroke="#f2b33d" stroke-width="2" stroke-linejoin="round"/>`;
      h += `<text class="lm${i}" x="${X1}" y="${y - 8}" font-family="Barlow,sans-serif" font-size="11" fill="#cfc6ad" text-anchor="end"></text>`;
    });
    svg.innerHTML = h;
  }
  const q = (c) => svg.querySelector("." + c);
  let phS = 0,
    phF = 0,
    lvl = 0,
    meter = null;
  animate(root, (dt) => {
    const hz = lfoHz(get("rate")),
      sw = sweep(get("depth"), get("mode"));
    if (!HIST[0].length)
      for (let j = N; j > 0; j--)
        [0, 1, 2].forEach((i) => {
          const ph = (PHASES[i] * Math.PI) / 180;
          HIST[i].push(
            0.01 +
              sw.slow * Math.sin((-2 * Math.PI * hz.slow * j) / 60 + ph) +
              sw.fast * Math.sin((-2 * Math.PI * hz.fast * j) / 60 + ph),
          );
        });
    phS += 2 * Math.PI * hz.slow * dt;
    phF += 2 * Math.PI * hz.fast * dt;
    // line light: follows the output level, so you can see when the effect is working
    let target = 0;
    const an = ctx.analyser();
    if (an) {
      if (!meter || meter.length !== an.fftSize) meter = new Float32Array(an.fftSize);
      an.getFloatTimeDomainData(meter);
      let s = 0;
      for (const x of meter) s += x * x;
      target = Math.min(1, Math.sqrt(s / meter.length) * 6);
    }
    lvl += (target - lvl) * 0.15;
    const op = (0.45 + 0.55 * lvl).toFixed(2),
      fastOn = (MODES[get("mode")] || [0, 0])[1];
    [0, 1, 2].forEach((i) => {
      const ph = (PHASES[i] * Math.PI) / 180,
        s = Math.sin(phS + ph),
        f = Math.sin(phF + ph);
      const v = 0.01 + sw.slow * s + sw.fast * f;
      HIST[i].push(v);
      if (HIST[i].length > N) HIST[i].shift();
      const a = phS + ph,
        r = R - 7 + (sw.fast / 0.00035) * 4 * f * (fastOn ? 1 : 0),
        x = CX + r * Math.cos(a - Math.PI / 2),
        y = CY + r * Math.sin(a - Math.PI / 2);
      const d = q("dt" + i);
      d.setAttribute("cx", x.toFixed(1));
      d.setAttribute("cy", y.toFixed(1));
      const n = q("dn" + i);
      n.setAttribute("x", x.toFixed(1));
      n.setAttribute("y", (y + 4).toFixed(1));
      const sp = q("sp" + i);
      sp.setAttribute("x2", x.toFixed(1));
      sp.setAttribute("y2", y.toFixed(1));
      let pts = "";
      const H = HIST[i],
        k = (X1 - X0) / (N - 1),
        off = N - H.length;
      for (let j = 0; j < H.length; j++)
        pts += (X0 + (j + off) * k).toFixed(1) + "," + (LANE[i] - (H[j] - 0.01) * 4400).toFixed(1) + " ";
      const tr = q("tr" + i);
      tr.setAttribute("points", pts);
      tr.setAttribute("opacity", op);
      q("lm" + i).textContent =
        (v * 1000).toFixed(1).replace(".", ",") + " ms · " + (get("width") < 0.05 ? "C" : PAN[i]);
    });
  });

  // ---------- mode (and ON/OFF) ----------
  const box = $("mode"),
    desc = $("mdesc");
  let pw = null;
  if (opts.power) {
    pw = button(box, t("fx.on"), () => (opts.power.set(!opts.power.get()), drawMode()));
    pw.classList.add("red");
    box.insertBefore(pw, box.children[1]);
  }
  const modeBtns = [
    ["I", t("fx.slow")],
    ["II", t("fx.fast")],
    ["I+II", t("fx.together")],
  ].map(([m, s]) => {
    const b = button(box, "", () => {
      ctx.set("mode", m);
      if (opts.power && !opts.power.get()) opts.power.set(true);
      drawMode();
    });
    b.innerHTML = m + " <small>" + s + "</small>";
    b.dataset.m = m;
    box.insertBefore(b, desc);
    return b;
  });
  function drawMode() {
    const on = !opts.power || opts.power.get();
    if (pw) {
      pw.classList.toggle("on", on);
      pw.textContent = on ? t("fx.on") : t("fx.off");
      pw.setAttribute("aria-pressed", on);
    }
    root.classList.toggle("fx-off", !on);
    modeBtns.forEach((b) => {
      const sel = on && b.dataset.m === get("mode");
      b.classList.toggle("on", sel);
      b.setAttribute("aria-pressed", sel);
    });
    desc.textContent = on ? describeMode(get("mode")) : t("fx.ensOff");
    drawHz();
  }
  const hzT = (v) => v.toFixed(v < 1 ? 2 : 1).replace(".", ",") + " Hz";
  function drawHz() {
    const hz = lfoHz(get("rate")),
      m = MODES[get("mode")] || [0, 0];
    const off = (on, s) => (on ? s : t("fmt.offParen", s));
    $("hz").textContent = t("fmt.fxLfo", off(m[0], hzT(hz.slow)), off(m[1], hzT(hz.fast)));
  }
  draws.push(drawMode);

  // ---------- controls ----------
  const main = $("main");
  const db = (v) =>
    v <= 0 ? "-∞ dB" : (v >= 0.8 ? "+" : "") + (20 * Math.log10(v * 1.25)).toFixed(1) + " dB";
  draws.push(
    knob(main, ctx, "depth", t("fx.depth"), {
      fmt: (v) => pct(v) + " · ±" + (v * 4).toFixed(1).replace(".", ",") + " ms",
    }).draw,
  );
  draws.push(
    knob(main, ctx, "rate", t("fx.speed"), {
      fmt: (v) =>
        "×" +
        Math.pow(2, (v - 0.5) * 1.5)
          .toFixed(2)
          .replace(".", ","),
      after: drawHz,
    }).draw,
  );
  draws.push(knob(main, ctx, "level", t("fx.level"), { fmt: db }).draw);
  if (opts.sends) {
    const sb = document.createElement("div");
    sb.className = "fx-box fx-sends";
    sb.innerHTML = "<h2>" + t("fx.sends") + '</h2><div class="fx-knobs" data-r="sends"></div>';
    main.parentElement.appendChild(sb);
    const sk = sb.querySelector(".fx-knobs");
    draws.push(knob(sk, ctx, "send1", t("fx.send1"), { def: 0 }).draw);
    draws.push(knob(sk, ctx, "send2", t("fx.send2"), { def: 0 }).draw);
  }
  const sl = $("sl");
  draws.push(
    slider(sl, ctx, "width", t("fx.stereoWidth"), { fmt: (v) => (v < 0.05 ? "mono" : pct(v)) }).draw,
  );
  draws.push(
    slider(sl, ctx, "tone", t("fx.tone"), {
      fmt: (v) => (toneHz(v) / 1000).toFixed(1).replace(".", ",") + " kHz",
    }).draw,
  );
  draws.push(
    slider(sl, ctx, "noise", t("fx.hiss"), { fmt: (v) => (v < 0.02 ? t("fx.offLower") : pct(v)) }).draw,
  );

  function refresh() {
    draws.forEach((f) => f());
  }
  refresh();
  return { refresh, el: root };
}
