// ------------------------------------------------------------------------------------------------
// Languages of the interface.
//
// Each language is a file (it.js, en.js…) with the same keys. The code asks for every text with
// t("key"); a text with variable parts has {1}, {2}… in it, filled by t("key", a, b).
//
// The language is read once, when the page loads: choosing another one saves it and reloads the
// page (src/modules/ui/language.js), so every panel is built in the new language.
// ------------------------------------------------------------------------------------------------

import it from "./it.js";
import en from "./en.js";

/** Available languages, in the order they appear in the language picker. */
export const LANGUAGES = { it, en };

/** The first language of Volante: knob ids and factory names are written in it. */
export const SOURCE = "it";

let current = null;

/** The chosen language (saved under v3lang), or Italian. Read once per page. */
export function getLanguage() {
  if (current) return current;
  try {
    const l = localStorage.getItem("v3lang");
    current = l && LANGUAGES[l] ? l : SOURCE;
  } catch (_) {
    current = SOURCE;
  }
  return current;
}

/** Text of `key` in `lang`: falls back to Italian, then to the key itself. */
export function textIn(lang, key) {
  const L = LANGUAGES[lang] || LANGUAGES[SOURCE];
  if (key in L.strings) return L.strings[key];
  if (key in LANGUAGES[SOURCE].strings) return LANGUAGES[SOURCE].strings[key];
  return key;
}

/** Text of `key` in the chosen language; {1}, {2}… become the following arguments. */
export function t(key, ...args) {
  const s = textIn(getLanguage(), key);
  return args.length ? s.replace(/\{(\d)\}/g, (m, n) => (args[n - 1] != null ? args[n - 1] : "")) : s;
}

let toSource = null,
  fromSource = null;

/**
 * The Italian text of `text` written in the chosen language, or `text` itself. Only for the old
 * labels that are also names: knob ids are built from the Italian label (filt:Taglio:0), and they
 * are saved in the MIDI links and in the LIVE page, so they must not change with the language.
 */
export function sourceText(text) {
  if (getLanguage() === SOURCE) return text;
  if (!toSource) {
    toSource = new Map();
    const from = LANGUAGES[getLanguage()].strings,
      to = LANGUAGES[SOURCE].strings;
    for (const k in from) if (k in to && !toSource.has(from[k])) toSource.set(from[k], to[k]);
  }
  return toSource.has(text) ? toSource.get(text) : text;
}

/**
 * A saved name in the chosen language: the factory names (pads, sounds, scenes) are saved in
 * Italian, like MOTORE or OTTONI 5; a name given by the player stays as it is.
 */
export function tName(name) {
  if (getLanguage() === SOURCE || typeof name !== "string") return name;
  if (!fromSource) {
    fromSource = new Map();
    const from = LANGUAGES[SOURCE].strings;
    for (const k in from) fromSource.set(from[k], k);
  }
  if (fromSource.has(name)) return t(fromSource.get(name));
  const m = name.match(/^(.+) (\d+)$/); // OTTONI 5
  return m && fromSource.has(m[1]) ? t(fromSource.get(m[1])) + " " + m[2] : name;
}

/** Keys missing or extra in a language compared with Italian (used by the test). */
export function checkLanguage(lang) {
  const a = LANGUAGES[SOURCE].strings,
    b = LANGUAGES[lang].strings;
  const diff = (x, y) => Object.keys(x).filter((k) => !(k in y));
  return { missing: diff(a, b), extra: diff(b, a) };
}

/** Keys whose {1}, {2}… differ from Italian in a language (used by the test). */
export function checkPlaceholders(lang) {
  const a = LANGUAGES[SOURCE].strings,
    b = LANGUAGES[lang].strings,
    marks = (s) => (String(s).match(/\{\d\}/g) || []).sort().join();
  return Object.keys(a).filter((k) => k in b && marks(a[k]) !== marks(b[k]));
}
