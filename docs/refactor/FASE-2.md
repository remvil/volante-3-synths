# Refactor, fase 2: moduli JavaScript e cartelle per funzionalità

Issue: #18. Ramo: `refactor-fase-2` (nato da `v2.9.0-effetti`, da riunire nella V2.9.0).

## Da dove si partiva

Dopo la fase 1 il codice era in `src/`, ma i 28 script di `src/js/` (circa 13.300 righe) erano
"classici": si vedevano tra loro solo attraverso variabili globali, e i file seguivano la storia
delle versioni (`core/` più le `estensioni/` aggiunte versione dopo versione). Le estensioni
cambiavano il comportamento del blocco principale sostituendo le sue funzioni (`onMidi` era
avvolta da 5 file, `setScreen` da 5) e si scambiavano dati con 29 proprietà `window.vX`.

## Dove si è arrivati

Tutto il codice è in `src/modules/`: 88 moduli, divisi per funzionalità, con nomi di file in inglese.
Niente variabili globali: ogni modulo importa quello che usa. Il ponte (`bridge.js`) non c'è più.
La guida per orientarsi è [src/LEGGIMI.md](../../src/LEGGIMI.md).

```
src/modules/
├── main.js         chiama gli init() di tutti i moduli, nell'ordine di sempre
├── console.js      window.volante: l'unico accesso dalla console e dai test
├── core/           servizi comuni: numeri, note, formati, JSON nel browser
├── components/     manopola, selettore, ruota, fader, tastiera
├── audio/          contesto, master, registratore
├── instruments/    synth/, poly8/, bass/, drumpad/
├── midi/           ingressi, smistamento, mappa e LEARN, tastiere, display della SL MkIII
├── live/           pagina LIVE, SHORTCUT LIVE
├── storage/        backup, backup scegliendo cosa, programmi trascinabili
├── ui/             schermate, dock, oscilloscopio, lingua, vista larga, menu, finestre
└── effects/        echo/, modulation/, dynamics/, drumpad/, common/, la finestra EFFETTI
```

### Come è stato fatto il passaggio

Lo spostamento a mano, un pezzo alla volta attraverso il ponte (passi 1–5), è servito per i
componenti. Per il resto (passi 6–9 e 12) gli script sono stati convertiti tutti insieme da un
programma, così l'avvio è rimasto identico:

- le dichiarazioni (funzioni, costanti, variabili) restano al livello del modulo e diventano `export`;
- tutto quello che un file faceva al caricamento va nella funzione `init()` del modulo, nello stesso
  ordine; `main.js` chiama gli `init()` nell'ordine in cui la pagina caricava gli script;
- dove un file assegnava una variabile di un altro, ora chiama `setX(valore)`; dove sostituiva una
  funzione, chiama `replaceX(fn)`;
- le proprietà `window.vX` sono diventate esportazioni normali;
- i file più lunghi sono stati divisi per argomento: Poli 8 in 7 moduli, drumpad in 7, interfaccia
  in 9, MIDI in 9, basso in 3.

Verifica di ogni passo: `npm test` e `npm run test:min` verdi; `tests/smoke.py --confronta` con la
versione di partenza; e un confronto della pagina intera, dell'ordine delle 144 manopole registrate
e del `localStorage` dopo l'avvio, dopo ACCENDI e su ognuna delle quattro schermate: identici.

## Passi

| # | Passo | Stato |
|---|---|---|
| 1 | Cartelle in inglese: `moduli/` → `modules/`, `ponte.js` → `bridge.js`, `componenti/manopola.js` → `components/knob.js` | fatto |
| 2 | Servizi comuni in `modules/core/util.js`: `clamp`, `clone`, `merge`, `midiNoteToHz`, nomi delle note, formati di tempo, frequenza e percentuale | fatto |
| 3 | Dati di fabbrica del Synth in `modules/instruments/synth/defaults.js`: valori iniziali, preset, passi del sequencer | fatto |
| 4 | Salvataggio: `modules/core/storage.js` (`readJSON`, `writeJSON`), usato al posto di 44 `try/localStorage` ripetuti | fatto |
| 5 | Componenti: selettore, ruota, fader del master e tastiera a schermo (una sola per Synth, Poli 8 e Basso al posto di tre copie) | fatto |
| 6 | Audio: contesto e master (`audio/engine.js`), registratore (`audio/recorder.js`); compressore e limiter in `effects/dynamics/`, effetti del SAMP in `effects/drumpad/`, vecchio eco a nastro tolto | fatto |
| 7 | MIDI: ingressi, smistamento, mappa, LEARN, profili delle tastiere, display della SL MkIII (`midi/`, 14 moduli) | fatto |
| 8 | Strumenti in `instruments/`: Synth (12 moduli), Poli 8 (8), Basso (4), Drumpad (9) | fatto |
| 9 | Pagina LIVE, SHORTCUT LIVE, menu dei programmi, backup (`live/`, `ui/`, `storage/`) | fatto |
| 10 | `setScreen` e `onMidi` in un punto solo, con agganci espliciti (`afterScreenChange`, `addMidiLayer`); `currentScreen` in `ui/screens.js` | fatto |
| 11 | Testi tramite `t("chiave")` al posto della traduzione al volo dei testi italiani | non fatto: vedi sotto |
| 12 | Svuotare il ponte: i moduli si importano tra loro, niente più variabili globali | fatto |
| — | Un commento su ogni funzione esportata (352) | fatto |

### Passo 11: perché non è fatto

Passare da "il codice scrive in italiano e `ui/language.js` traduce la pagina" a `t("chiave")` non
è una sostituzione meccanica, per due motivi:

1. **Le etichette sono anche nomi.** L'identificatore di una manopola è fatto con la sua etichetta
   italiana (`mix:Rumore:0`), e finisce nei collegamenti MIDI salvati (`v3midi`), nella pagina LIVE
   (`v3live`) e nel display della 49SL. Se l'etichetta passasse da `t()`, in inglese diventerebbe
   `mix:Noise:0` e i collegamenti salvati non funzionerebbero più. Prima bisogna separare, controllo
   per controllo, l'identificatore (fisso) dall'etichetta (tradotta).
2. **La lingua cambia senza ricaricare.** Si sceglie sotto ACCENDI, quando il pannello è già
   costruito: un testo scritto una volta con `t()` resterebbe nella lingua di prima. Servirebbe
   ridisegnare i pannelli al cambio di lingua, oppure ricaricare la pagina.

Oggi la traduzione al volo funziona (11 controlli in `tests/i18n.py`). Il passo ha senso solo
insieme a una delle due scelte sopra; fino ad allora il codice nuovo può già usare `t("chiave")`
per i testi che non fanno da nome, come fanno gli effetti.

## Cosa resta per dopo

- **Moduli ancora lunghi.** Quelli nati dalle estensioni hanno tutto dentro `init()`: `synth/banks.js`
  (960 righe), `live/live-page.js` (740), `midi/learn-switches.js` (700), `ui/program-menu.js` (650),
  `midi/free-mapping.js` (650). Si possono dividere portando fuori da `init()` le funzioni che non
  dipendono dall'avvio, come è stato fatto per il blocco principale.
- **Funzioni avvolte da un solo modulo** (`replaceX`, 12): restano come sono, con scritto chi le
  avvolge. Se una di loro dovesse servire a più moduli, conviene darle un aggancio come `setScreen`.
- **Fase 3**: TypeScript, un file alla volta partendo dai componenti.
