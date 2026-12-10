# Layer effects

**Cosa fa:** gli effetti. Ogni effetto ha un **motore** (`engine.js`: solo Web Audio) e, se si
regola dalla finestra EFFETTI, un **pannello** (`panel.js`: il cruscotto). `rack.js` collega gli
strumenti agli effetti (striscia per strumento, ensemble in serie, mandate ECO 1 ed ECO 2);
`index.js` riunisce tutto in `volanteFx`; `fx-window.js` è la finestra EFFETTI. Cartelle:
`echo/r-echo`, `echo/drum-echo`, `modulation/ensemble`, `dynamics` (compressore e limiter del
master), `drumpad` (effetti del drumpad), `common` (gate, rumore, saturazione, kit dei pannelli).
Dettagli e grafo: `README.md` e i `NOTES.md` di ogni effetto.

**Può importare:**
- i motori (`engine.js`) e `common/`: solo `core/` e `common/`. Non sanno chi li usa.
- pannelli e `fx-window.js`: in più `components/`, `ui/dom.js`, `ui/toast.js`, gli agganci di
  `ui/screens.js`, `src/i18n/`.

## Regole

- **Un motore non tocca il DOM** e non importa da strumenti, MIDI o interfaccia. Riceve un
  `BaseAudioContext`, restituisce i suoi nodi di ingresso e uscita e un oggetto con `set`, `setAll`,
  `toJSON`. Così si prova anche con un `OfflineAudioContext`, come fanno i `test.py`.
- I ritorni degli effetti entrano nel master prima del compressore.
- R-ECHO e TAMBURO sono condivisi (uno solo per tutta l'app, impostazioni in `v3fx`); ogni strumento
  ha le sue mandate e il suo ensemble, salvati nel programma.
- I nodi si creano una volta, quando parte l'audio. Niente nodi per nota.
- Ogni effetto con un pannello ha un `test.py` che `npm run test:effects` lancia.

## Come aggiungere

- Un effetto nuovo: una cartella con `engine.js`, `panel.js`, `test.py`, `NOTES.md`, sul modello
  di un effetto simile. Poi va collegato in `rack.js` (dove entra il segnale), esportato da
  `index.js` e aggiunto alla finestra EFFETTI, e il suo test va aggiunto a `test:effects` in
  `package.json`.
- Un controllo nuovo nel cruscotto: con il kit di `common/panel-kit.js`, collegabile con LEARN come
  gli altri.

## Da evitare

- Leggere `synthParams`, `polyParams` o altri stati di strumento da un motore: i valori arrivano
  da `rack.js` con `apply(params)`.
- Animazioni con `requestAnimationFrame` di `window`: nei pannelli che si staccano si usa
  `animate(el, fn)` di `common/panel-kit.js`.

## Debito

- Non c'è un registro degli effetti: aggiungerne uno richiede di toccare `rack.js`, `index.js` e la
  finestra. Quando gli effetti saranno di più (EQ, #20) conviene un elenco unico da cui rack e
  finestra leggono.
- `fx-window.js` importa `learnMode` (`midi/map.js`) e `armKnobForLearn` (`midi/learn-arm.js`):
  come per le manopole, il LEARN andrebbe passato come opzione.
- `dynamics/` e `drumpad/` non hanno `test.py`: sono coperti da `tests/smoke.py`.
