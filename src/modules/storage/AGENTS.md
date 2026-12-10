# Layer storage

**Cosa fa:** il BACKUP e l'IMPORTA di tutto (`backup.js`: impostazioni e campioni) o scegliendo
cosa (`backup-choice.js`: Synth, Poli 8, Drumpad, Basso, LIVE, MIDI, impostazioni, campioni), e lo
spostamento e la copia di programmi e banchi trascinandoli (`program-drag.js`). Il salvataggio di
base sta in `core/storage.js`.

**Può importare:** i layer sotto, `midi/`, `ui/`, `src/i18n/`.

## Regole

- **Il backup contiene tutto quello che la persona ha salvato.** Una chiave `v3...` nuova va
  aggiunta alla scelta di `backup-choice.js` nello stesso commit in cui nasce.
- **L'importazione accetta i backup delle versioni precedenti.** Una chiave vecchia si converte,
  non si scarta. Un backup che contiene una chiave sconosciuta la conserva.
- **Prima di sovrascrivere si chiede.** Importare o spostare su un posto occupato mostra una
  conferma.
- Spostare un programma non ne cambia il contenuto.
- Un'operazione di trascinamento (`swap`, `copy`, `copyBank`) che restituisce `false` è stata
  rifiutata dallo strumento, che dice già perché: niente messaggio di riuscita.

## Come aggiungere

- Un dato nuovo da salvare: la chiave, la sua voce in `backup-choice.js` e un controllo in
  `tests/smoke.py` che lo esporta e lo reimporta.

## Da evitare

- Importare un backup a metà: se una parte fallisce, si avvisa e non si lascia uno stato misto.

## Debito

- Nessuno. L'importazione usa `listKeys`, `removeKey` e `writeText` di `core/storage.js` e si
  ferma con un errore se il browser rifiuta di scrivere (memoria piena), come prima.
