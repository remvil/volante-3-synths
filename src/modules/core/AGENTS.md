# Layer core

**Cosa fa:** servizi che non sanno niente dell'app. `util.js`: numeri, note e formati (`clamp`,
`clone`, `merge`, `midiNoteToHz`, `noteName`, `formatTime`, `formatHz`, `formatPercent`).
`storage.js`: salvare nel browser senza eccezioni (`readJSON`, `writeJSON` per i dati, `readText`,
`writeText` per un testo semplice, `removeKey`, `listKeys` per il backup). `hooks.js`: gli agganci
(`createHook`), con cui un modulo lascia che altri aggiungano qualcosa a un suo punto.

**Può importare:** niente. È il layer più basso, e oggi lo rispetta.

## Regole

- Niente DOM, niente audio, niente `window`, niente stato: solo funzioni che ricevono un input e
  restituiscono un output (`storage.js` e `hooks.js` sono le eccezioni, ed è il loro compito).
- Gli errori di lettura e scrittura si gestiscono qui: chi chiama riceve il valore di riserva, non
  un'eccezione.
- Una funzione entra in `util.js` solo se la usano almeno due layer diversi. Se serve a un solo
  strumento, sta nello strumento.

## Come aggiungere

- Una funzione di calcolo: pura, con un commento di una riga e un controllo in `tests/`.
- Un nuovo tipo di accesso al salvataggio: in `storage.js`, con la stessa regola «nessuna eccezione
  verso il chiamante». Fuori da `core/` nessun file usa `localStorage` direttamente.
- Un punto dell'app che altri moduli devono estendere: un aggancio con `createHook()` nel modulo
  proprietario, che esporta `afterX(fn)`, `beforeX(fn)` o `interceptX(fn)` (vedi `AGENTS.md` alla
  radice). Non si sostituisce una funzione di un altro modulo.

## Da evitare

- Importare da qualunque altro layer.
- Funzioni con effetti nascosti (scrivere nel DOM, salvare) dentro `util.js`.

## Debito

Nessuno. (Fino alla V2.9.0 dodici file usavano `localStorage` direttamente: ora passano tutti da
`storage.js`.)
