# Effects

Everything that works on the sound *after* the instruments: the echoes, the modulation effects and,
later, the equaliser. Each effect has its own folder with everything inside it. The interface
labels on the prototype pages are still in Italian, as they are in the app.

```
effects/
├── README.md               this file
├── common/                 shared pieces: soft saturation, white noise
├── echo/                   delay effects
│   ├── r-echo/             R-ECHO: three-head tape echo with a spring reverb
│   │   ├── engine.js       the sound: Web Audio, no graphics
│   │   ├── test.py         automatic test of the sound
│   │   ├── NOTES.md        decisions, how it plugs into Volante, open questions
│   │   └── prototype/
│   │       └── page.html   test page with a simple synth
│   └── drum-echo/          TAMBURO: magnetic-drum echo with four heads and swell
└── modulation/             time-varying effects
    └── ensemble/           ENSEMBLE: triple chorus in the style of string machines
```

Future categories: `eq/` for the equaliser, `reverb/` if the spring is split out of R-ECHO,
`dynamics/` for the compressor and limiter, and more modulation effects (flanger, phaser) in `modulation/`.

## How the effects connect

- **R-ECHO and drum echo** are shared, in parallel. Each instrument has two sends, ECHO 1 and ECHO 2. Their returns enter the master before the compressor and the limiter.
- **Ensemble** is in series on the instrument: it sits after the voice and before the echo sends.
- Each engine saves and loads its own state through `toJSON()` and `setAll(obj)`, so it lives in the program (bank).
- BYPASS turns an effect off without cutting its tails.

## Working on an effect

Commands are run from the repository root:

| Command | What it does |
|---|---|
| `npm run prototype:<name>` | builds `<folder>/prototype/index.html`, one page with the engine inside (not committed) |
| `npm run test:<name>` | builds the page, then runs `<folder>/test.py` |
| `npm run test:effects` | runs the tests of all the effects |

The names are `r-echo`, `drum-echo` and `ensemble`.

To add an effect:

1. Create a folder in the right category, with `engine.js`. It exports `DEFAULTS` and `create<Name>(ac, params)`, which returns at least `input`, `output`, `set`, `setAll`, `toJSON` and `dispose`.
2. Add `prototype/page.html` with the placeholder `<!-- @engine -->`, and register the global name and folder in `scripts/build-prototype.mjs`.
3. Add `test.py` and `NOTES.md`, then the scripts in `package.json`.

## Not yet moved

The base delay, the compressor and the limiter of the master live in `src/js/core/02-audio.js`. The drumpad effects (filter, drive, reverb, echo) live in `src/js/core/06-drumpad.js` and `src/js/core/07-drumpad-effetti.js`. They will move here one at a time, with the same tests as the other steps.
