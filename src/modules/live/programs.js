// ------------------------------------------------------------------------------------------------
// The programs of the four instruments seen in the same way, for the setlists: names, banks, which
// one is loaded, loading one.
// ------------------------------------------------------------------------------------------------

import { initAudio } from "../audio/engine.js";
import { bassState, loadBassPreset } from "../instruments/bass/engine.js";
import { BASS_PRESETS } from "../instruments/bass/presets.js";
import { setProg, setView } from "../instruments/drumpad/edit.js";
import { drumPrograms } from "../instruments/drumpad/programs.js";
import {
  isEmptyPolyProgram,
  loadPolyProgram,
  polyProgramName,
  polyProgramParams,
  polyState,
} from "../instruments/poly8/engine.js";
import { POLY_FACTORY_BANKS } from "../instruments/poly8/layout.js";
import { polyBankNames } from "../instruments/poly8/programs.js";
import { monoBank } from "../instruments/synth/banks.js";
import { setScreen } from "../ui/screens.js";
import { t, tName } from "../../i18n/index.js";
import { findProgram, hashText } from "./setlist-model.js";

/** Short names of the instruments, in screen order. */
export const instrumentNames = () => ["MINI", "SAMP", "POLI", t("nav.bass")];

const range = (n) => Array.from({ length: n }, (_, i) => i);

// One entry per screen: names ("" = empty slot), groups for the menu, fingerprint, current, load.
const INSTRUMENTS = [
  {
    names: () => monoBank.get().slots.map((s, i) => (monoBank.ops.isEmpty(i) ? "" : s.n)),
    groups: () =>
      range(monoBank.ops.count()).map((k) => ({ label: monoBank.ops.bankName(k), from: k * 8, size: 8 })),
    print: (i) => {
      const s = monoBank.get().slots[i];
      return JSON.stringify([s.p, s.s || null]);
    },
    current: () => monoBank.get().cur,
    load: (i) => monoBank.load(i),
  },
  {
    names: () => drumPrograms.progs.map((p) => p.name),
    groups: () => [{ label: t("setlist.programs"), from: 0, size: drumPrograms.progs.length }],
    print: (i) => JSON.stringify(drumPrograms.progs[i].pads.map((p) => [p.name, p.file, p.demo])),
    current: () => drumPrograms.cur,
    load: (i) => {
      setProg(i);
      setView("play");
    },
  },
  {
    names: () =>
      range(polyBankNames().length * 8).map((i) => (isEmptyPolyProgram(i) ? "" : polyProgramName(i))),
    groups: () =>
      polyBankNames().map((n, k) => ({
        label: k < POLY_FACTORY_BANKS ? t("setlist.readOnlyBank", n) : n,
        from: k * 8,
        size: 8,
      })),
    print: (i) => JSON.stringify(polyProgramParams(i)),
    current: () => polyState.cur,
    load: (i) => loadPolyProgram(i),
  },
  {
    names: () => BASS_PRESETS.map((p) => p[0]),
    groups: () => [{ label: "PRESET", from: 0, size: BASS_PRESETS.length }],
    print: (i) => BASS_PRESETS[i][0],
    current: () => bassState.cur,
    load: (i) => loadBassPreset(i),
  },
];

const fingerprint = (inst, i) => hashText(INSTRUMENTS[inst].print(i));

/** A reference to program i of instrument inst, to be kept in a piece. */
export const programRef = (inst, i) => ({
  inst,
  i,
  n: INSTRUMENTS[inst].names()[i] || "",
  fp: fingerprint(inst, i),
});

/** Where the program of `ref` is now (-1: gone). `names` can be passed to avoid rebuilding it. */
export const locate = (ref, names = INSTRUMENTS[ref.inst].names()) =>
  findProgram(ref, names, (i) => fingerprint(ref.inst, i));

/** Index of the program loaded in instrument inst. */
export const currentProgram = (inst) => INSTRUMENTS[inst].current();

/** The name to show for program i ("" when the slot is empty). */
export const programName = (inst, i) => tName(INSTRUMENTS[inst].names()[i] || "");

/** The programs of an instrument by bank, without the empty ones: [{ label, items: [{ i, name }] }]. */
export function programGroups(inst) {
  const names = INSTRUMENTS[inst].names();
  return INSTRUMENTS[inst]
    .groups()
    .map((g) => ({
      label: g.label,
      items: range(g.size)
        .map((k) => g.from + k)
        .filter((i) => names[i])
        .map((i) => ({ i, name: tName(names[i]) })),
    }))
    .filter((g) => g.items.length);
}

/**
 * Keeps the pieces on their programs when these are moved or renamed: each piece takes the new
 * place, name and fingerprint. Returns true when something changed.
 */
export function followPrograms(pieces) {
  let moved = false;
  pieces.forEach((p) => {
    const i = p.ref ? locate(p.ref) : -1;
    if (i < 0) return;
    const ref = programRef(p.ref.inst, i);
    if (ref.i !== p.ref.i || ref.n !== p.ref.n || ref.fp !== p.ref.fp) {
      p.ref = ref;
      moved = true;
    }
  });
  return moved;
}

/** Shows the instrument of `ref` with its program loaded. False when the program is gone. */
export function openProgram(ref) {
  const i = locate(ref);
  initAudio();
  setScreen(ref.inst);
  if (i < 0) return false;
  INSTRUMENTS[ref.inst].load(i);
  return true;
}
