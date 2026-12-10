# Volante — istruzioni per chi scrive codice

Questo file vale per tutto il repository, per le persone e per gli agenti. Ogni cartella di
`src/modules/` ha un suo `AGENTS.md` con le regole del layer: **leggi quello della cartella in cui
lavori** prima di cambiare un file. Come funziona il codice (avvio, agganci, flusso di una nota) è
spiegato in `src/LEGGIMI.md`: qui ci sono le regole, non la spiegazione.

## Cosa c'è

- `src/modules/` è il codice, in moduli JavaScript. Il build (`scripts/build.mjs`, con esbuild) parte
  da `src/modules/main.js` e riunisce tutto in `app/index.html`.
- `app/index.html` **si genera**: non va mai modificato a mano. Dopo ogni modifica a `src/`:
  `npm run build`, e il file rigenerato va nel commit insieme alla modifica.
- `src/i18n/` contiene i testi dell'interfaccia (`it.js`, `en.js`, stesse chiavi). Vedi `src/i18n/README.md`.
- `src/audio/poli8-worklet.js` gira nel thread audio: motore del Poli 8 e registratore.
- `tests/` contiene gli script Python (Playwright) lanciati da `npm test`.
- `docs/` contiene i manuali per chi usa l'app (`docs/v2.9/`) e le note del riordino (`docs/refactor/`).

## I layer e la direzione delle dipendenze

```
            main.js  (avvio: chiama gli init() in ordine)
               │
   ui   live   midi   storage        ← orchestrano: possono importare i layer sotto
               │
          instruments                ← synth, poly8, bass, drumpad
               │
     effects   audio   components    ← servizi: non conoscono chi li usa
               │
              core                   ← util.js, storage.js, hooks.js: non importa niente
```

Due eccezioni volute: `ui/dom.js` (`$`, `knobRegistry`), `ui/toast.js` e gli agganci di
`ui/screens.js` (`currentScreen`, `beforeScreenChange`, `afterScreenChange`) sono servizi di base e
si importano da qualunque layer tranne `core`. Negli effetti, i motori (`engine.js`) stanno in basso
e non conoscono nessuno, mentre i pannelli e la finestra EFFETTI stanno al livello degli strumenti.

Un import va **sempre verso il basso** o dentro lo stesso layer. Oggi il codice non rispetta ancora
del tutto questa regola: ogni `AGENTS.md` di layer ha una sezione **«Debito»** con gli import che
vanno nel verso sbagliato. Quelli esistenti si tolgono quando si tocca quel codice; **non se ne
aggiungono di nuovi**. Se una modifica sembra richiederne uno, usa un aggancio (vedi sotto) oppure
sposta la cosa condivisa in un layer più basso.

## Principi

- **Una responsabilità per modulo.** Ogni file dice in testa, in una riga, cosa fa. Se la riga ha
  bisogno di «e», il file va probabilmente diviso.
- **Aperto alle estensioni, chiuso alle modifiche.** Per far reagire una parte dell'app a un evento
  di un'altra si usa un aggancio, non un `if` nel codice dell'altra: `afterScreenChange`,
  `beforeScreenChange` (`ui/screens.js`), `addMidiLayer` (`midi/dispatch.js`), e quelli fatti con
  `createHook()` di `core/hooks.js`. Il modulo che possiede il punto esporta `afterX(fn)` (dopo),
  `beforeX(fn)` (prima) o `interceptX(fn)` (fn restituisce `true` se ha gestito lei la chiamata).
  Non si sostituisce mai una funzione di un altro modulo: il risultato dipenderebbe dall'ordine di
  avvio.
- **Dipendere dall'interfaccia, non dai dettagli.** Si usano le funzioni esportate da un modulo, non
  le sue variabili interne né la struttura del suo DOM.
- **Interfacce piccole.** Un modulo esporta solo quello che serve agli altri. Una funzione con più di
  tre o quattro parametri prende un oggetto con nomi.
- **Stato in un punto solo.** Ogni dato condiviso ha un modulo proprietario. Gli altri lo leggono con
  `import` e lo cambiano con una funzione del proprietario (`setCurrentScreen`, `setSelectedPad`...),
  perché un nome importato in JavaScript non si può assegnare.
- **Calcolo separato dagli effetti.** I calcoli stanno in funzioni pure (input → output) e si
  possono testare; DOM, audio, MIDI e salvataggio stanno ai bordi.
- **Niente lavoro all'importazione.** Un modulo, quando viene caricato, dichiara e basta. Quello che
  deve succedere all'avvio sta in `init()`, chiamato da `main.js` nel punto giusto.
- **Codice nuovo, file nuovo.** Una funzionalità nuova va in un file suo, non in fondo al file più
  vicino. I file sopra le 500 righe non crescono: si dividono.

## Vincoli che non si toccano senza accordo

- **Grafo audio.** L'ordine del master (compressore → makeup → volume → limiter → analyser →
  uscita) e il rientro degli effetti prima del compressore cambiano il suono. Si cambiano solo se
  la modifica è stata decisa e ascoltata.
- **Dati salvati.** Chiavi `v3...` in localStorage e campioni in IndexedDB. Una chiave o un valore
  non si toglie né cambia significato senza una conversione al caricamento, perché le persone hanno
  programmi e backup salvati con le versioni precedenti.
- **Identificatori dei controlli.** Un controllo collegabile con LEARN ha un identificatore stabile
  (es. `mix:Rumore:0`) che finisce nei collegamenti MIDI, nella pagina LIVE e nel display della 49SL.
  Non si cambia, e non si genera dal testo tradotto.
- **Tempo reale.** È uno strumento da palco: niente lavoro in più per ogni nota, ogni messaggio MIDI
  o ogni fotogramma se non serve al suono o al display. Nodi, buffer e onde si creano una volta.

## Prima di ogni commit

```
npm run build && npm test && npm run test:min && npm run test:effects
```

Tutti e tre i test devono passare. Per un refactor, il comportamento deve restare identico:
`python3 tests/smoke.py --confronta <app/index.html di riferimento>` confronta i dati salvati e i
messaggi MIDI in uscita con un'altra build.

Una funzione nuova con della logica ha un controllo in `tests/`. I test arrivano dentro l'app solo da
`window.volante` (`src/modules/console.js`): se un test ha bisogno di qualcos'altro, si aggiunge lì.

Le modifiche che si sentono (suono, risposta dei controlli) si provano nell'app compilata, non nel
browser, prima del merge su `test`.

## Rami e commit

- Un ramo per novità (`feature/...`, `bugfix/...`), poi `development` → `test` → `main`, con tag su
  `main`. Il numero di versione si alza solo a lavoro concluso.
- Nel commit si cita la issue (`#18`), e `fixes #N` quando il commit la chiude.
- Cartelle, file, codice e commenti in inglese. I testi visibili passano da `src/i18n/`.
- **Il repository è pubblico**: niente decisioni private, licenze in trattativa, dati personali o
  piani commerciali in codice, commit, issue o in questi file.

## Cose da non fare

- Modificare `app/index.html` a mano.
- Aggiungere variabili globali o leggere stato da `window`: si esporta dal modulo proprietario.
- Usare `localStorage` fuori da `core/storage.js`.
- Scrivere un testo visibile in italiano nel codice: va in `src/i18n/` e si chiede con `t("chiave")`.
- Creare un `AudioContext` fuori da `initAudio()`.
- Ascoltare le porte MIDI fuori da `midi/dispatch.js`.
- Aggiungere una dipendenza npm per un helper di poche righe.
- Copiare un componente (manopola, tastiera...) dentro uno strumento invece di usarlo.
