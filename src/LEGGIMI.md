# Guida al codice di Volante (V2.9.0)

Questa cartella contiene il codice sorgente di Volante, diviso in file leggibili. L'app vera e propria resta un unico file, `app/index.html`, che si ricrea con:

```
npm run build
```

`npm start` e i comandi `dist` rifanno il build da soli, quindi basta modificare i file qui dentro. I comandi `dist` usano la versione compatta e alla fine rimettono quella leggibile.

## Perché un file unico alla fine

Electron e Chrome aprono l'app come file locale (`file://`). Da lì il browser non lascia caricare altri script o file con `import` o `fetch`. Per questo il codice si scrive diviso e il build lo rimette insieme in un'unica pagina: esbuild parte da `modules/main.js` e ci mette dentro tutto quello che viene importato.

## Cosa c'è dove

| Percorso | Cosa contiene |
|---|---|
| `index.html` | La struttura della pagina (HTML). I segnaposto `<!-- @css ... -->`, `<!-- @raw ... -->` e `<!-- @module ... -->` indicano dove il build inserisce gli altri file |
| `css/caratteri.css` | I caratteri incorporati (Bebas Neue, Oswald, IBM Plex Mono, VT323), così funzionano anche senza internet. Non va formattato |
| `css/stile.css` | Tutto lo stile dell'interfaccia |
| `assets/campioni.json` | I campioni audio incorporati (per ora la trivella), in base64. Pesa circa 570 KB |
| `audio/poli8-worklet.js` | Il motore del Poli 8 e il registratore. Gira nel thread audio, con nomi suoi |
| `modules/` | Tutto il codice dell'app, in moduli JavaScript (`import` / `export`), una cartella per funzionalità. Vedi sotto |
| `i18n/` | I testi dell'interfaccia, un file per lingua (`it.js`, `en.js`) con le stesse chiavi. Il codice li chiede con `t("chiave")`; la lingua si sceglie sotto ACCENDI e ricarica la pagina. Vedi `i18n/README.md` |

## I moduli

```
modules/
├── main.js         punto di partenza: chiama gli init() di tutti i moduli, in ordine
├── console.js      window.volante: l'unico accesso all'app dalla console e dai test
├── core/           servizi comuni: numeri, note, formati (util.js), salvataggio nel browser (storage.js), agganci (hooks.js)
├── components/     manopola, selettore, ruota, fader del master, tastiera a schermo
├── audio/          catena audio comune (engine.js) e registratore (recorder.js)
├── instruments/
│   ├── synth/      MINI: stato, voce, note, sequencer, pannello, passi, tastiera, banchi
│   ├── poly8/      Poli 8: valori, programmi di fabbrica, motore, pannello, programmi, tastiera, viste
│   ├── bass/       basso: preset, motore, pannello, giri dimostrativi
│   └── drumpad/    drumpad: programmi, campioni, suoni dimostrativi, audio, pad, EDIT, effetti, scene
├── midi/           ingressi, smistamento dei messaggi, mappa e LEARN, tastiere, display della 49SL
├── live/           pagina LIVE e SHORTCUT LIVE
├── storage/        backup, backup scegliendo cosa, spostare e copiare programmi
├── ui/             schermate, dock, oscilloscopio, lingua, messaggi, vista larga, menu, finestre
└── effects/        R-ECHO, TAMBURO, ENSEMBLE e la finestra EFFETTI: vedi effects/README.md
```

Ogni file ha in cima un'intestazione che dice cosa contiene, e ogni funzione esportata ha un commento che dice cosa fa. Gli `import` in cima al file dicono da dove arriva ogni nome: in VS Code «Vai alla definizione» (F12) porta al file giusto e «Rinomina simbolo» (F2) cambia un nome in tutti i file.

### Come parte l'app

Un modulo, quando viene caricato, si limita a dichiarare: costanti, variabili, funzioni. Tutto quello che fa all'avvio (costruire il pannello, collegare i pulsanti, leggere le impostazioni salvate) sta nella sua funzione `init()`. `main.js` chiama gli `init()` uno dopo l'altro, nell'ordine in cui l'app è sempre partita: prima lo stato del Synth e l'audio, poi i pannelli dei quattro strumenti, il MIDI, e per ultime le parti aggiunte nelle versioni 2.4–2.9 (vista larga, LIVE, LEARN, effetti). Un modulo nuovo che deve fare qualcosa all'avvio esporta `init()` e va aggiunto a `main.js` nel punto giusto.

### Variabili di un altro modulo

Un modulo legge le variabili degli altri con `import`, ma non può assegnarle: in JavaScript un nome importato si legge e basta. Per questo chi possiede una variabile che altri cambiano esporta una funzione per farlo, per esempio `setSelectedPad(i)` in `instruments/drumpad/programs.js` o `setCurrentScreen(s)` in `ui/screens.js`.

Quando un modulo deve aggiungere qualcosa a una funzione di un altro, il modulo che la possiede le dà un aggancio con `createHook()` (`core/hooks.js`) ed esporta `afterNome(fn)`, `beforeNome(fn)` o `interceptNome(fn)`; in quest'ultimo caso `fn` restituisce `true` quando ha gestito lei la chiamata. Per esempio `midi/midi-log.js` usa `afterSaveMidiMap` per scrivere nel registro i collegamenti cambiati, e la pagina LIVE usa `interceptMidiCC` per il LEARN dei suoi posti. Gli agganci non dipendono dall'ordine in cui partono i moduli.

### Due punti con agganci

Le due funzioni che più parti dell'app vogliono estendere hanno agganci espliciti:

- **Cambio di schermata.** `setScreen(s)` in `ui/screens.js` cambia lo strumento visibile (`currentScreen`: 0 Synth, 1 Pad, 2 Poli 8, 3 Basso). Chi deve fare qualcosa a ogni cambio usa `beforeScreenChange(fn)` o `afterScreenChange((s, from) => ...)`. Oggi lo fanno i giri di basso (si fermano), la vista larga, le tastiere (rilasciano le note dello strumento lasciato), il menu dei programmi e la finestra degli effetti.
- **Messaggi MIDI.** Ogni porta MIDI chiama `dispatchMidi` (in `midi/dispatch.js`), che ricorda da quale porta arriva il messaggio e chiama `onMidi`. Il messaggio passa poi da una catena di strati aggiunti con `addMidiLayer((ev, next) => ...)`: ogni strato lo gestisce oppure lo passa avanti con `next(ev)`. Alla fine della catena c'è `handleMidiMessage`, che manda note, controlli e pitch bend allo strumento visibile. Il primo strato a vedere un messaggio è l'ultimo aggiunto: registro MIDI, interruttori con LEARN, mappatura libera, collegamenti imparati, tastiere (a quale strumento è assegnata ognuna).

### Pannelli che si staccano

`makeDetachable(pannello, barra, opzioni)` in `ui/detach.js` mette in alto a destra, nella barra
del titolo, il tasto con i due quadrati e subito dopo la ✕ che chiude (`opzioni.close`, il pulsante
di chiusura del pannello, diventa l'icona). Il tasto sposta il pannello in una finestra sua e lo
rimette al suo posto. È sempre la
stessa pagina: il pannello viene spostato, non copiato, quindi i suoi pulsanti continuano a
funzionare. Cose da sapere per il codice di un pannello che si stacca:

- i suoi elementi si cercano dentro il pannello (`box.querySelector`), non con `$()` o `document`,
  che guardano solo la finestra principale;
- per scrivere negli appunti, creare elementi o leggere la selezione si usa `box.ownerDocument`;
- i tasti premuti nella finestra staccata arrivano comunque alla pagina principale;
- le animazioni usano `animate(el, fn)` di `effects/common/panel-kit.js`, che prende i fotogrammi
  dalla finestra in cui si trova l'elemento: un pannello staccato si muove anche se Volante è
  nascosta;
- nell'app per Mac le finestre si aprono solo se il nome comincia con `volante-` (`main.js`).

Oggi si staccano il registro MIDI, ONDA ed EFFETTI.

## I prefissi dei nomi

| Prefisso | Strumento o area |
|---|---|
| nessuno, `synth...` | MINI (il synth monofonico) |
| `pad...`, `drum...` | Drumpad |
| `poly...`, `y...` | Poli 8 |
| `bass...`, `b...` | Basso |
| `sl...` / `slMk3...` | Display della Novation SL MkIII |
| `render...` | Funzione che aggiorna l'interfaccia |

## Concetti chiave

- **Voce (`Voice`)**: una nota che suona. È una piccola catena audio: miscelatore, saturazione, due filtri, volume con inviluppo. Il MINI è monofonico, quindi c'è al massimo una voce attiva; il Poli 8 ha le sue 8 voci dentro il worklet.
- **Inviluppo**: come cambia il volume o il filtro nel tempo. Nei parametri: `aa`, `ad`, `as`, `ar` (attacco, decadimento, sostegno e rilascio del volume) e `fa`, `fd`, `fs`, `fr` (lo stesso per il filtro).
- **Scheduler**: il sequencer non suona "adesso". `scheduleAhead` gira ogni 25 ms e prepara le note dei prossimi 120 ms con l'orologio audio (`audioCtx.currentTime`), così il tempo resta preciso anche se il browser è occupato.
- **Manopole (`knob`)**: ogni manopola si registra in `knobRegistry` (in `ui/dom.js`) con un identificatore fatto da sezione, etichetta italiana e numero, per esempio `mix:Rumore:0`. Il MIDI Learn, la pagina LIVE e il display della 49SL usano quell'identificatore, che finisce nei dati salvati: per questo le etichette restano in italiano nel codice e la traduzione si fa sulla pagina.
- **Salvataggio**: tutto sta nel `localStorage` del browser, con chiavi che iniziano per `v3` (`v3state`, `v3midi`, `v3poly`, `v3bass`, `v3pads`, `v3live`, `v3fx`...). I campioni dei pad stanno in IndexedDB.

### Esempio: cosa succede quando premi un tasto della tastiera MIDI

1. La porta chiama `dispatchMidi`, poi `onMidi`: il messaggio attraversa gli strati. Per esempio lo strato di `midi/keyboards.js` guarda a quale strumento è assegnata quella tastiera.
2. In fondo alla catena, `handleMidiMessage` chiama `midiNoteOn` (in `midi/dispatch.js`), che manda la nota allo strumento giusto: per il MINI `keyOn`, per il Poli 8 `polyKey`, per il basso `bassKey`, per il drumpad `triggerPad`.
3. Per il MINI, `keyOn` (in `instruments/synth/notes.js`) aggiunge la nota a `heldNotes` e, in modo TASTI, chiama `startVoice`.
4. `startVoice` (in `instruments/synth/voice.js`) crea una `Voice`, la collega all'uscita e fa partire gli inviluppi.
5. Al rilascio, `keyOff` e `releaseVoice` avviano il rilascio; finito il suono, la voce si elimina da sola.

## Come lavorare

Le regole per scrivere codice nuovo (dipendenze tra layer, principi, cose da non fare) sono in
`AGENTS.md` alla radice e in un `AGENTS.md` per ogni cartella di `modules/`.

```
npm run build                 # ricrea app/index.html dai file di src/
npm run build:min             # la stessa pagina compatta, senza commenti e spazi (la usano i comandi dist)
npm run check                 # controlla che app/index.html sia aggiornato
npm run format                # rimette in ordine la formattazione
npm test                      # test automatico (serve Playwright, vedi sotto)
npm run test:min              # gli stessi test sulla versione compatta
```

Per il test, una volta sola: `pip install playwright && python -m playwright install chromium`.

`npm test` apre l'app in Chrome senza finestra, preme ACCENDI, suona note, avvia il sequencer, gira manopole in ogni strumento, carica un campione su un pad e simula due tastiere MIDI (MPK Mini e SL MkIII) con note, manopole, un LEARN e il display della SL; poi prova le lingue e gli effetti. Segnala qualsiasi errore. Con `python tests/smoke.py --confronta altro/index.html` confronta con un'altra versione i dati salvati, i messaggi mandati alla SL e il caricamento incrociato dei dati.

I test arrivano dentro l'app solo da `window.volante` (`modules/console.js`): se un test nuovo ha bisogno di qualcos'altro, va aggiunto lì. Dalla console del browser si può fare lo stesso, per esempio `volante.setScreen(2)`.
