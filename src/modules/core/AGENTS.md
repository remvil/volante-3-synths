# Layer core

**Cosa fa:** servizi che non sanno niente dell'app. `util.js`: numeri, note e formati (`clamp`,
`clone`, `merge`, `midiNoteToHz`, `noteName`, `formatTime`, `formatHz`, `formatPercent`).
`storage.js`: leggere e scrivere JSON nel browser senza eccezioni (`readJSON`, `writeJSON`).

**Può importare:** niente. È il layer più basso, e oggi lo rispetta.

## Regole

- Niente DOM, niente audio, niente `window`, niente stato: solo funzioni che ricevono un input e
  restituiscono un output (`storage.js` è l'unica eccezione, ed è il suo compito).
- Gli errori di lettura e scrittura si gestiscono qui: chi chiama riceve il valore di riserva, non
  un'eccezione.
- Una funzione entra in `util.js` solo se la usano almeno due layer diversi. Se serve a un solo
  strumento, sta nello strumento.

## Come aggiungere

- Una funzione di calcolo: pura, con un commento di una riga e un controllo in `tests/`.
- Un nuovo tipo di accesso al salvataggio (vedi «Debito»): in `storage.js`, con la stessa regola
  «nessuna eccezione verso il chiamante».

## Da evitare

- Importare da qualunque altro layer.
- Funzioni con effetti nascosti (scrivere nel DOM, salvare) dentro `util.js`.

## Debito

`storage.js` sa leggere e scrivere solo JSON. Mancano le funzioni per una stringa semplice, per
cancellare una chiave e per elencare le chiavi `v3...` (servono al backup). Per questo 12 file usano
ancora `localStorage` direttamente: `storage/backup.js`, `storage/backup-choice.js`,
`audio/engine.js`, `ui/dock.js`, `ui/language.js`, `ui/program-menu.js`, `live/shortcut-live.js`,
`midi/keyboards.js`, `instruments/poly8/views.js`, `instruments/bass/demo-riffs.js`,
`instruments/synth/autosave.js`, `instruments/synth/panel.js`. Quando si aggiungono le funzioni
mancanti, quei file passano a usarle; il codice nuovo le usa da subito.
