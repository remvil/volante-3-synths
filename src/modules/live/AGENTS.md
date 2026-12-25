# Layer live

**Cosa fa:** la pagina LIVE: le **scalette** con i loro pezzi (uno strumento + un programma) e i
post-it, salvate in `v3setlist`. `live-page.js` costruisce la pagina e la sua testata (display,
MIDI, strumenti, REC, MASTER) e la apre; le viste ci si aggiungono. I 16 posti di controllo, visibili
solo da MASTER KEYBOARD MAPPING (`mapping-view.js`): `control-slots.js` li disegna, `slots-store.js`
li salva in `v3live`, `slot-learn.js` gestisce i loro collegamenti MIDI; il nome dei controlli viene
da `ui/control-catalog.js`. Il display lo scrive solo la vista mostrata, con `setLiveDisplay`.
`setlist-model.js` sono i dati, senza DOM;
`setlist-store.js` li salva; `programs.js` vede i programmi dei quattro strumenti allo stesso modo;
`setlist-page.js`, `piece-editor.js` e `postit-column.js` sono la pagina; `postit-overlay.js` sono i
post-it sugli strumenti; `postit-peek.js` mostra i post-it di un pezzo col mouse sulla sua icona; `program-drop.js` il programma trascinato su LIVE. La SHORTCUT LIVE
(`shortcut-live.js`) mostra e nasconde il cruscotto.
`setlist-nav.js` è il passaggio al pezzo precedente e successivo (◀ ▶, scritta grande per 2 secondi,
anche sul display centrale della SL); `live-dashboard.js` è DASHBOARD LIVE sulla pagina LIVE: **sposta**
lì i controlli dello strumento in uso e li rimette a posto alla chiusura, senza copiarli. I tre
tasti si collegano con LEARN (`addLearnSwitch`, `tg:live:*`).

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

- `control-slots.js` (~440 righe) ridisegna i valori dei posti ogni 250 ms mentre sono mostrati,
  invece di reagire a un cambio del controllo.
- `midi/free-mapping.js` e `midi/midi-log.js` leggono i posti da `slots-store.js` (import da `midi/`
  verso `live/`).
