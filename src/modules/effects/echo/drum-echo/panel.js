// ------------------------------------------------------------------------------------------------
// DRUM ECHO (TAMBURO) panel, as in the prototype: the drum seen from above with the record head and
// the four heads 72° apart, the head times with their bars, needle VU, head buttons, speed / repeats
// / swell / level, TAP, sliders at the bottom.
//
//   mountDrumPanel(host, ctx)   ctx as in r-echo/panel.js (get, set, def, analyser, tap, register…)
//   returns { refresh() }
// ------------------------------------------------------------------------------------------------

import { headTime, loopGain, repeatsText, describeHeads } from "./engine.js";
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
.fx-drum .fx-row1{grid-template-columns:minmax(0,1.3fr) 200px minmax(0,1fr)}
@media(max-width:980px){.fx-drum .fx-row1{grid-template-columns:minmax(0,1fr) 200px}.fx-drum .fx-main{grid-column:1/-1}}
@media(max-width:620px){.fx-drum .fx-row1{grid-template-columns:minmax(0,1fr)}}
.fx-drum .fx-win [data-h]{cursor:pointer}
.fx-hbox{flex:1;display:flex;flex-direction:column;justify-content:center}
.fx-hbtns{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.fx-hbtns .fx-b{padding:0;font-size:16px}
.fx-hdesc{font-size:13px;color:#dfe8cf;text-align:center;margin:6px 0 0;line-height:1.3}
.fx-drum .fx-main{display:flex;flex-direction:column}
.fx-drum .fx-main .fx-knobs{flex:1;align-content:center;grid-template-columns:repeat(auto-fit,minmax(70px,1fr))}
.fx-drum .fx-sliders{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
`);

const CX = 100,
  CY = 90,
  RH = 66;
const hAng = (k) => ((-90 + 72 * k) * Math.PI) / 180;

/**
 * Builds the TAMBURO dashboard inside host; ctx gives the settings and the MIDI Learn (see the
 * header). Returns { el, refresh }.
 */
export function mountDrumPanel(host, ctx) {
  injectPanelCss();
  const root = document.createElement("section");
  root.className = "fx-k fx-panel fx-drum";
  root.setAttribute("aria-label", t("fx.drum"));
  root.innerHTML = `
  <div class="fx-row1">
    <div>
      <div class="fx-brand"><b>${t("fx.drum")}</b><span>${t("fx.drumSub")}</span></div>
      <div class="fx-win"><svg data-r="drum" viewBox="0 0 440 180" role="img" aria-label="${t("check.drumFromAbove")}"></svg></div>
    </div>
    <div class="fx-mid">
      <div class="fx-vum"><svg data-r="vu" viewBox="0 0 200 112" role="img" aria-label="${t("check.inputVu")}"></svg></div>
      <div class="fx-box fx-hbox">
        <h2>${t("fx.heads")}</h2>
        <div class="fx-hbtns" data-r="hb" role="group" aria-label="${t("check.headsOn")}"></div>
        <p class="fx-hdesc" data-r="hdesc"></p>
      </div>
    </div>
    <div class="fx-box fx-main">
      <h2>${t("fx.drumMain")}</h2>
      <div class="fx-knobs" data-r="main"></div>
      <div class="fx-btns" data-r="btns"></div>
    </div>
  </div>
  <div class="fx-sliders" data-r="sl" aria-label="${t("check.fineAdjustments")}"></div>`;
  host.appendChild(root);
  const $ = (r) => root.querySelector(`[data-r="${r}"]`);
  const get = ctx.get,
    headT = () => headTime(get("speed"));
  const draws = [];

  // ---------- drum ----------
  const drum = $("drum");
  {
    let h =
      '<defs><radialGradient id="fxDrG" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#6b6f76"/><stop offset="1" stop-color="#2a2d31"/></radialGradient></defs>';
    h += `<circle cx="${CX}" cy="${CY}" r="58" fill="#2d2416" stroke="#5b4a2c" stroke-width="2"/>`;
    h += `<g class="rot"><circle cx="${CX}" cy="${CY}" r="58" fill="none" stroke="#a88a52" stroke-width="2" stroke-dasharray="3 9"/>`;
    h += `<circle cx="${CX}" cy="${CY}" r="44" fill="url(#fxDrG)" stroke="#1b1c1f" stroke-width="2"/>`;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      h += `<line x1="${(CX + Math.cos(a) * 14).toFixed(1)}" y1="${(CY + Math.sin(a) * 14).toFixed(1)}" x2="${(CX + Math.cos(a) * 38).toFixed(1)}" y2="${(CY + Math.sin(a) * 38).toFixed(1)}" stroke="#1d1f22" stroke-width="3" stroke-linecap="round"/>`;
    }
    h += `<circle cx="${CX + 30}" cy="${CY}" r="3" fill="#e9e4d4"/></g>`;
    h += `<circle cx="${CX}" cy="${CY}" r="11" fill="#1b1c1f" stroke="#555a61" stroke-width="2"/><circle cx="${CX}" cy="${CY}" r="3" fill="#8b8f96"/>`;
    for (let k = 0; k < 5; k++) {
      const a = hAng(k),
        x = CX + Math.cos(a) * RH,
        y = CY + Math.sin(a) * RH,
        lx = CX + Math.cos(a) * 84,
        ly = CY + Math.sin(a) * 84,
        deg = -90 + 72 * k + 90;
      h += `<g class="hd${k}" ${k ? `data-h="${k}"` : ""}><circle class="gl" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14" fill="#f2b33d" opacity="0"/>`;
      h += `<rect x="${(x - 7).toFixed(1)}" y="${(y - 9).toFixed(1)}" width="14" height="18" rx="2" fill="${k ? "#3a3e44" : "#d8442e"}" stroke="#0008" transform="rotate(${deg} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
      h += `<text class="lb" x="${lx.toFixed(1)}" y="${(ly + 5).toFixed(1)}" text-anchor="middle" font-family="Oswald,sans-serif" font-size="14" fill="#e9e4d4">${k ? k : "R"}</text></g>`;
    }
    h +=
      '<text x="222" y="24" font-family="Oswald,sans-serif" font-size="12" letter-spacing="2" fill="#a9a28f">' +
      t("fx.headDelay") +
      "</text>";
    for (let k = 1; k <= 4; k++) {
      const y = 24 + k * 26;
      h += `<g class="tr${k}" data-h="${k}"><text class="lb" x="222" y="${y + 5}" font-family="Oswald,sans-serif" font-size="14">T${k}</text><text class="ms" x="298" y="${y + 5}" text-anchor="end" font-family="Barlow,sans-serif" font-size="13"></text>`;
      h += `<rect x="308" y="${y - 3}" width="116" height="6" rx="3" fill="#1b1c1f"/><rect class="bar" x="308" y="${y - 3}" width="${(116 * k) / 4}" height="6" rx="3"/></g>`;
    }
    h += '<line x1="222" y1="146" x2="424" y2="146" stroke="#3a3e44"/>';
    h +=
      '<text class="giro" x="222" y="166" font-family="Barlow,sans-serif" font-size="13" fill="#cfc6ad"></text>';
    drum.innerHTML = h;
  }
  function drawDrum() {
    const T = headT();
    for (let k = 1; k <= 4; k++) {
      const on = get("h" + k),
        g = drum.querySelector(".hd" + k),
        r = drum.querySelector(".tr" + k);
      g.querySelector("rect").setAttribute("fill", on ? "#f2b33d" : "#3a3e44");
      g.querySelector(".gl").setAttribute("opacity", on ? 0.22 : 0);
      g.querySelector(".lb").setAttribute("fill", on ? "#e9e4d4" : "#7d7869");
      r.querySelector(".lb").setAttribute("fill", on ? "#e9e4d4" : "#7d7869");
      const t = r.querySelector(".ms");
      t.textContent = ms(T * k);
      t.setAttribute("fill", on ? "#cfc6ad" : "#5f5b50");
      r.querySelector(".bar").setAttribute("fill", on ? "#f2b33d" : "#3a3e44");
    }
    drum.querySelector(".giro").textContent = t("fmt.fxDrumTurn", ms(T * 5));
  }
  drum.addEventListener("click", (e) => {
    const g = e.target.closest("[data-h]");
    if (g) toggleHead(+g.dataset.h);
  });
  draws.push(drawDrum);

  const vu = vuMeter($("vu")),
    rot = drum.querySelector(".rot");
  let ang = 0;
  animate(root, (dt) => {
    ang = (ang + (dt * 72) / headT() / 6) % 360; // 72° every T, drawn six times slower
    rot.setAttribute("transform", `rotate(${ang.toFixed(2)} ${CX} ${CY})`);
    vu.update(ctx.analyser());
  });

  // ---------- heads ----------
  const hb = $("hb");
  for (let k = 1; k <= 4; k++) {
    const b = button(hb, String(k), () => toggleHead(k));
    b.dataset.h = k;
    b.setAttribute("aria-label", t("fmt.drumHead", k));
  }
  function drawHeads() {
    hb.querySelectorAll("[data-h]").forEach((b) => {
      const on = !!get("h" + b.dataset.h);
      b.classList.toggle("on", on);
      b.setAttribute("aria-pressed", on);
    });
    $("hdesc").textContent = describeHeads({ h1: get("h1"), h2: get("h2"), h3: get("h3"), h4: get("h4") });
    drawDrum();
  }
  function toggleHead(k) {
    ctx.set("h" + k, !get("h" + k));
    drawHeads();
  }
  draws.push(drawHeads);

  // ---------- controls ----------
  const main = $("main");
  draws.push(
    knob(main, ctx, "speed", t("fx.speed"), { fmt: (v) => pct(v) + " · " + ms(headT()), after: drawDrum })
      .draw,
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
  draws.push(
    knob(main, ctx, "swell", t("fx.swell"), { fmt: (v) => (v < 0.02 ? t("fx.offLower") : pct(v)) }).draw,
  );
  draws.push(knob(main, ctx, "level", t("fx.level")).draw);
  const btns = $("btns");
  const info = document.createElement("p");
  info.className = "fx-note";
  info.textContent = t("fx.drumTapHint");
  button(btns, t("fx.tap"), () => {
    const d = ctx.tap();
    if (d) {
      info.textContent = t("fmt.fxDrumTapHead1", ms(d));
      refresh();
    }
  });
  btns.appendChild(info);

  const sl = $("sl");
  draws.push(slider(sl, ctx, "drive", t("fx.drive")).draw);
  draws.push(
    slider(sl, ctx, "tone", t("fx.tone"), {
      fmt: (v) => (v < 0.3 ? t("fx.dark") : v < 0.7 ? t("fx.mid") : t("fx.bright")),
    }).draw,
  );
  draws.push(
    slider(sl, ctx, "wobble", t("fx.motorWobble"), { fmt: (v) => (v < 0.02 ? t("fx.stopped") : pct(v)) })
      .draw,
  );
  draws.push(slider(sl, ctx, "width", t("fx.width"), { fmt: (v) => (v < 0.05 ? "mono" : pct(v)) }).draw);

  function refresh() {
    draws.forEach((f) => f());
  }
  refresh();
  return { refresh, el: root };
}
