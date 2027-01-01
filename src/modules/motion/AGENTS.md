# Layer motion

**Cosa fa:** riconosce le mani davanti alla telecamera. `hand-tracker.js` apre la telecamera e passa
i fotogrammi a `hand-worker.js`, che li analizza con MediaPipe Hands in un thread suo. `probe.js` è
la prova tecnica (`await volante.motionProbe(20)` dalla console): si toglie a lavoro finito.

**Può importare:** niente, per ora.

## Regole

- **L'analisi non gira mai nella pagina.** Ogni fotogramma la bloccherebbe, e con lei MIDI,
  sequencer e display. Per questo c'è il worker.
- Il worker è testo dentro la pagina (`handWorkerSrc` in `src/index.html`), come quello del Poli 8.
- I file di MediaPipe (16 MB, licenza Apache 2.0) arrivano da npm: `npm run build` li copia in
  `app/lib/hands/`, che non sta nel repository.
- Le immagini della telecamera non escono dal computer. `main.js` permette la telecamera, non il microfono.
