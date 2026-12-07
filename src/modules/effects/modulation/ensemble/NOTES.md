# ENSEMBLE: note

Il coro triplo delle string machine anni '70: prende un suono d'archi sintetico (due seghe, attacco lento) e lo allarga, lo fa «respirare». È l'effetto che serve per gli archi alla Piccioni / Morricone e per i pad della library music.

## Cosa c'è

| File | Cosa fa |
|---|---|
| `engine.js` | Il motore audio, senza grafica. `createEnsemble(ac, parametri)` restituisce `input`, `output`, `analyser` (sull'uscita), `params`, `set`, `setAll`, `toJSON`, `lfoHz`, `dispose`. |
| `prototype/page.html` | Il prototipo: cruscotto ENSEMBLE e il synth di prova di R-ECHO, con l'attacco lento. |
| `scripts/build-prototype.mjs` | `npm run prototype:ensemble` crea `prototype/index.html`, una sola pagina con dentro il motore (non va nel repository). |
| `test.py` | `npm run test:ensemble`: manda un La a 440 Hz e controlla uscita, solo effetto, stereo, periodo dei modi I e II, VELOCITÀ, TONO, FRUSCIO, LIVELLO a zero dal primo campione, salvataggio. |

## Come funziona

Tre linee di ritardo da 10 ms (fra circa 5 e 15 ms), messe a sinistra, al centro e a destra. Ogni linea è mossa da due LFO, sfasati di 120° fra le linee: uno lento (0,62 Hz, il coro largo) e uno veloce (6 Hz, il tremolio). L'uscita è solo effetto.

## Parametri (si salvano nel programma)

| Chiave | Pannello | Valori | Iniziale |
|---|---|---|---|
| `mode` | MODO | `"I"` lento, `"II"` veloce, `"I+II"` insieme | `"I+II"` |
| `depth` | PROFONDITÀ | 0–1: lento fino a ±4 ms, veloce fino a ±0,35 ms | 0,6 |
| `rate` | VELOCITÀ | 0–1: da 0,6× a 1,7× su entrambi i LFO | 0,5 |
| `width` | AMPIEZZA STEREO | 0 mono (sinistra = destra), 1 linee tutte aperte | 0,7 |
| `tone` | TONO | 0 scuro (2 kHz), 1 aperto (14 kHz), come i chip a secchiello | 0,45 |
| `noise` | FRUSCIO | 0–1, molto leggero | 0,1 |
| `level` | LIVELLO | 0–1 | 0,8 |

## Come si collega in Volante

In serie sullo strumento, non a mandata: il coro fa parte del suono stesso degli archi. Ogni strumento che lo usa ha il suo ensemble (`createEnsemble` per strumento), messo dopo la voce e prima delle mandate ECO 1 ed ECO 2, così gli eco ricevono già il suono col coro. Il motore esce solo con l'effetto: in serie va affiancato al suono dritto con un mix (o il coro sostituisce il dritto, come sulle string machine: da decidere a orecchio). BYPASS = suono pulito. Nel programma: `ensemble` (cioè `ens.toJSON()`) e acceso/spento. Al cambio di programma: `ens.setAll(prog.ensemble)`; se manca tornano i `DEFAULTS` e l'effetto è spento. Le manopole vanno registrate in `knobRegistry` per il MIDI Learn.

## Domande aperte

- Velocità e profondità dei due LFO sono una prima taratura: vanno provate a orecchio sul Poli 8.
- Ensemble prima o dopo R-ECHO? Per ora sono due mandate parallele; nelle string machine il coro viene prima dell'eco, quindi forse serve anche una mandata ensemble → eco.
- Serve un BYPASS sul pannello come in R-ECHO, o basta la mandata a zero?
- Con il master in mono (alcuni locali) va controllato come suona la somma delle tre linee.
- Il cruscotto va portato in `src/modules/componenti/` con la manopola di Volante, come quello di R-ECHO.

## Stato (6 dic 2026)

Collegato in Volante sul ramo `v2.9.0-effetti`: vedi `src/modules/effects/README.md` e `rack.js`. Diverso da quanto previsto qui sopra: le impostazioni di R-ECHO e TAMBURO sono condivise e si salvano a parte (`v3fx`), non nel programma; nel programma di ogni strumento ci sono le mandate e l'ensemble. Il cruscotto grafico dei prototipi non è ancora portato: per ora la finestra EFFETTI usa le manopole di Volante.
