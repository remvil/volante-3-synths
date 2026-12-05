// =============== EFFETTI DRUMPAD ===============
let fxOnR = () => {};
const FK = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => PD.fx[key],
        set: (v) => {
          PD.fx[key] = v;
        },
        def: FXDEF[key],
        after: () => {
          applyFx(key === "rdec" || key === "rtone" ? "d" : false);
          if (PD.fx.scene) {
            PD.fx.scene = null;
            sceneR();
          }
          savePD();
        },
      },
      o,
    ),
  );
seg(
  $("#fxType"),
  [
    ["lowpass", "LP"],
    ["highpass", "HP"],
    ["bandpass", "BP"],
  ],
  () => PD.fx.ftype,
  (v) => {
    PD.fx.ftype = v;
    PD.fx.fcut = v === "lowpass" ? 20000 : v === "highpass" ? 30 : 1200;
    applyFx();
    savePD();
    renders.forEach((f) => f());
  },
);
FK("#fxF", "Taglio", "fcut", { min: 30, max: 20000, exp: 1, fmt: fmtHz });
FK("#fxF", "Enfasi", "fres", { min: 0.3, max: 18, pow: 2, fmt: (v) => v.toFixed(1) });
FK("#fxF", "Drive", "drive", { min: 0, max: 1, pow: 2, fmt: pct });
FK("#fxE", "Mix", "emix", { min: 0, max: 1, fmt: pct });
FK("#fxE", "Tempo", "etime", { min: 0.04, max: 1.2, fmt: fmtT });
FK("#fxE", "Ripetiz.", "efb", { min: 0, max: 0.9, fmt: pct });
FK("#fxR", "Mix", "rmix", { min: 0, max: 1, fmt: pct });
FK("#fxR", "Durata", "rdec", { min: 0.3, max: 8, pow: 2, fmt: (v) => v.toFixed(1) + "s" });
FK("#fxR", "Tono", "rtone", { min: 800, max: 14000, exp: 1, fmt: fmtHz });
FK("#fxR", "Pre-del.", "rpre", { min: 0, max: 0.25, fmt: fmtT });
fxOnR = () => {
  $("#fxOn").classList.toggle("on", !!PD.fx.on);
  $("#fxOn").textContent = PD.fx.on ? "EFFETTI ON" : "EFFETTI OFF";
};
$("#fxOn").onclick = () => {
  PD.fx.on = PD.fx.on ? 0 : 1;
  applyFx();
  savePD();
  fxOnR();
};
fxOnR();
$("#pFx").onclick = () => setView("fx");
// --- scene di effetti ---
const sceneEls = {};
function sceneR() {
  Object.entries(sceneEls).forEach(([n, b]) => b.classList.toggle("on", PD.fx.scene === n));
}
function applyScene(n, quiet) {
  const sc = PD.scenes[n];
  if (!sc) return;
  const ir = sc.rdec !== PD.fx.rdec || sc.rtone !== PD.fx.rtone;
  Object.assign(PD.fx, clone(sc), { scene: n, on: 1 });
  curProg().scene = n;
  applyFx.slow = true;
  applyFx(ir ? "d" : false);
  renders.forEach((f) => f());
  fxOnR();
  sceneR();
  savePD();
  if (!quiet) lcdMsg("SCENA " + n);
}
Object.keys(SCDEF).forEach((n) => {
  const b = document.createElement("button");
  b.className = "btn";
  b.textContent = n;
  sceneEls[n] = b;
  $("#sceneBtns").appendChild(b);
  let lp,
    long = false;
  b.addEventListener("pointerdown", () => {
    long = false;
    lp = setTimeout(() => {
      long = true;
      const c = clone(PD.fx);
      delete c.scene;
      delete c.on;
      PD.scenes[n] = c;
      PD.fx.scene = n;
      sceneR();
      savePD();
      toast("Scena " + n + " salvata con gli effetti attuali");
    }, 800);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
    b.addEventListener(ev, () => clearTimeout(lp)),
  );
  b.addEventListener("click", () => {
    if (long) return;
    initAudio();
    applyScene(n);
  });
  b.addEventListener("contextmenu", (e) => e.preventDefault());
});
sceneR();
// --- sfuma ---
let fadeT = null;
function fadeCancel() {
  if (!fadeT) return;
  clearTimeout(fadeT);
  fadeT = null;
  $("#pFade").classList.remove("on");
  if (ac) {
    holdP(padBus.gain, ac.currentTime);
    padBus.gain.setTargetAtTime(PD.vol, ac.currentTime, 0.02);
  }
}
$("#pFade").onclick = () => {
  initAudio();
  if (fadeT) {
    fadeCancel();
    padStopAll();
    lcdMsg("STOP");
    return;
  }
  if (!Object.keys(pv).length) return;
  const t = ac.currentTime,
    d = 3;
  holdP(padBus.gain, t);
  padBus.gain.linearRampToValueAtTime(0, t + d);
  $("#pFade").classList.add("on");
  lcdMsg("SFUMA…");
  fadeT = setTimeout(
    () => {
      fadeT = null;
      $("#pFade").classList.remove("on");
      Object.keys(pv).forEach((k) => padStop(+k, 0.01));
      padBus.gain.setTargetAtTime(PD.vol, ac.currentTime + 0.05, 0.02);
    },
    d * 1000 + 30,
  );
};
