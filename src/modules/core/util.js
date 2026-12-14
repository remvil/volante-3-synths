// ------------------------------------------------------------------------------------------------
// Small shared helpers: numbers, copies of plain data, notes, and how values are written on screen.
// No side effects, no state: safe to import from anywhere.
// ------------------------------------------------------------------------------------------------

/** `v` kept between `a` and `b`. */
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Deep copy of plain data (objects, arrays, numbers, strings): what goes into the saved state. */
export const clone = (o) => JSON.parse(JSON.stringify(o));

/** A copy of the defaults `d` with the saved values `o` on top (each value copied). */
export const merge = (d, o) => {
  const r = clone(d);
  for (const k in o) r[k] = clone(o[k]);
  return r;
};

/** Frequency in Hz of MIDI note `n` (A4 = 69 = 440 Hz). */
export const midiNoteToHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

/** Note names in English notation, C to B. */
export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

/** Name of MIDI note `n` with its octave, for example 60 → "C4". */
export const noteName = (n) => NOTE_NAMES[((n % 12) + 12) % 12] + (Math.floor(n / 12) - 1);

/** A time in seconds as shown under the knobs: "350ms" or "1.20s". */
export const formatTime = (v) => (v < 1 ? Math.round(v * 1000) + "ms" : v.toFixed(2) + "s");

/** A frequency as shown under the knobs: "650" or "1.2k". */
export const formatHz = (v) => (v >= 1000 ? (v / 1000).toFixed(1) + "k" : Math.round(v) + "");

/** A 0–1 value as a percentage number, without the % sign. */
export const formatPercent = (v) => Math.round(v * 100) + "";

/** Text made safe to put inside HTML, attributes included. */
export const escapeHtml = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
