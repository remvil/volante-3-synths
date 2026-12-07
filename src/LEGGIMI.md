# Guida al codice di Volante 3 (V2.8.1)

Questa cartella contiene il codice sorgente di Volante 3, diviso in file leggibili. L'app vera e propria resta un unico file, `app/index.html`, che si ricrea con:

```
npm run build
```

`npm start` e i comandi `dist` rifanno il build da soli, quindi basta modificare i file qui dentro. I comandi `dist` usano la versione compatta e alla fine rimettono quella leggibile.

## Perché un file unico alla fine

Electron e Chrome aprono l'app come file locale (`file://`). Da lì il browser non lascia caricare altri script o file con `import` o `fetch`. Per questo il codice si scrive diviso e il build lo rimette insieme in un'unica pagina.

## Cosa c'è dove

| Percorso | Cosa contiene |
|---|---|
| `index.html` | La struttura della pagina (HTML). I segnaposto `<!-- @css ... -->` e `<!-- @raw ... -->` indicano dove il build inserisce gli altri file |
| `css/caratteri.css` | I caratteri incorporati (Bebas Neue, Oswald, IBM Plex Mono, VT323), così funzionano anche senza internet. Non va formattato |
| `css/stile.css` | Tutto lo stile dell'interfaccia |
| `assets/campioni.json` | I campioni audio incorporati (per ora la trivella), in base64. Pesa circa 570 KB |
| `audio/poli8-worklet.js` | Il motore del Poli 8 e il registratore. Gira nel thread audio, con nomi suoi |
| `js/core/` | Il blocco principale, diviso per sezione. Questi file finiscono tutti nello stesso `<script>`, uno dopo l'altro, nell'ordine dei numeri |
| `js/estensioni/` | Le aggiunte delle versioni successive. Ognuna è un `<script>` a parte, quasi sempre chiuso in una funzione `(function () { ... })()` |
| `modules/` | Il codice già diviso in moduli JavaScript (`import` / `export`), per funzionalità, con nomi in inglese. Per ora ci sono servizi comuni (`core/`), la manopola (`components/knob.js`), i dati di fabbrica del Synth (`instruments/synth/`) e gli effetti (`effects/`). Vedi «Moduli» qui sotto e `docs/refactor/FASE-2.md` |
| `i18n/` | I testi dell'interfaccia, un file per lingua (`it.js`, `en.js`) con le stesse chiavi. Il traduttore è in `js/estensioni/06-lingua.js`. Vedi `i18n/README.md` |

### Il blocco principale (`js/core/`)

| File | Cosa fa |
|---|---|
| `01-stato.js` | Parametri del Volante-3 (`synthParams`), del sequencer (`seqSettings`, `steps`), preset di fabbrica, caricamento dello stato salvato |
| `02-audio.js` | Catena audio comune, classe `Voice` (una nota del Volante-3), `startVoice` e `releaseVoice` |
| `03-tasti.js` | `keyOn` e `keyOff`: cosa succede quando premi e rilasci un tasto |
| `04-clock-sequencer.js` | Sequencer a 8 passi e arpeggiatore |
| `05-interfaccia.js` | Manopole, selettori, tastiera a schermo, ruote, oscilloscopio, salvataggio automatico |
| `06-drumpad.js` | Drumpad e `setScreen`, che passa da uno strumento all'altro |
| `07-drumpad-effetti.js` | Effetti e scene del drumpad |
| `08-midi.js` | Ingresso MIDI, `onMidi`, MIDI Learn delle manopole |
| `09-poli8.js` | Poli 8: programmi, controlli, tastiera |
| `10-display-sl-mk3.js` | Display e controlli della Novation SL MkIII (49SL), acceso da solo quando la tastiera è collegata |
| `11-basso.js` | Il basso |
| `12-backup.js` | Backup completo (prima versione) |
| `13-registratore.js` | REC e pulsante ACCENDI (che accende anche il display della SL) |

Ogni file ha in cima un'intestazione con cosa definisce, cosa usa dagli altri file e quali variabili o funzioni di altri file cambia.

## Moduli

Il codice si sta spostando, un pezzo alla volta, in `src/modules/`: file piccoli che dichiarano cosa usano (`import`) e cosa offrono (`export`). La struttura prevista:

```
modules/
├── bridge.js       ponte: rende i moduli disponibili al codice non ancora spostato
├── core/           servizi comuni: numeri, note, salvataggio
├── components/     manopola, selettore, ruota, fader, tastiera a schermo
├── audio/          catena audio, master, registratore
├── midi/           ingressi, MIDI Learn, tastiere, display della 49SL
├── instruments/    synth/, poly8/, bass/, drumpad/
├── effects/        effetti ed EQ, una cartella per effetto: vedi effects/README.md
├── live/           pagina LIVE, SHORTCUT LIVE
└── storage/        backup, programmi e banchi
```

Il build riunisce `bridge.js` e tutto quello che importa in un solo script (con esbuild), caricato prima del blocco principale. Finché il passaggio non è finito, `bridge.js` pubblica ogni modulo con il suo nome di sempre (`knob`, `clamp`, ...), così il codice vecchio continua a trovarlo. Un modulo può usare per nome le variabili del codice vecchio (per esempio `knobRegistry`) solo dentro funzioni chiamate dopo il caricamento: l'intestazione del file le elenca, e diventeranno `import` quando anche quelle parti saranno moduli.

Per spostare un altro pezzo: crea il file in `modules/`, togli il codice dal file vecchio, importalo in `bridge.js` e aggiungilo a `Object.assign(globalThis, {...})`, poi `npm run build && npm test`. Piano e stato dei passi: `docs/refactor/FASE-2.md`.

## Come sono collegati i file

Gli script della pagina condividono le stesse variabili globali: una funzione definita in `core/06-drumpad.js` si può chiamare da `estensioni/08-pagina-live.js`. È comodo, ma vuol dire che bisogna sapere dove è definito un nome. Per cercarlo:

```
grep -rn "function setScreen\|setScreen =" src/js
```

Le estensioni spesso **sostituiscono** una funzione del blocco principale con una versione che chiama la vecchia e aggiunge qualcosa. Per esempio `onMidi` (l'ingresso MIDI) viene avvolta da cinque estensioni: `05-piu-tastiere`, `07-midi-learn`, `09-mappatura-libera`, `11-interruttori-learn`, `12-registro-midi-finestre`. Quando arriva un messaggio MIDI, passa prima dall'ultima estensione caricata e poi, a ritroso, fino a quella originale in `core/08-midi.js`. Ogni messaggio entra da `dispatchMidi` (in `core/08-midi.js`), che ricorda da quale porta arriva mentre attraversa la catena: così `midiCC` sa se un CC arriva dalla MPK, dove i numeri riservati della 49SL (48, 51–58, 76–79) sono manopole normali. Lo stesso vale per `setScreen` e altre funzioni: le intestazioni dei file elencano quali.

Alcune estensioni si scambiano dati con `window.nome` (per esempio `window.vKbd`, `window.vCatName`). Quei nomi non sono variabili globali dichiarate, sono proprietà della finestra.

## I prefissi dei nomi

Dopo le tre serie di rinomina molti nomi sono descrittivi. Quelli rimasti seguono questi prefissi:

| Prefisso | Strumento o area |
|---|---|
| nessuno, `synth...` | Volante-3 (il synth monofonico) |
| `pad...`, `drum...` | Drumpad |
| `poly...`, `y...` | Poli 8 |
| `bass...`, `b...` | Basso |
| `sl...` / `slMk3...` | Display della Novation SL MkIII |
| `...R` alla fine (`renderBpm` prima era `clkR`) | Funzione che aggiorna l'interfaccia |

L'elenco completo dei nomi cambiati (vecchio nome → nuovo nome) è nella storia di git, nei file `docs/refactor/nomi-serie-*.json` del commit di V2.8.1.

## Concetti chiave

- **Voce (`Voice`)**: una nota che suona. È una piccola catena audio: miscelatore, saturazione, due filtri, volume con inviluppo. Il Volante-3 è monofonico, quindi c'è al massimo una voce attiva; il Poli 8 ha le sue 8 voci dentro il worklet.
- **Inviluppo**: come cambia il volume o il filtro nel tempo. Nei parametri: `aa`, `ad`, `as`, `ar` (attacco, decadimento, sostegno e rilascio del volume) e `fa`, `fd`, `fs`, `fr` (lo stesso per il filtro).
- **Scheduler**: il sequencer non suona "adesso". `scheduleAhead` gira ogni 25 ms e prepara le note dei prossimi 120 ms con l'orologio audio (`audioCtx.currentTime`), così il tempo resta preciso anche se il browser è occupato.
- **Manopole (`knob`)**: ogni manopola si registra in `knobRegistry` con un identificatore. Il MIDI Learn usa quell'identificatore per collegarla a una manopola della tastiera.
- **Schermate**: `currentScreen` vale 0 (Synth), 1 (Pad), 2 (Poli 8) o 3 (Basso). `setScreen` cambia schermata.
- **Salvataggio**: tutto sta nel `localStorage` del browser, con chiavi che iniziano per `v3` (`v3state`, `v3midi`, `v3poly`, `v3bass`, `v3pads`, `v3live`...). I campioni dei pad stanno in IndexedDB. Le chiavi dentro i dati salvati (per esempio `P` e `R` in `v3state`) non sono cambiate con la rinomina, così suoni e backup vecchi si caricano come prima.

### Esempio: cosa succede quando premi un tasto della tastiera MIDI

1. Il browser chiama `onMidi`. Il messaggio attraversa le estensioni che lo avvolgono: per esempio `05-piu-tastiere` decide a quale strumento è assegnata quella tastiera.
2. In `core/08-midi.js`, `midiNoteOn` manda la nota allo strumento giusto: per il Volante-3 chiama `keyOn`, per il Poli 8 `polyKey`, per il basso `bassKey`, per il drumpad `triggerPad`.
3. Per il Volante-3, `keyOn` (in `03-tasti.js`) aggiunge la nota a `heldNotes` e, in modo tastiera, chiama `startVoice`.
4. `startVoice` (in `02-audio.js`) crea una `Voice`, la collega all'uscita e fa partire gli inviluppi.
5. Al rilascio, `keyOff` e `releaseVoice` avviano il rilascio; finito il suono, la voce si elimina da sola.

## Come lavorare

```
npm run build                 # ricrea app/index.html dai file di src/
npm run build:min             # la stessa pagina compatta, senza commenti e spazi (la usano i comandi dist)
npm run check                 # controlla che app/index.html sia aggiornato
npm run format                # rimette in ordine la formattazione
npm test                      # test automatico (serve Playwright, vedi sotto)
node scripts/rinomina.mjs vecchio nuovo   # rinomina sicura di un nome globale
```

Per il test, una volta sola: `pip install playwright && python -m playwright install chromium`.

`npm test` apre l'app in Chrome senza finestra, preme ACCENDI, suona note, avvia il sequencer, gira manopole in ogni strumento, carica un campione su un pad e simula due tastiere MIDI (MPK Mini e SL MkIII) con note, manopole, un LEARN e il display della SL. Segnala qualsiasi errore. Con `python tests/smoke.py --confronta altro/index.html` confronta con un'altra versione i dati salvati, i messaggi mandati alla SL e il caricamento incrociato dei dati.

Dopo una rinomina le intestazioni dei file vanno rigenerate, perché la rinomina non cambia i commenti:

```
node docs/refactor/strumenti/dipendenze.mjs && python docs/refactor/strumenti/intestazioni.py && npm run format
```

`scripts/rinomina.mjs` cambia un nome globale in tutti i file, senza toccare le variabili locali con lo stesso nome, e si rifiuta se il nuovo nome è già usato. Dopo ogni rinomina: `npm run build && npm test`.
