# Layer ui

**Cosa fa:** l'interfaccia comune. Servizi di base: `dom.js` (`$`, `renders`, `knobRegistry`) e
`toast.js`. Schermate (`screens.js`: `setScreen` e i suoi agganci), accensione (`power-on.js`),
lingua (`language.js`), dock (`dock.js`), oscilloscopio (`scope.js`), finestre trascinabili
(`windows.js`) e staccabili (`detach.js`), vista larga (`wide-view.js`, `wide-banks.js`, `midi-bar.js`),
menu dei programmi e fila live a forma di tastiera (`program-menu.js`), finestra GESTIONE BANCHI
(`bank-manager.js`), aperta da «TUTTI I PROGRAMMI» nel menu dei programmi del Poli 8 e del MINI,
catalogo dei controlli dei quattro strumenti con i loro nomi (`control-catalog.js`), dialogo di conferma comune
(`confirm.js`: `askConfirm(msg, yes, no)`, da usare invece di farne uno nuovo).

**Può importare:** tutti i layer sotto. **È importabile da tutti** solo per `dom.js`, `toast.js` e
gli agganci di `screens.js` (`currentScreen`, `beforeScreenChange`, `afterScreenChange`): sono
servizi di base. Il resto di `ui/` non si importa dagli strumenti né dai componenti.

## Regole

- **Cambiare schermata** si fa con `setScreen(s)`. `setCurrentScreen` cambia solo la variabile,
  senza ridisegnare né chiamare gli agganci: non serve a cambiare schermata. Chi deve reagire al cambio usa `beforeScreenChange` o `afterScreenChange`.
- **Testi** con `t("chiave")` (`src/i18n/`). La lingua si sceglie all'avvio e ricarica la pagina,
  quindi un testo scritto una volta è già nella lingua giusta.
- **Pannelli staccabili:** gli elementi si cercano dentro il pannello (`box.querySelector`) e si
  crea con `box.ownerDocument`, non con `$()` o `document` (vedi `src/LEGGIMI.md`).
- `ui/` mostra e raccoglie: niente logica di suono né di mappatura qui.

## Come aggiungere

- Un elemento comune dell'interfaccia: un file in `ui/` con il suo `init()`.
- Una reazione al cambio di schermata: un aggancio, non un `if` in `setScreen`.
- Un messaggio: `toast(t("chiave"))`.

## Da evitare

- Stato di interfaccia in variabili lette da altri senza una funzione per cambiarlo.
- Logica di uno strumento nel menu dei programmi: il menu chiama le funzioni dello strumento.

## Debito

- `program-menu.js` (~720 righe) ha tutto dentro `init()` e contiene logica per ogni strumento. Va
  diviso, e la parte di ogni strumento va nello strumento.
- `wide-view.js`, `dock.js` e `scope.js` sono importati da strumenti e audio (vedi i loro
  `AGENTS.md`): per quei casi serve un aggancio.
