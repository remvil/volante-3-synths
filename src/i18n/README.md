# Languages (i18n)

The texts of the interface, one file per language, all with the same keys.

```
i18n/
├── index.js   the list of languages, t(key), and two helpers for names (sourceText, tName)
├── it.js      Italian: the first language
└── en.js      English
```

Each file has `strings`: the texts under keys grouped by area (`nav.bass`, `poly.programs`,
`msg.cancelled`, `effects.rEcho.springOnly`…). A text with variable parts has `{1}`, `{2}`… in it,
under a `fmt.` key: `t("fmt.programSaved", "1·2", name)` gives "Programma 1·2 salvato: …".

## How it works

- The code asks for every text with `t("key")`. In `src/index.html` the fixed texts carry their key in
  `data-i18n` (and `data-i18n-title`, `data-i18n-aria-label`, `data-i18n-placeholder`); at start
  `staticTexts()` in `src/modules/ui/language.js` writes them in the chosen language, before the
  panels are built.
- The language is read once per page. The picker under POWER ON (IT, EN…) saves it in `v3lang` and
  reloads the page.
- **Knob ids stay Italian.** A knob id is made from its Italian label (`filt:Taglio:0`) and is saved in
  the MIDI links and in the LIVE page. The knob and the EFFETTI window build it with
  `sourceText(label)`, so the ids are the same in every language. `tests/i18n.py` checks it.
- **Factory names stay Italian** in the saved data (the pad MOTORE, the sound OTTONI 5, the scene
  SOTTOSUOLO): where they are shown, `tName(name)` gives them in the chosen language. A name the player
  writes stays as it is.
- The texts sent to the 49SL display stay as they are: they are short names fixed for that screen.

## Adding a text

Add the key to `it.js` and to every other language file, with the same `{1}`, `{2}…`, then use
`t("key")` in the code or `data-i18n="key"` in `src/index.html`. `npm test` (tests/i18n.py) fails if a
language has missing or extra keys, or different `{1}`, `{2}…`.

`npm test` also opens the app in Italian and in English, takes the same tour (screens, drumpad EDIT and
FX, LEARN, ?, the EFFETTI window, BACKUP, SALVA IN, the LIVE page) and fails on any visible text that
stays the same in both languages. If it reports a text: give it a key here, or, if it is right as it
is (an abbreviation, the name of a sound), add it to `tests/i18n-uguali.txt`.

## Adding a language

1. Copy `en.js` to, for example, `fr.js`, and translate the values. Change `code` and `name`.
2. Import it in `index.js` and add it to `LANGUAGES`.

The language picker under POWER ON shows one button for each language in `LANGUAGES`.
