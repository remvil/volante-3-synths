// ------------------------------------------------------------------------------------------------
// Effects rack: how the effects plug into Volante.
//
//   instrument ─▶ strip.input ─┬─▶ dry ─────────────────┬─▶ strip.output ─▶ destination (compressor)
//                              └─▶ ENSEMBLE ─▶ wet ──────┘        │
//                                                                  ├─▶ send 1 ─▶ R-ECHO ─┐
//                                                                  └─▶ send 2 ─▶ DRUM ───┴─▶ destination
//
// R-ECHO and the drum echo are shared (one each, in parallel). Every instrument has its own strip:
// the ensemble in series (it is part of the instrument's sound) and two sends towards the echoes.
//
// What lives where:
// - the strip settings (sends, ensemble on/off and its parameters) belong to the instrument's program,
//   under `params.fx`; a program without them has the sends at zero and the ensemble off;
// - the settings of R-ECHO and the drum echo are shared, saved on their own (see `toJSON`).
// ------------------------------------------------------------------------------------------------

import { createREcho, DEFAULTS as R_ECHO_DEFAULTS } from "./echo/r-echo/engine.js";
import { createDrumEcho, DEFAULTS as DRUM_DEFAULTS } from "./echo/drum-echo/engine.js";
import { createEnsemble, DEFAULTS as ENSEMBLE_DEFAULTS } from "./modulation/ensemble/engine.js";

/** Strip settings of a program that has none. */
export const STRIP_DEFAULTS = Object.freeze({
  on: false,
  send1: 0,
  send2: 0,
  ens: false,
  ensP: ENSEMBLE_DEFAULTS,
});

/** Dry level while the ensemble is on: the chorus partly replaces the dry sound, as on string machines. */
const DRY_WITH_ENSEMBLE = 0.6;

/** Strip settings read from an instrument's params (missing keys take STRIP_DEFAULTS). */
export function stripSettings(params) {
  const f = (params && params.fx) || {};
  const n = (v) => (Number.isFinite(+v) ? Math.min(1, Math.max(0, +v)) : 0);
  const send1 = n(f.send1),
    send2 = n(f.send2),
    ens = !!f.ens;
  return {
    // BASE gate: off = no ensemble and no sends to the echoes (the values stay saved).
    // Programs saved before the gate existed take it from what they had switched on.
    on: f.on === undefined ? ens || send1 > 0 || send2 > 0 : !!f.on,
    send1: n(f.send1),
    send2: n(f.send2),
    ens: !!f.ens,
    ensP: Object.assign({}, ENSEMBLE_DEFAULTS, f.ensP || {}),
  };
}

/**
 * Returns `params` with one strip setting changed, without touching the old objects (programs keep
 * shallow copies of the params, so the fx object must never be changed in place).
 * key: "on" | "send1" | "send2" | "ens", or "ensP.<name>" for an ensemble parameter.
 */
export function withStrip(params, key, value) {
  const f = stripSettings(params);
  if (key.startsWith("ensP.")) f.ensP = Object.assign({}, f.ensP, { [key.slice(5)]: value });
  else f[key] = value;
  // switching an effect on opens the gate; BASE can then be switched off by hand
  if ((key === "ens" && value) || ((key === "send1" || key === "send2") && value > 0)) f.on = true;
  return Object.assign({}, params, { fx: f });
}

/**
 * Creates the rack in the audio context `ac`.
 * @param {BaseAudioContext} ac
 * @param {AudioNode} destination where the strips and the echo returns go (the master compressor)
 * @param {{rEcho?: object, drum?: object}} [shared] saved settings of R-ECHO and of the drum echo
 */
export function createFxRack(ac, destination, shared) {
  const rEcho = createREcho(ac, shared && shared.rEcho);
  const drum = createDrumEcho(ac, shared && shared.drum);
  rEcho.output.connect(destination);
  drum.output.connect(destination);
  const strips = {};

  /** The strip of instrument `name` ("synth", "poly", "bass"), created the first time. */
  function strip(name) {
    if (strips[name]) return strips[name];
    const g = (v) => {
      const x = ac.createGain();
      x.gain.value = v;
      return x;
    };
    const input = g(1),
      dry = g(1),
      wet = g(0),
      output = g(1),
      send1 = g(0),
      send2 = g(0);
    const ensemble = createEnsemble(ac);
    input.connect(dry);
    dry.connect(output);
    input.connect(ensemble.input);
    ensemble.output.connect(wet);
    wet.connect(output);
    output.connect(destination);
    output.connect(send1);
    send1.connect(rEcho.input);
    output.connect(send2);
    send2.connect(drum.input);
    let lastEns = "";
    /** Applies the strip settings found in the instrument's params. */
    function apply(params) {
      const f = stripSettings(params),
        t = ac.currentTime;
      const ens = f.on && f.ens;
      send1.gain.setTargetAtTime(f.on ? f.send1 : 0, t, 0.02);
      send2.gain.setTargetAtTime(f.on ? f.send2 : 0, t, 0.02);
      wet.gain.setTargetAtTime(ens ? 1 : 0, t, 0.02);
      dry.gain.setTargetAtTime(ens ? DRY_WITH_ENSEMBLE : 1, t, 0.02);
      const k = JSON.stringify(f.ensP);
      if (k !== lastEns) {
        lastEns = k;
        ensemble.setAll(f.ensP);
      }
    }
    return (strips[name] = { input, output, ensemble, apply });
  }

  return {
    rEcho,
    drum,
    strip,
    /** Shared settings to save: { rEcho, drum }. */
    toJSON: () => ({ rEcho: rEcho.toJSON(), drum: drum.toJSON() }),
  };
}

export { R_ECHO_DEFAULTS, DRUM_DEFAULTS, ENSEMBLE_DEFAULTS };
