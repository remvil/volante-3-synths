# Effects

Everything that works on the sound *after* the instruments: the echoes, the modulation effects and,
later, the equaliser. Each effect has its own folder with everything inside it. The interface
labels on the prototype pages are still in Italian, as they are in the app.

```
effects/
├── README.md               this file
├── rack.js                 how the effects plug into Volante (strips, sends, shared echoes)
├── common/                 shared pieces: soft saturation, white noise, panel kit
├── dynamics/engine.js      end of the master: compressor, make-up gain, master volume, limiter
├── drumpad/engine.js       the SAMP effects: filter, drive, echo, reverb (the knobs are in the SAMP)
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

Future categories: `eq/` for the equaliser, `reverb/` if the spring is split out of R-ECHO, and
more modulation effects (flanger, phaser) in `modulation/`.

## How the effects connect (in Volante since the v2.9.0-effetti branch)

`rack.js` builds the rack; `src/modules/audio/engine.js` creates it with the audio (`fxRack`) and
the FX window is `fx-window.js`. `index.js` gathers what the window needs into one object (`volanteFx`).

- **R-ECHO and drum echo** are shared, in parallel. Each instrument (Synth, Poli 8, Basso) has two sends, ECHO 1 and ECHO 2. Their returns enter the master before the compressor and the limiter.
- **Ensemble** is in series on the instrument: it sits after the voice and before the echo sends. While it is on, the dry sound drops to 60%.
- **Saving.** Sends and ensemble belong to the instrument's program (`params.fx`); a program without them has the sends at zero and the ensemble off. The R-ECHO and drum settings are shared and saved on their own (`v3fx`, also in the backup).
- BYPASS (R-ECHO) stops the input without cutting the tails.
- **The SAMP** keeps its own effects (`drumpad/engine.js`), saved in the drumpad program; their knobs stay in the SAMP screen (`instruments/drumpad/effects.js`), because they belong to its views and scenes.
- **The old tape echo** of the MINI and of the POLI was removed in 2.9.0. Its values (`dTime`, `dFb`, `dMix`) stay in the saved programs, so older versions can still read them.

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
