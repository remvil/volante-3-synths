// ------------------------------------------------------------------------------------------------
// The catalogue of the controls of the four instruments: their group, instrument and readable name.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { knobRegistry } from "./dom.js";

/** The short names of the four instruments, by screen. */
export const INSTRUMENT_TAGS = ["MINI", "SAMP", "POLI", "BASS"];

// asked each time, so that the texts are in the language chosen at start
const groups = () => ({
  oscs: t("synth.oscillators"),
  mix: "Mixer",
  filt: t("live.filter"),
  fenv: t("synth.filterEnvelope"),
  aenv: t("synth.ampEnvelope"),
  lfo: "LFO",
  perf: t("synth.performance"),
  echo: t("synth.tapeEcho"),
  clk: "Clock · Arp",
  pvolK: t("live.general"),
  pknobs: t("live.selectedPad"),
  fxF: t("live.fxFilter"),
  fxE: t("live.fxEcho"),
  fxR: t("live.fxReverb"),
  poA: t("live.oscillatorA"),
  poB: t("live.oscillatorB"),
  pmix: "Mixer",
  pvcf: t("live.filter"),
  pfe: t("synth.filterEnvelope"),
  pae: t("live.amplifier"),
  ppm: "Poly-Mod",
  plfo: "LFO",
  pvoice: t("live.voice"),
  bknobs: t("live.controls"),
});

/** The screen (0 MINI, 1 SAMP, 2 POLI, 3 BASS) of the instrument that has control id. */
export function controlScreen(id) {
  const p = id.split(":")[0];
  return p === "bknobs"
    ? 3
    : ["pvolK", "pknobs", "fxF", "fxR", "fxE"].includes(p)
      ? 1
      : ["poA", "poB", "pmix", "pvcf", "pfe", "pae", "ppm", "plfo", "pvoice"].includes(p)
        ? 2
        : 0;
}

/** The name of control id, without the instrument ("Cutoff F", "LFO rate"...). */
export function controlLabel(id) {
  const [p, l, n] = id.split(":");
  const k = knobRegistry[id];
  const lab = k ? k.o.label : l;
  if (p === "oscs") return lab + " " + (+n + 1);
  if (p === "pmix" && l === "Rumore") return t("synth.noise");
  if (p === "fenv" || p === "pfe") return lab + " F";
  if (p === "aenv") return t("fmt.labelEnvV", lab);
  if (p === "fxF" || p === "fxE" || p === "fxR")
    return lab + " " + { fxF: t("live.filter"), fxE: t("poly.echo"), fxR: t("live.revShort") }[p];
  if (p === "pknobs") return lab + " pad";
  if (p === "echo") return t("fmt.labelEcho", lab.toLowerCase());
  if (p === "lfo" || p === "plfo") return "LFO " + lab.toLowerCase();
  if (p === "clk") return lab + " clock";
  if (p === "poA" || p === "poB") return lab + " " + p.slice(2);
  if (p === "ppm") return "P-Mod " + lab.toLowerCase();
  return lab;
}

/** The name of control id with its instrument: "POLI · Cutoff F". */
export const catalogName = (id) => INSTRUMENT_TAGS[controlScreen(id)] + " · " + controlLabel(id);

/** Every control on the page that can go in a LIVE slot: [{ id, s (screen), grp, name }]. */
export function controlCatalog() {
  const grp = groups(),
    out = [];
  Object.keys(knobRegistry).forEach((id) => {
    const p = id.split(":")[0];
    if (!grp[p] || /live/.test(p)) return;
    out.push({
      id,
      s: controlScreen(id),
      grp: p === "oscs" && id.split(":")[1] === "Livello" ? "Mixer" : grp[p],
      name: controlLabel(id),
    });
  });
  return out;
}
