# Effetti

Qui stanno gli effetti di Volante e, in futuro, l'equalizzatore: tutto quello che lavora sul suono *dopo* gli strumenti. Ogni effetto ha una cartella sua con tutto dentro.

```
effetti/
├── comuni/              pezzi condivisi tra gli effetti
│   ├── saturazione.js   curva tanh per drive e ripetizioni
│   └── rumore.js        rumore bianco (fruscio, deriva)
├── r-echo/              eco a nastro, tre testine e molla
│   ├── motore.js        il suono: Web Audio, nessuna grafica
│   ├── prova.py         prova automatica del suono
│   ├── NOTE.md          decisioni, collegamento in Volante, domande aperte
│   └── prototipo/
│       └── pagina.html  pagina da suonare con un synth di prova
├── tamburo/             eco a tamburo magnetico, quattro testine e swell
└── ensemble/            coro triplo da string machine
```

## Come si collegano

- **Ensemble**: in serie sullo strumento (per esempio gli archi). Tutto il suono ci passa dentro.
- **R-ECHO e Tamburo**: condivisi, in parallelo. Ogni strumento ha due mandate, ECO 1 ed ECO 2; i ritorni entrano nel master prima di compressore e limiter.
- Tutti hanno BYPASS. Le impostazioni si salvano nel programma con `toJSON()` e si ricaricano con `setAll()`.

## Comandi

| Comando | Cosa fa |
|---|---|
| `npm run prototipo:<nome>` | crea `<nome>/prototipo/index.html`, una pagina unica con dentro il motore (non va nel repository) |
| `npm run test:<nome>` | crea la pagina e lancia `<nome>/prova.py` |
| `npm run test:effetti` | prova tutti gli effetti |

## Aggiungere un effetto

1. Una cartella `<nome>/` con `motore.js`: esporta `DEFAULTS` e `create<Nome>(ac, parametri)` che restituisce almeno `input`, `output`, `set`, `setAll`, `toJSON`, `dispose`.
2. `prototipo/pagina.html` con il segnaposto `<!-- @motore -->`, e il nome globale in `scripts/prototipo-effetto.mjs`.
3. `prova.py` e `NOTE.md`, poi gli script in `package.json`.

## Ancora fuori da qui

Il delay BASE, compressore e limiter del master stanno in `src/js/core/02-audio.js`; gli effetti del drumpad (filtro, drive, riverbero, eco) in `core/06-drumpad.js` e `core/07-drumpad-effetti.js`. Si spostano qui nella fase 2 del refactor, uno alla volta, con le stesse prove degli altri passi. L'equalizzatore non esiste ancora: avrà la sua cartella `eq/`.
