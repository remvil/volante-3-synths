# Dati di fabbrica

File da importare in Volante con **BACKUP › IMPORTA** per riportare uno strumento allo stato di
fabbrica. Ogni cartella è uno strumento:

| File | Cosa riporta a fabbrica |
|---|---|
| `synth/synth-fabbrica.json` | MINI: suono corrente, sequencer, i 5 banchi di suoni |
| `poly8/poli8-fabbrica.json` | Poli 8: tutti i programmi (classici nei banchi 1–5, banchi propri vuoti) e la vista STILE V |
| `bass/basso-fabbrica.json` | Basso: preset e giro dimostrativo |
| `drumpad/drumpad-fabbrica.json` | Drumpad: i 10 programmi, le scene e le note dei pad (i campioni caricati restano) |
| `effects/effetti-fabbrica.json` | R-ECHO e TAMBURO condivisi |
| `tutti-gli-strumenti-fabbrica.json` | tutti i file qui sopra insieme |
| `poly8/old.poli8-fabbrica.json` | i 40 vecchi suoni di fabbrica del Poli 8 (OTTONI 5 … SONDA) come programmi tuoi: all'avvio l'app li sposta dal banco 6 in poi |

**Attenzione:** il reset sostituisce anche i suoni salvati da te in quello strumento (per il Poli 8
anche i banchi propri, dal 6 in poi). Prima fai un BACKUP.

`old.poli8-fabbrica.json` non è un reset: è una copia dei vecchi suoni, e importandolo sostituisce
tutti i programmi salvati del Poli 8.

Collegamenti MIDI, pagina LIVE e impostazioni non vengono toccati.

## Come funziona

Ogni file scrive `null` nei dati dello strumento: quando un dato vale `null`, lo strumento riparte
dai suoi dati di fabbrica, che stanno nel codice:

- MINI: `src/modules/instruments/synth/defaults.js` e i banchi in `synth/banks.js`
- Poli 8: `src/modules/instruments/poly8/factory-classics.js` (banchi 1–5, i classici)
- Basso: `src/modules/instruments/bass/presets.js`
- Drumpad: `src/modules/instruments/drumpad/`
- Effetti: i valori predefiniti di ogni motore in `src/modules/effects/`

Se cambi i dati di fabbrica nel codice, questi file restano validi: non contengono i valori, ma
dicono allo strumento di usare quelli di fabbrica.
