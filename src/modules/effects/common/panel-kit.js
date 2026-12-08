// ------------------------------------------------------------------------------------------------
// Panel kit: the look of the effect panels, as designed in the prototypes (dark metal, green boxes,
// cream labels, amber heads, needle VU meter, horizontal sliders at the bottom).
//
// Every class starts with "fx-", so the panels can live inside Volante without mixing with its CSS.
// The controls are generic: each panel passes a `ctx` with
//   get(key) / set(key, value)      read and write a parameter
//   def(key)                        default value (double click)
//   register(label, ctl)            optional: make the control learnable (MIDI Learn); returns an id
//   learning() / arm(id)            optional: when learning, a click arms the control instead
// ------------------------------------------------------------------------------------------------

const CSS = `
.fx-k{--bg:#141517;--metal:#1d1f22;--metal2:#26292d;--edge:#3a3e44;--green:#335b1e;--green2:#27461a;--cream:#e9e4d4;--dim:#a9a28f;--amber:#f2b33d;--red:#d8442e;color:var(--cream);font:15px/1.45 Barlow,system-ui,sans-serif}
.fx-k *{box-sizing:border-box;min-width:0}
.fx-panel{background:linear-gradient(180deg,var(--metal2),var(--metal));border:1px solid var(--edge);border-radius:10px;padding:14px;box-shadow:inset 0 1px 0 #ffffff14}
.fx-brand{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin:0 0 8px}
.fx-brand b{font:600 24px/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;white-space:nowrap;color:var(--cream)}
.fx-brand span{color:var(--dim);font-size:14px}
.fx-row1{display:grid;gap:12px;align-items:stretch}
.fx-win{background:#0d0e10;border:1px solid #000;border-radius:8px;box-shadow:inset 0 2px 10px #000c;padding:4px}
.fx-win svg{display:block;width:100%;height:auto}
.fx-hd{transition:transform .5s cubic-bezier(.3,.7,.3,1)}
.fx-mid{display:flex;flex-direction:column;gap:10px}
.fx-vum{background:#0d0e10;border:1px solid #000;border-radius:8px;padding:5px;box-shadow:inset 0 2px 10px #000c}
.fx-vum svg{display:block;width:100%;height:auto;border-radius:5px}
.fx-box{background:var(--green);border:1px solid #1d3511;border-radius:8px;padding:10px;box-shadow:inset 0 1px 0 #ffffff1c}
.fx-box h2{font:500 12px Oswald,'Arial Narrow',sans-serif;letter-spacing:.12em;margin:0 0 6px;color:#dfe8cf}
.fx-levels{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
.fx-knobs{display:grid;grid-template-columns:repeat(auto-fit,minmax(78px,1fr));gap:10px 6px}
.fx-ctl{display:flex;flex-direction:column;align-items:center;gap:2px;touch-action:none;user-select:none}
.fx-kn{width:50px;height:50px;border-radius:50%;position:relative;cursor:ns-resize;background:radial-gradient(circle at 40% 32%,#4a4e55,#1b1c1f 70%);box-shadow:0 3px 6px #0008,inset 0 1px 0 #ffffff30;outline:none}
.fx-kn:focus-visible{box-shadow:0 0 0 3px var(--amber)}
.fx-kn::after{content:"";position:absolute;left:50%;top:5px;width:3px;height:14px;margin-left:-1.5px;background:var(--cream);border-radius:2px;transform-origin:50% 20px;transform:rotate(var(--a,0deg))}
.fx-tk{position:absolute;inset:-6px;border-radius:50%;-webkit-mask:radial-gradient(closest-side,transparent 82%,#000 84%);mask:radial-gradient(closest-side,transparent 82%,#000 84%);background:conic-gradient(from -135deg,#ffffff40 0 var(--p,0%),transparent 0 75%,transparent 75%)}
.fx-ctl label{font:500 12px Oswald,'Arial Narrow',sans-serif;letter-spacing:.06em;color:#eef3e4;text-align:center}
.fx-ctl output{font-size:12px;color:#cfe0bd;font-variant-numeric:tabular-nums;white-space:nowrap}
.fx-levels .fx-ctl{flex-direction:row;gap:8px;justify-content:center}
.fx-levels .fx-kn{width:40px;height:40px}.fx-levels .fx-kn::after{height:11px;transform-origin:50% 15px}
.fx-ctl .fx-lo{display:flex;flex-direction:column;align-items:center}
.fx-levels .fx-ctl .fx-lo{display:flex;flex-direction:column;align-items:flex-start}
.fx-btns{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:8px}
.fx-b{min-height:40px;padding:0 14px;border-radius:6px;border:1px solid #0006;background:#2c3035;color:var(--cream);font:500 14px Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;cursor:pointer;box-shadow:inset 0 1px 0 #ffffff1a}
.fx-b:hover{background:#363a40}.fx-b:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
.fx-b.on{background:var(--amber);color:#1b1407}.fx-b.red.on{background:var(--red);color:#fff}
.fx-seg{display:inline-flex;border-radius:6px;overflow:hidden;border:1px solid #0006}
.fx-seg .fx-b{border:0;border-radius:0;box-shadow:none}
.fx-note{font-size:13px;color:var(--dim);margin:6px 0 0}
.fx-btns .fx-note{margin:0;color:#cfe0bd}
.fx-sliders{margin-top:12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:4px 14px;padding:8px 12px;background:#17191b;border:1px solid var(--edge);border-radius:8px}
.fx-sl{display:grid;grid-template-columns:1fr auto;align-items:center;gap:0 6px}
.fx-sl label{font:500 12px Oswald,'Arial Narrow',sans-serif;letter-spacing:.08em;color:var(--dim)}
.fx-sl output{font-size:12px;color:var(--cream);font-variant-numeric:tabular-nums}
.fx-sl input{grid-column:1/-1;width:100%;height:24px;margin:0;accent-color:var(--amber);cursor:ew-resize}
.fx-armed{outline:2px dashed var(--amber);outline-offset:3px;border-radius:8px}
`;

/** Adds the kit's CSS to the page once. */
export function injectPanelCss() {
  if (document.getElementById("fx-kit-css")) return;
  const s = document.createElement("style");
  s.id = "fx-kit-css";
  s.textContent = CSS + EXTRA_CSS.join("\n");
  document.head.appendChild(s);
}
const EXTRA_CSS = [];
/** Lets a panel add its own CSS (call before injectPanelCss). */
export function addPanelCss(css) {
  EXTRA_CSS.push(css);
  const s = document.getElementById("fx-kit-css");
  if (s) s.textContent += "\n" + css;
}

/** Value 0–1 as a percentage, like "40%". */
export const pct = (v) => Math.round(v * 100) + "%";
/** Time in seconds as milliseconds, like "350 ms". */
export const ms = (t) => Math.round(t * 1000) + " ms";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Common part of knobs and sliders: registration for MIDI Learn and the "armed" click.
function learnable(ctx, el, label, key, o, render) {
  const min = o.min ?? 0,
    max = o.max ?? 1,
    step = o.step;
  const ctl = {
    label,
    min,
    max,
    step,
    def: o.def ?? ctx.def(key),
    get: () => ctx.get(key),
    set: (v) => ctx.set(key, step ? Math.round(v / step) * step : clamp(v, min, max)),
    fmt: o.fmt || pct,
    render,
    after: o.after,
    el,
  };
  const id = ctx.register ? ctx.register(label, ctl) : null;
  if (id) el.dataset.kid = id;
  const armed = (e) => {
    if (id && ctx.learning && ctx.learning()) {
      e.preventDefault();
      e.stopPropagation();
      ctx.arm(id);
      return true;
    }
    return false;
  };
  return { ctl, armed };
}

/**
 * Round knob in the prototype style.
 * o: { min, max, step, def, fmt(v), after() }
 * @returns {{ draw: () => void }}
 */
export function knob(host, ctx, key, label, o = {}) {
  const d = document.createElement("div");
  d.className = "fx-ctl";
  d.innerHTML =
    '<div class="fx-kn" tabindex="0" role="slider"><div class="fx-tk"></div></div><div class="fx-lo"><label></label><output></output></div>';
  d.querySelector("label").textContent = label;
  host.appendChild(d);
  const kn = d.querySelector(".fx-kn"),
    out = d.querySelector("output");
  kn.setAttribute("aria-label", label);
  const min = o.min ?? 0,
    max = o.max ?? 1,
    span = max - min,
    fmt = o.fmt || pct;
  const draw = () => {
    const v = ctx.get(key),
      n = clamp((v - min) / span, 0, 1);
    kn.style.setProperty("--a", -135 + 270 * n + "deg");
    kn.querySelector(".fx-tk").style.setProperty("--p", n * 75 + "%");
    out.textContent = fmt(v);
    kn.setAttribute("aria-valuetext", fmt(v));
  };
  const { ctl, armed } = learnable(ctx, d, label, key, o, draw);
  const set = (v) => {
    ctl.set(v);
    draw();
    o.after && o.after();
  };
  let y0, v0;
  kn.addEventListener("pointerdown", (e) => {
    if (armed(e)) return;
    kn.setPointerCapture(e.pointerId);
    y0 = e.clientY;
    v0 = ctx.get(key);
    kn.focus();
  });
  kn.addEventListener("pointermove", (e) => {
    if (kn.hasPointerCapture(e.pointerId)) set(v0 + ((y0 - e.clientY) / 160) * span);
  });
  kn.addEventListener("dblclick", () => set(ctl.def));
  kn.addEventListener("keydown", (e) => {
    const s = (o.step || (e.shiftKey ? 0.1 : 0.02) * span) * 1;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") (set(ctx.get(key) + s), e.preventDefault());
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") (set(ctx.get(key) - s), e.preventDefault());
  });
  draw();
  return { draw, el: d, out };
}

/** Horizontal slider of the bottom row. o: { fmt(v), after() } */
export function slider(host, ctx, key, label, o = {}) {
  const d = document.createElement("div");
  d.className = "fx-sl";
  d.innerHTML = '<label></label><output></output><input type="range" min="0" max="1000">';
  d.querySelector("label").textContent = label;
  host.appendChild(d);
  const i = d.querySelector("input"),
    out = d.querySelector("output"),
    fmt = o.fmt || pct;
  i.setAttribute("aria-label", label);
  const draw = () => {
    out.textContent = fmt(ctx.get(key));
    i.value = Math.round(ctx.get(key) * 1000);
  };
  const { ctl, armed } = learnable(ctx, d, label, key, o, draw);
  i.addEventListener("pointerdown", (e) => armed(e));
  i.oninput = () => {
    ctl.set(i.value / 1000);
    draw();
    o.after && o.after();
  };
  i.ondblclick = () => {
    ctl.set(ctl.def);
    draw();
    o.after && o.after();
  };
  draw();
  return { draw, el: d };
}

/** Button. */
export function button(host, label, onClick, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "fx-b " + cls;
  b.textContent = label;
  b.onclick = onClick;
  host.appendChild(b);
  return b;
}

// ---------- needle VU meter: 0 VU = −14 dBFS RMS, the needle rises in ~300 ms ----------
const VT = [
  [-20, 0],
  [-10, 0.22],
  [-7, 0.33],
  [-5, 0.42],
  [-3, 0.54],
  [-2, 0.6],
  [-1, 0.67],
  [0, 0.75],
  [1, 0.82],
  [2, 0.9],
  [3, 1],
];
const VA = (d) => {
  d = clamp(d, -20, 3);
  let i = 1;
  while (i < VT.length - 1 && d > VT[i][0]) i++;
  const [a0, p0] = VT[i - 1],
    [a1, p1] = VT[i];
  return -46 + 92 * (p0 + ((p1 - p0) * (d - a0)) / (a1 - a0));
};
/**
 * Draws a VU meter inside `svg` (viewBox 0 0 200 112) and returns { update(analyser) }.
 */
export function vuMeter(svg) {
  const P = (ang, r) => {
    const t = (ang * Math.PI) / 180;
    return [100 + r * Math.sin(t), 118 - r * Math.cos(t)];
  };
  let h = '<rect width="200" height="112" fill="#efe6c8"/>';
  const arc = (d0, d1, col, w) => {
    const [x0, y0] = P(VA(d0), 88),
      [x1, y1] = P(VA(d1), 88);
    return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A88 88 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  };
  h += arc(-20, 0, "#2a2620", 1.5) + arc(0, 3, "#c0392b", 5);
  [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3].forEach((d) => {
    const [x0, y0] = P(VA(d), 88),
      [x1, y1] = P(VA(d), d % 5 === 0 || d === -7 || d === 3 ? 77 : 82),
      [tx, ty] = P(VA(d), 68);
    h += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${d > 0 ? "#c0392b" : "#2a2620"}" stroke-width="1.4"/>`;
    if ([-20, -10, -5, -3, 0, 3].includes(d))
      h += `<text x="${tx.toFixed(1)}" y="${(ty + 4).toFixed(1)}" text-anchor="middle" font-family="Oswald,sans-serif" font-size="10" fill="${d > 0 ? "#c0392b" : "#2a2620"}">${d > 0 ? "+" + d : d}</text>`;
  });
  h +=
    '<text x="100" y="94" text-anchor="middle" font-family="Oswald,sans-serif" font-size="13" fill="#2a2620" letter-spacing="3">VU</text>';
  h +=
    '<line class="fx-ndl" x1="100" y1="118" x2="100" y2="22" stroke="#1b1a17" stroke-width="1.6"/><rect x="0" y="100" width="200" height="12" fill="#2b2e33"/><circle cx="100" cy="112" r="7" fill="#1b1a17"/>';
  svg.innerHTML = h;
  const ndl = svg.querySelector(".fx-ndl");
  let buf = null,
    lev = -30;
  return {
    update(analyser) {
      let target = -30;
      if (analyser) {
        if (!buf || buf.length !== analyser.fftSize) buf = new Float32Array(analyser.fftSize);
        analyser.getFloatTimeDomainData(buf);
        let s = 0;
        for (const x of buf) s += x * x;
        target = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-6) + 14;
      }
      lev += (target - lev) * 0.12;
      const a = lev < -20 ? -46 - (-20 - lev) * 0.4 : lev > 3 ? 46 + Math.min(6, (lev - 3) * 2) : VA(lev);
      ndl.setAttribute("transform", `rotate(${a.toFixed(2)} 100 118)`);
    },
  };
}

/**
 * Runs `fn(dt)` at every frame while `el` is visible on the page; returns a stop function.
 * The frames come from the window `el` is in: a panel moved to a window of its own
 * (ui/detach.js) keeps moving even when the main window is hidden, and the loop starts again in
 * the main window when that window closes.
 */
export function animate(el, fn) {
  let last = 0,
    on = true,
    gen = 0,
    at = null;
  const winOf = () => (el.ownerDocument && el.ownerDocument.defaultView) || window;
  const tick = (g) => () => {
    if (!on || g !== gen) return;
    const now = performance.now();
    const dt = last ? Math.max(0, Math.min(0.05, (now - last) / 1000)) : 0;
    last = now;
    if (el.isConnected && el.offsetParent !== null) fn(dt);
    at = winOf();
    at.requestAnimationFrame(tick(g));
  };
  const start = () => {
    gen++;
    at = winOf();
    at.requestAnimationFrame(tick(gen));
  };
  start();
  // the element changed window, or its window was closed with a frame still pending there
  const watch = setInterval(() => {
    if (on && (at.closed || at !== winOf())) start();
  }, 500);
  return () => {
    on = false;
    clearInterval(watch);
  };
}
