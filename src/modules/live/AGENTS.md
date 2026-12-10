# Layer live

**Cosa fa:** la pagina LIVE (`live-page.js`): fino a 16 posti, ognuno collegato a un controllo di
uno dei quattro strumenti e, se c'è, a un controllo della tastiera; salvati in `v3live`. La
SHORTCUT LIVE (`shortcut-live.js`): mostra e nasconde il cruscotto.

**Può importare:** i layer sotto, `midi/` (per i collegamenti), `ui/`, `src/i18n/`.

## Regole

- **Un posto ha due parti:** la destinazione (identificatore stabile del controllo, dal
  `knobRegistry`) e la sorgente (il CC: nella `midiMap` di `midi/` la chiave è `canale:CC` e il valore è
  `live:...`).
  La pagina LIVE non suona: cambia il valore del controllo attraverso il controllo stesso.
- Una modifica a un posto è un'operazione sola: si salva tutto quello che cambia o niente. Se un
  LEARN viene annullato o scade, il posto resta com'era.
- La destinazione si cambia anche senza tastiera; il CC si impara solo con un dispositivo collegato
  (vedi «LEARN con e senza tastiera» in `midi/AGENTS.md`).
- Un posto il cui controllo non esiste più (strumento cambiato, programma diverso) si mostra vuoto,
  non sparisce dai dati.

## Come aggiungere

- Un tipo di posto nuovo (interruttore, pad...): una funzione che dato l'identificatore disegna il
  posto e applica il valore, senza `if` sparsi nella pagina.
- Una funzione nuova della pagina: un file nuovo in `live/` con il suo `init()`.

## Da evitare

- Scrivere nella `midiMap` senza passare dalle funzioni di `midi/`.
- Cambiare il formato di `v3live` senza conversione.

## Debito

- `live-page.js` (~780 righe) ha tutto dentro `init()` e avvolge `midiCC` con `replaceMidiCC` per
  il LEARN dei posti. Va diviso: disegno della fila, salvataggio dei posti, LEARN dei posti.
- `shortcut-live.js` usa `localStorage` direttamente (vedi il debito di `core/`).
