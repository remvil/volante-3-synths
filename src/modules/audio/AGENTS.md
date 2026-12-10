# Layer audio

**Cosa fa:** la catena audio comune (`engine.js`: `AudioContext`, master, rack degli effetti,
compressore e limiter, LFO, ruote, la voce del Synth) e il registratore (`recorder.js`, che usa il
worklet in `src/audio/poli8-worklet.js`).

**Può importare:** `core/`, `effects/` (motori e rack), `ui/dom.js`, `ui/toast.js`.

## Regole

- C'è un solo `AudioContext`, creato in `initAudio()` dopo un gesto della persona (ACCENDI o il
  primo tocco). Nessun altro file ne crea.
- Il grafo è fisso: strumenti → strisce del rack → compressore → makeup → volume → limiter →
  analyser → uscita. I ritorni degli effetti entrano prima del compressore. Cambiarlo cambia il suono:
  serve un accordo e un ascolto.
- I parametri che cambiano mentre suona si muovono con `setTargetAtTime` e simili, mai ricreando i
  nodi. Onde, buffer di rumore e curve si creano una volta in `initAudio()`.
- Il registratore prende il segnale dopo il limiter: registra quello che si sente.

## Come aggiungere

- Un nodo condiviso nuovo: una funzione `createX(ac, ...)` che restituisce i nodi, chiamata da
  `initAudio()`, con il pezzo di grafo disegnato nel commento (come in `effects/rack.js`).
- Un'elaborazione del master (EQ, per esempio): un motore in `effects/` collegato da `initAudio()`,
  non codice dentro `engine.js`.

## Da evitare

- Lavoro per ogni nota o per ogni campione che non serve al suono.
- Collegare due volte lo stesso nodo allo stesso ingresso, o staccare il master per una prova.

## Debito

- `engine.js` importa da strumenti e interfaccia: `synthParams` (`instruments/synth/state.js`),
  `padAudioInit` (`instruments/drumpad/audio.js`), `drawScope` (`ui/scope.js`). L'audio dovrebbe
  offrire un aggancio «audio pronto» (`afterAudioInit(fn)`) a cui si iscrivono drumpad e
  oscilloscopio, e ricevere i parametri del Synth invece di importarli.
- `recorder.js` importa `polyInit` (`instruments/poly8/engine.js`) per caricare il worklet, e
  scrive nel DOM per il pulsante REC. Il caricamento del worklet è un servizio dell'audio; il
  pulsante appartiene a `ui/`.
- `engine.js` legge il volume master con `localStorage` (vedi il debito di `core/`).
