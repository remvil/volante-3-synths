# Languages (i18n)

The texts of the interface, one file per language, all with the same keys.

```
i18n/
├── index.js   the list of languages, t(key), the translator used by the page
├── it.js      Italian: the source language
└── en.js      English
```

Each file has:

- `strings`: fixed texts, under keys grouped by area (`nav.bass`, `poly.programs`, `msg.cancelled`, `effects.rEcho.springOnly`…);
- `patterns`: texts with variable parts. In `it.js` each key holds the regular expression that recognises the Italian text; in the other languages the same key holds the replacement (`$1`, `$2`… or a function). They are tried in order and the first match wins.

## How it works today

Most of the code still writes its texts in Italian. With another language chosen,
`src/modules/ui/language.js` watches the page and replaces every Italian text it knows, as soon as it appears. New code can ask for a text directly with `t("key")`, as the effect engines do. During the refactor the old code will move to `t()` one piece at a time.

## Adding a text

Add the key to `it.js` and to every other language file. `npm test` (tests/i18n.py) fails if a language has missing or extra keys.

`npm test` also opens the app in Italian and in English, takes the same tour (screens, drumpad EDIT and FX, LEARN, ?, the EFFETTI window, BACKUP, SALVA IN, the LIVE page) and fails on any visible text that stays the same in both languages. If it reports a text: translate it here, or, if it is right as it is (an abbreviation, the name of a sound), add it to `tests/i18n-uguali.txt`.

Labels that the code composes from a knob label (`LFO velocità`, `Attacco V`, `Livello 1` on the LIVE page and in the SHORTCUT LIVE) are translated by the patterns at the end of `it.js`: `en.js` translates the knob label part through the keys of `it.js`.

## Adding a language

1. Copy `en.js` to, for example, `fr.js`, and translate the values. Change `code` and `name`.
2. Import it in `index.js` and add it to `LANGUAGES`.

The language picker under POWER ON shows one button for each language in `LANGUAGES`.
