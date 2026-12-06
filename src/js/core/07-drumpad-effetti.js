// =============== EFFETTI DRUMPAD ===============
// ------------------------------------------------------------------------------------------------
// Effetti del drumpad (filtro, drive, riverbero, eco) e scene di effetti con dissolvenza.
//
// Definisce: renderPadFxSwitch, addPadFxKnob, sceneEls, renderScenes, applyScene, sceneFadeTimer,
//   fadeCancel.
//
// Usa da altri file:
//   ../moduli/componenti/manopola.js: knob.
//   core/01-stato.js: clone.
//   core/02-audio.js: audioCtx, holdParamAt, initAudio.
//   core/05-interfaccia.js: $, formatHz, formatPercent, formatTime, renders, seg.
//   core/06-drumpad.js: PAD_FX_DEFAULTS, PAD_SCENE_DEFAULTS, applyPadFx, curProg, drumPrograms,
//   lcdMsg, padBus, padStop, padStopAll, padVoices, saveDrumPrograms, setView.
//   core/08-midi.js: toast.
// ------------------------------------------------------------------------------------------------
let renderPadFxSwitch = () => {};
const addPadFxKnob = (par, label, key, o) =>
  knob(
    $(par),
    Object.assign(
      {
        label,
        get: () => drumPrograms.fx[key],
        set: (v) => {
          drumPrograms.fx[key] = v;
        },
        def: PAD_FX_DEFAULTS[key],
        after: () => {
          applyPadFx(key === "rdec" || key === "rtone" ? "d" : false);
          if (drumPrograms.fx.scene) {
            drumPrograms.fx.scene = null;
            renderScenes();
          }
          saveDrumPrograms();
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
    applyPadFx();
    saveDrumPrograms();
    renders.forEach((f) => f());
  },
);
addPadFxKnob("#fxF", "Taglio", "fcut", { min: 30, max: 20000, exp: 1, fmt: formatHz });
addPadFxKnob("#fxF", "Enfasi", "fres", { min: 0.3, max: 18, pow: 2, fmt: (v) => v.toFixed(1) });
addPadFxKnob("#fxF", "Drive", "drive", { min: 0, max: 1, pow: 2, fmt: formatPercent });
addPadFxKnob("#fxE", "Mix", "emix", { min: 0, max: 1, fmt: formatPercent });
addPadFxKnob("#fxE", "Tempo", "etime", { min: 0.04, max: 1.2, fmt: formatTime });
addPadFxKnob("#fxE", "Ripetiz.", "efb", { min: 0, max: 0.9, fmt: formatPercent });
addPadFxKnob("#fxR", "Mix", "rmix", { min: 0, max: 1, fmt: formatPercent });
addPadFxKnob("#fxR", "Durata", "rdec", { min: 0.3, max: 8, pow: 2, fmt: (v) => v.toFixed(1) + "s" });
addPadFxKnob("#fxR", "Tono", "rtone", { min: 800, max: 14000, exp: 1, fmt: formatHz });
addPadFxKnob("#fxR", "Pre-del.", "rpre", { min: 0, max: 0.25, fmt: formatTime });
renderPadFxSwitch = () => {
  $("#fxOn").classList.toggle("on", !!drumPrograms.fx.on);
  $("#fxOn").textContent = drumPrograms.fx.on ? "EFFETTI ON" : "EFFETTI OFF";
};
$("#fxOn").onclick = () => {
  drumPrograms.fx.on = drumPrograms.fx.on ? 0 : 1;
  applyPadFx();
  saveDrumPrograms();
  renderPadFxSwitch();
};
renderPadFxSwitch();
$("#pFx").onclick = () => setView("fx");
// --- scene di effetti ---
const sceneEls = {};
function renderScenes() {
  Object.entries(sceneEls).forEach(([n, b]) => b.classList.toggle("on", drumPrograms.fx.scene === n));
}
function applyScene(n, quiet) {
  const sc = drumPrograms.scenes[n];
  if (!sc) return;
  const ir = sc.rdec !== drumPrograms.fx.rdec || sc.rtone !== drumPrograms.fx.rtone;
  Object.assign(drumPrograms.fx, clone(sc), { scene: n, on: 1 });
  curProg().scene = n;
  applyPadFx.slow = true;
  applyPadFx(ir ? "d" : false);
  renders.forEach((f) => f());
  renderPadFxSwitch();
  renderScenes();
  saveDrumPrograms();
  if (!quiet) lcdMsg("SCENA " + n);
}
Object.keys(PAD_SCENE_DEFAULTS).forEach((n) => {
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
      renderScenes();
      saveDrumPrograms();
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
renderScenes();
// --- sfuma ---
let sceneFadeTimer = null;
function fadeCancel() {
  if (!sceneFadeTimer) return;
  clearTimeout(sceneFadeTimer);
  sceneFadeTimer = null;
  $("#pFade").classList.remove("on");
  if (audioCtx) {
    holdParamAt(padBus.gain, audioCtx.currentTime);
    padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime, 0.02);
  }
}
$("#pFade").onclick = () => {
  initAudio();
  if (sceneFadeTimer) {
    fadeCancel();
    padStopAll();
    lcdMsg("STOP");
    return;
  }
  if (!Object.keys(padVoices).length) return;
  const t = audioCtx.currentTime,
    d = 3;
  holdParamAt(padBus.gain, t);
  padBus.gain.linearRampToValueAtTime(0, t + d);
  $("#pFade").classList.add("on");
  lcdMsg("SFUMA…");
  sceneFadeTimer = setTimeout(
    () => {
      sceneFadeTimer = null;
      $("#pFade").classList.remove("on");
      Object.keys(padVoices).forEach((k) => padStop(+k, 0.01));
      padBus.gain.setTargetAtTime(drumPrograms.vol, audioCtx.currentTime + 0.05, 0.02);
    },
    d * 1000 + 30,
  );
};
