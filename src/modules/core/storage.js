// ------------------------------------------------------------------------------------------------
// Saving in the browser (localStorage), without errors: reading a missing or broken value gives the
// fallback, writing when the storage is full or blocked simply does nothing.
//
// Keys used by Volante (all start with "v3"):
//   v3state      synth sound, sequencer and steps          v3monoBanks  synth banks
//   v3poly       Poli 8 programs and current edit          v3bass       bass state
//   v3pads       drumpad programs                          v3live       LIVE page panels
//   v3midi       MIDI mappings                             v3mpk        MPK Mini mapping
//   v3kb3        third keyboard                            v3route      who plays which instrument
//   v3fx         shared R-ECHO and drum echo settings      v3lang       interface language
//   …and a few small view settings (v3wh, v3tg, v3flt, v3slt, v3slk, v3detach).
// ------------------------------------------------------------------------------------------------

/** The value saved under `key`, parsed from JSON; `fallback` if missing or unreadable. */
export function readJSON(key, fallback = null) {
  try {
    const s = localStorage.getItem(key);
    if (s == null) return fallback;
    const v = JSON.parse(s);
    return v == null ? fallback : v;
  } catch (_) {
    return fallback;
  }
}

/** Saves `value` as JSON under `key`. Returns false if the browser refused. */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (_) {
    return false;
  }
}
