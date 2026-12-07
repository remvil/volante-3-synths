// ------------------------------------------------------------------------------------------------
// Shared page helpers: $ (querySelector), renders (functions that redraw the controls) and
// knobRegistry (every knob, by id, for MIDI Learn and the LIVE page).
// ------------------------------------------------------------------------------------------------

/** The first element matching CSS selector s. */
export const $ = (s) => document.querySelector(s);

export const renders = [];

// formatTime, formatHz, formatPercent, NOTE_NAMES e noteName sono in src/modules/core/util.js
export const knobRegistry = {};
