# Refactor, fase 2: moduli JavaScript e cartelle per funzionalità

Issue: #18. Ramo: `refactor-fase-2` (nato da `v2.9.0-effetti`).

## Da dove partiamo

Dopo la fase 1 il codice è in `src/`, ma i 28 script di `src/js/` (circa 13.300 righe) sono ancora
"classici": si vedono tra loro solo attraverso variabili globali, e i file seguono la storia delle
versioni (`core/` più le `estensioni/` aggiunte versione dopo versione). Le parti nuove (manopola,
lingue, effetti) sono già moduli con `import` / `export` in `src/modules/`, riuniti da esbuild.

## Come si sposta il codice, senza rompere niente

Il ponte (`src/modules/bridge.js`) è il passaggio: importa i moduli e li rende visibili come
variabili globali agli script vecchi. Quindi ogni pezzo si sposta così:

1. il pezzo va in un modulo di `src/modules/<area>/`, con nomi e commenti in inglese;
2. il ponte lo esporta con lo stesso nome che usavano gli script vecchi;
3. lo si toglie dallo script vecchio;
4. `npm test` e `npm run test:effects` devono restare verdi, poi commit.

Quando uno script vecchio resta vuoto, si toglie da `src/index.html`. Quando nessuno script vecchio
usa più un nome globale, lo si toglie dal ponte e i moduli lo importano direttamente.

Una regola importante: un modulo non può usare le variabili degli script vecchi mentre viene
caricato (il ponte si carica prima di loro), solo dentro funzioni chiamate dopo.

## Struttura di arrivo

```
src/
├── index.html          pagina con i segnaposto
├── css/
├── i18n/               testi, un file per lingua
├── modules/
│   ├── bridge.js       ponte verso gli script vecchi (si svuota man mano)
│   ├── core/           servizi comuni: numeri, note, salvataggio, stato
│   ├── components/     manopola, selettore, ruota, fader, tastiera
│   ├── audio/          contesto audio, master, compressore, limiter, registratore
│   ├── midi/           ingressi, MIDI Learn, mappature, tastiere (49SL, MPK, VOX, altra)
│   ├── instruments/    synth/, poly8/, bass/, drumpad/
│   ├── effects/        echo/, modulation/, common/ (e in futuro eq/, dynamics/)
│   ├── live/           pagina LIVE, SHORTCUT LIVE
│   └── storage/        backup, import, programmi e banchi
└── audio/              worklet del Poli 8
```

## Passi

| # | Passo | Stato |
|---|---|---|
| 1 | Cartelle in inglese: `moduli/` → `modules/`, `ponte.js` → `bridge.js`, `componenti/manopola.js` → `components/knob.js` | fatto |
| 2 | Servizi comuni in `modules/core/util.js`: `clamp`, `clone`, `merge`, `midiNoteToHz`, nomi delle note, formati di tempo, frequenza e percentuale | fatto |
| 3 | Dati di fabbrica del Synth in `modules/instruments/synth/defaults.js`: valori iniziali, preset, passi del sequencer | fatto |
| 4 | Salvataggio: `modules/core/storage.js` (`readJSON`, `writeJSON`: leggere e scrivere JSON nel browser senza errori), usato al posto di 44 `try/localStorage` ripetuti | fatto |
| 5 | Componenti: selettore (`components/segmented.js`), ruota (`components/wheel.js`), fader del master (`components/fader.js`) e tastiera a schermo (`components/keyboard.js`, una sola per Synth, Poli 8 e Basso al posto di tre copie) | fatto |
| 6 | Audio: contesto, master, compressore e limiter; poi registratore; eco BASE in `effects/` | da fare |
| 7 | MIDI: ingressi, MIDI Learn, mappature, profili delle tastiere, display della SL MkIII | da fare |
| 8 | Strumenti, uno alla volta: Basso, Synth, Poli 8, Drumpad (i più lunghi divisi in più file) | da fare |
| 9 | Pagina LIVE, SHORTCUT LIVE, menu dei programmi, backup | da fare |
| 10 | Riunire le funzioni modificate da più file (`onMidi`, `setScreen`) in un punto solo, con agganci espliciti | da fare |
| 11 | Testi tramite `t("chiave")` al posto della traduzione al volo dei testi italiani | da fare, insieme ai passi 5–9 |
| 12 | Svuotare il ponte: i moduli si importano tra loro, niente più variabili globali | da fare |

Ogni funzione spostata riceve un commento che dice cosa fa. Il comportamento non cambia: dove un
passo cambia qualcosa di visibile lo si dice nel commit e nel CHANGELOG.
