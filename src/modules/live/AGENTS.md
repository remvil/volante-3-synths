# Layer live

**Cosa fa:** la pagina LIVE: le **scalette** con i loro pezzi (uno strumento + un programma) e i
post-it, salvate in `v3setlist`. `live-page.js` costruisce la pagina e la sua testata (e i 16 posti
di controllo di `v3live`, visibili solo da MASTER KEYBOARD MAPPING: `mapping-view.js`); `setlist-model.js` sono i dati, senza DOM;
`setlist-store.js` li salva; `programs.js` vede i programmi dei quattro strumenti allo stesso modo;
`setlist-page.js`, `piece-editor.js` e `postit-column.js` sono la pagina; `postit-overlay.js` sono i
post-it sugli strumenti; `program-drop.js` il programma trascinato su LIVE. La SHORTCUT LIVE
(`shortcut-live.js`) mostra e nasconde il cruscotto.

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

- **Una scaletta bloccata non cambia:** il controllo sta in `setlist-model.js`, non solo nei pulsanti.
  Unica eccezione: la posizione dei post-it sugli strumenti (`moveNote`).
- **Un pezzo segue il suo programma** se viene spostato o rinominato (`findProgram`).

## Come aggiungere

- Un tipo di posto nuovo (interruttore, pad...): una funzione che dato l'identificatore disegna il
  posto e applica il valore, senza `if` sparsi nella pagina.
- Una funzione nuova della pagina: un file nuovo in `live/` con il suo `init()`.

## Da evitare

- Scrivere nella `midiMap` senza passare dalle funzioni di `midi/`.
- Cambiare il formato di `v3live` senza conversione.

## Debito

- `live-page.js` (~780 righe) ha tutto dentro `init()`. Va diviso: disegno della fila, salvataggio
  dei posti, LEARN dei posti (oggi con `interceptMidiCC` di `midi/cc.js`).
