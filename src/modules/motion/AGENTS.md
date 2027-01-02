# Layer motion

**Cosa fa:** MOTION TRACKING, i comandi con le mani davanti alla telecamera.

| File | Cosa fa |
|---|---|
| `motion.js` | pulsante accanto a DASHBOARD LIVE, accende e spegne tutto |
| `hand-tracker.js` | apre la telecamera e passa i fotogrammi al worker |
| `hand-worker.js` | riconosce le mani con MediaPipe Hands, in un thread suo |
| `gestures.js` | dai punti delle mani ai gesti: solo calcoli, niente pagina né audio |
| `hand-knobs.js` | pollice e indice uniti = taglio, pollice e medio uniti = eco |
| `hand-commands.js` | indice alzato e indice e medio alzati = programma, mano aperta che scorre = scaletta (verso sinistra il pezzo dopo, come girare pagina) |
| `motion-overlay.js` | immagine trasparente sopra la tastiera, con le mani disegnate |
| `overlay-frame.js` | posto, grandezza e opacità dell'immagine, salvati in `v3motion` |

**Può importare:** `core`, `midi`, `live`, `instruments`, `ui`, `src/i18n/`. Nessuno importa da qui, tranne `main.js` e
`console.js`. È un layer che orchestra.

## Regole

- **Il riconoscimento non gira mai nella pagina.** Ogni fotogramma la bloccherebbe, e con lei MIDI,
  sequencer e display. Per questo c'è il worker.
- Il worker è testo dentro la pagina (`handWorkerSrc` in `src/index.html`), come quello del Poli 8.
- I file di MediaPipe (16 MB, licenza Apache 2.0) arrivano da npm: `npm run build` li copia in
  `app/lib/hands/`, che non sta nel repository.
- Le immagini non escono dal computer. `main.js` permette la telecamera, non il microfono.
- La telecamera si accende solo con il pulsante, mai da sola all'avvio.
- **Una manopola non salta:** il gesto parte dal valore che trova. Sotto la linea (`LINE`) le mani
  suonano e i gesti non valgono.
- Prove: `python3 tests/motion.py`, con mani finte mandate a `volante.onHandsFrame`.
