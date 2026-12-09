# TAMBURO: eco a tamburo magnetico

Ramo `feature/r-echo`, accanto a R-ECHO. Come R-ECHO, non va su test o main prima di averlo provato bene.

## Cos'è

Un'eco come quelle a tamburo magnetico italiane degli anni '60: un tamburo che gira con una testina di registrazione e quattro di lettura alla stessa distanza, quindi ripetizioni a T, 2T, 3T, 4T. Suono più scuro e morbido del nastro: niente wow del nastro, solo una leggera oscillazione del motore e pochissimo fruscio. Lo SWELL rimanda al tamburo la somma di tutte le testine: le ripetizioni si sommano e la coda cresce prima di spegnersi.

| File | Cosa fa |
|---|---|
| `engine.js` | Il motore audio, senza grafica. `createDrumEcho(ac, parametri)` restituisce `input`, `output`, `analyser` (per il VU), `params`, `set`, `setAll`, `toJSON`, `headTimes`, `tap`, `dispose`. |
| `prototype/page.html` | Il prototipo: cruscotto TAMBURO e lo stesso synth di prova di R-ECHO. |
| `scripts/build-prototype.mjs` | `npm run prototype:tamburo` crea `prototype/index.html`, una sola pagina con dentro il motore (non va nel repository). |
| `test.py` | `npm run test:drum-echo`: tempi delle quattro testine, nessun suono prima della testina, calo delle ripetizioni (25%, 50%, 95%), SWELL che fa crescere e allungare la coda e poi la lascia spegnere, salvataggio dei parametri. |

## Parametri

Tutti tra 0 e 1, salvo le testine.

| Chiave | Pannello | Cosa fa |
|---|---|---|
| `h1`…`h4` | TESTINE 1–4 | Testine di lettura accese (vero / falso), in qualunque combinazione. |
| `speed` | VELOCITÀ | Tempo della testina 1: da 300 ms (sinistra, lento) a 75 ms (destra, veloce). Le altre a 2T, 3T, 4T. |
| `repeat` | RIPETIZIONI | Feedback delle testine accese, stessa curva di R-ECHO: dolce fino a metà, si autoalimenta solo oltre l'85%. Compensato per saturazione e numero di testine. |
| `swell` | SWELL | Feedback in più dalla somma delle quattro testine: la coda sboccia. Riempie solo lo spazio lasciato dalle RIPETIZIONI, quindi da solo non fa partire il tamburo. |
| `level` | LIVELLO | Livello del ritorno. |
| `drive` | DRIVE | Saturazione del preamplificatore. |
| `tone` | TONO | 0 scuro, 1 chiaro: passa-basso del giro e dell'uscita. |
| `wobble` | OSCILLAZIONE MOTORE | Deriva lenta della velocità, uguale per tutte le testine. |
| `width` | AMPIEZZA | Testine sparse nello stereo, più un piccolo ritardo sul canale destro. |

## Come si collega in Volante

Stesso schema di R-ECHO (vedi `src/modules/effects/echo/r-echo/NOTES.md`):

- un solo tamburo condiviso, creato dopo l'avvio dell'audio; il ritorno entra nel master prima di compressore e limiter;
- ogni strumento ha una manopola di mandata collegata a `tamburo.input`;
- nel programma (banco) si salvano la mandata di ogni strumento e `tamburo.toJSON()`; al cambio di programma `tamburo.setAll(prog.tamburo)` (con `undefined` tornano i `DEFAULTS`);
- il cruscotto va portato come componente in `src/modules/componenti/` e le manopole registrate in `knobRegistry` per il MIDI Learn.

## Domande aperte

- TAMBURO si aggiunge a R-ECHO (due mandate per strumento) o si sceglie uno dei due effetti per programma?
- TONO: 0 scuro e 1 chiaro va bene, o si preferisce una manopola «scurezza» al contrario?
- SWELL: per ora è un giro di feedback in più dalla somma delle testine, sempre attivo in proporzione alla manopola. Gli apparecchi d'epoca lo hanno spesso come selettore RIPETIZIONE / SWELL: da sentire a orecchio con la band se serve anche il selettore.
- L'«attacco lento» dello swell viene dal sommarsi delle ripetizioni sulle quattro testine. Un vero inviluppo (lo swell che si apre piano mentre si suona) si può aggiungere, ma rende il comportamento dipendente dal volume d'ingresso.
- Chrome a volte ritarda di 128 campioni (2,7 ms) uno dei percorsi del giro di feedback quando ci sono più testine: a orecchio non si sente, ma la prova usa un colpo a 750 Hz per non esserne disturbata. Lo stesso vale probabilmente per R-ECHO.
- Manca un BYPASS come in R-ECHO: va aggiunto se il pannello di Volante lo vuole su ogni effetto.

## Stato (6 dic 2026)

Collegato in Volante sul ramo `v2.9.0-effetti`: vedi `src/modules/effects/README.md` e `rack.js`. Diverso da quanto previsto qui sopra: le impostazioni di R-ECHO e TAMBURO sono condivise e si salvano a parte (`v3fx`), non nel programma; nel programma di ogni strumento ci sono le mandate e l'ensemble. Il cruscotto grafico dei prototipi non è ancora portato: per ora la finestra EFFETTI usa le manopole di Volante.
