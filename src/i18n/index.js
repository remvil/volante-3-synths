// ------------------------------------------------------------------------------------------------
// Languages of the interface.
//
// Each language is a file (it.js, en.js…) with the same keys. Italian is the source language: the
// code still writes its texts in Italian, and the translator swaps them on the page (see
// src/js/estensioni/06-lingua.js). New code can ask for a text directly with t("key").
//
// Exposed to the old code by src/modules/bridge.js as `i18n`.
// ------------------------------------------------------------------------------------------------

import it from "./it.js";
import en from "./en.js";

/** Available languages, in the order they appear in the language picker. */
export const LANGUAGES = { it, en };

/** The language the code is written in. */
export const SOURCE = "it";

/** The chosen language (saved under v3lang), or the source language. */
export function getLanguage() {
  try {
    const l = localStorage.getItem("v3lang");
    return l && LANGUAGES[l] ? l : SOURCE;
  } catch (_) {
    return SOURCE;
  }
}

/** Text for `key` in `lang` (default: the chosen language); falls back to Italian, then to the key. */
export function t(key, lang = getLanguage()) {
  const L = LANGUAGES[lang] || LANGUAGES[SOURCE];
  if (key in L.strings) return L.strings[key];
  if (key in LANGUAGES[SOURCE].strings) return LANGUAGES[SOURCE].strings[key];
  return key;
}

/**
 * Translator from Italian to `lang`: { strings, patterns }.
 * strings: Map from the Italian text to the text in `lang`.
 * patterns: [regex, replacement] in order; the regex comes from it.js, the replacement from `lang`.
 */
export function translator(lang) {
  const from = LANGUAGES[SOURCE],
    to = LANGUAGES[lang] || from;
  const strings = new Map(),
    patterns = [];
  for (const k in from.strings) if (k in to.strings) strings.set(from.strings[k], to.strings[k]);
  for (const k in from.patterns) if (k in to.patterns) patterns.push([from.patterns[k], to.patterns[k]]);
  return { strings, patterns };
}

/** Keys missing or extra in a language compared with Italian (used by the test). */
export function checkLanguage(lang) {
  const a = LANGUAGES[SOURCE],
    b = LANGUAGES[lang];
  const diff = (x, y) => Object.keys(x).filter((k) => !(k in y));
  return {
    missing: [...diff(a.strings, b.strings), ...diff(a.patterns, b.patterns)],
    extra: [...diff(b.strings, a.strings), ...diff(b.patterns, a.patterns)],
  };
}
