# R-ECHO in Volante: come si integra

Ramo `feature/r-echo`, nato da `feature/refactor-codice`. Come il refactor, non va su test o main prima di averlo provato bene.

## Cosa c'è già

| File | Cosa fa |
|---|---|
| `engine.js` | Il motore audio, senza grafica. `createREcho(ac, parametri)` restituisce `input`, `output`, `analyser` (per il VU), `set`, `setAll`, `toJSON`, `tap`, `headTimes`. |
| `prototype/page.html` | Il prototipo: cruscotto R-ECHO e un synth di prova. Usa solo il modulo. |
| `scripts/build-prototype.mjs` | `npm run prototype:r-echo` crea `prototype/index.html`, una sola pagina con dentro il motore (non va nel repository). |
| `test.py` | `npm run test:r-echo`: manda un colpo nell'eco e controlla tempi delle testine, calo delle ripetizioni (25%, 50%, 95%), solo molla nel modo 12, distanze d'epoca e salvataggio. |

## Decisioni prese

- **Una sola eco condivisa.** Ogni strumento ha una manopola ECO, cioè la sua mandata verso l'eco. Il ritorno entra nel master prima di compressore e limiter. La manopola Eco del Poli 8 diventa la sua mandata.
- **L'eco attuale resta** con il nome «BASE».
- **Tutto si salva nel programma (banco).** Sia la mandata dello strumento sia le impostazioni dell'eco (modo, velocità, ripetizioni, livelli…) sono parametri del programma, salvati solo quando si preme SALVA. Cambiando programma si caricano quelli del nuovo programma. Un programma che non li ha salvati ha mandata a zero, quindi l'eco si stacca, e l'eco torna ai valori iniziali (`DEFAULTS`).
- **Cruscotto** basso e rettangolare su due file:
  - in alto: finestra del nastro con le testine nella loro posizione vera, sotto INGRESSO e USCITA; al centro il VU a lancetta e il MODO, con i dettagli passando il mouse; a destra VELOCITÀ, RIPETIZIONI con il feedback, ECO LEVEL, RIVERBERO, TAP, BYPASS, 1·2·3 / D'EPOCA;
  - in basso, cursori orizzontali: DRIVE, WOW E FLUTTER, AMPIEZZA ECO, SATURAZIONE, BASSI, ACUTI, USURA NASTRO, FRUSCIO.

## Passi per portarlo dentro (fatti nella V2.9.0; i nomi dei file sono quelli di allora)

1. `bridge.js`: importare `createREcho` e renderlo disponibile al codice vecchio.
2. In `02-audio`: creare l'eco una volta sola, dopo l'avvio dell'audio, e collegarne l'uscita al master prima del compressore.
3. Per ogni strumento: un nodo mandata collegato a `eco.input`, più una manopola ECO nel suo pannello. Per il Poli 8 la manopola Eco esistente diventa la mandata.
4. Programmi: aggiungere `ecoSend` e `rEcho` (cioè `eco.toJSON()`) ai dati salvati. Al cambio di programma chiamare `eco.setAll(prog.rEcho)` (con `undefined` tornano i valori iniziali) e impostare la mandata.
5. Schermata dell'eco: portare il cruscotto del prototipo come componente in `src/modules/componenti/`, usando la manopola di Volante.
6. MIDI Learn: registrare le manopole dell'eco in `knobRegistry` come le altre.
7. Prove: smoke, MPK, SL, `test:r-echo`, il confronto con main e la prova a orecchio.

## Ancora da verificare con Marcello

- Ordine dei modi da 5 a 11 (`MODES`).
- Distanze «d'epoca» tra le testine (`RATIOS.old`).
- Suono della molla: per ora è una risposta sintetica, non una molla registrata.

## Stato (6 dic 2026)

Collegato in Volante sul ramo `v2.9.0-effetti`: vedi `src/modules/effects/README.md` e `rack.js`. Diverso da quanto previsto qui sopra: le impostazioni di R-ECHO e TAMBURO sono condivise e si salvano a parte (`v3fx`), non nel programma; nel programma di ogni strumento ci sono le mandate e l'ensemble. Il cruscotto grafico dei prototipi non è ancora portato: per ora la finestra EFFETTI usa le manopole di Volante.
