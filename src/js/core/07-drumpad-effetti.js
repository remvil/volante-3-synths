// =============== EFFETTI DRUMPAD ===============
let fxOnR = () => {};
const FK = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => drumPrograms.fx[key],
        set: (v) => {
          drumPrograms.fx[key] = v;
        },
        def: FXDEF[key],
        after: () => {
          applyFx(key === "rdec" || key === "rtone" ? "d" : false);
          if (drumPrograms.fx.scene) {
            drumPrograms.fx.scene = null;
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
  () => drumPrograms.fx.ftype,
  (v) => {
    drumPrograms.fx.ftype = v;
    drumPrograms.fx.fcut = v === "lowpass" ? 20000 : v === "highpass" ? 30 : 1200;
    applyFx();
    savePD();
    renders.forEach((f) => f());
  },
);
FK("#fxF", "Taglio", "fcut", { min: 30, max: 20000, exp: 1, fmt: formatHz });
FK("#fxF", "Enfasi", "fres", { min: 0.3, max: 18, pow: 2, fmt: (v) => v.toFixed(1) });
FK("#fxF", "Drive", "drive", { min: 0, max: 1, pow: 2, fmt: formatPercent });
FK("#fxE", "Mix", "emix", { min: 0, max: 1, fmt: formatPercent });
FK("#fxE", "Tempo", "etime", { min: 0.04, max: 1.2, fmt: formatTime });
FK("#fxE", "Ripetiz.", "efb", { min: 0, max: 0.9, fmt: formatPercent });
FK("#fxR", "Mix", "rmix", { min: 0, max: 1, fmt: formatPercent });
FK("#fxR", "Durata", "rdec", { min: 0.3, max: 8, pow: 2, fmt: (v) => v.toFixed(1) + "s" });
FK("#fxR", "Tono", "rtone", { min: 800, max: 14000, exp: 1, fmt: formatHz });
FK("#fxR", "Pre-del.", "rpre", { min: 0, max: 0.25, fmt: formatTime });
fxOnR = () => {
  $("#fxOn").classList.toggle("on", !!drumPrograms.fx.on);
  $("#fxOn").textContent = drumPrograms.fx.on ? "EFFETTI ON" : "EFFETTI OFF";
};
$("#fxOn").onclick = () => {
  drumPrograms.fx.on = drumPrograms.fx.on ? 0 : 1;
  applyFx();
  savePD();
  fxOnR();
};
fxOnR();
$("#pFx").onclick = () => setView("fx");
// --- scene di effetti ---
const sceneEls = {};
function sceneR() {
  Object.entries(sceneEls).forEach(([n, b]) => b.classList.toggle("on", drumPrograms.fx.scene === n));
}
function applyScene(n, quiet) {
  const sc = drumPrograms.scenes[n];
  if (!sc) return;
  const ir = sc.rdec !== drumPrograms.fx.rdec || sc.rtone !== drumPrograms.fx.rtone;
  Object.assign(drumPrograms.fx, clone(sc), { scene: n, on: 1 });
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
      const c = clone(drumPrograms.fx);
      delete c.scene;
      delete c.on;
      drumPrograms.scenes[n] = c;
      drumPrograms.fx.scene = n;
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
  if (audioCtx) {
    holdParamAt(padBus.gain, audioCtx.currentTime);
    padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime, 0.02);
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
  const t = audioCtx.currentTime,
    d = 3;
  holdParamAt(padBus.gain, t);
  padBus.gain.linearRampToValueAtTime(0, t + d);
  $("#pFade").classList.add("on");
  lcdMsg("SFUMA…");
  fadeT = setTimeout(
    () => {
      fadeT = null;
      $("#pFade").classList.remove("on");
      Object.keys(pv).forEach((k) => padStop(+k, 0.01));
      padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime + 0.05, 0.02);
    },
    d * 1000 + 30,
  );
};
