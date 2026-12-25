# Layer instruments

**Cosa fa:** i quattro strumenti, una cartella ciascuno: `synth/` (MINI), `poly8/` (Poli 8),
`bass/` (Basso), `drumpad/`. Ogni cartella ha i suoi dati di fabbrica, il suo motore, il suo
pannello, i suoi programmi e la sua tastiera.

**Può importare:** `core/`, `components/`, `audio/`, `effects/`, `ui/dom.js`, `ui/toast.js`, gli
agganci di `ui/screens.js` (`currentScreen`, `beforeScreenChange`, `afterScreenChange`),
`src/i18n/`. Dentro la stessa cartella liberamente; **mai da un altro strumento**.

## Regole

- **Dati, motore, pannello separati.** I dati di fabbrica stanno in file di soli dati
  (`defaults.js`, `factory-classics.js`, `presets.js`). Il motore fa suonare e non tocca il DOM. Il
  pannello disegna i controlli e chiama il motore con funzioni esportate.
- **Uno strumento non conosce gli altri.** Se due strumenti hanno bisogno della stessa cosa, quella
  cosa scende in `components/`, `audio/` o `core/`. Se uno strumento deve reagire a un altro (per
  esempio fermarsi quando cambia schermata), usa un aggancio.
- **Il MIDI entra da `midi/`.** Lo strumento esporta funzioni (`keyOn`, `polyKey`, `bassKey`,
  `triggerPad`...) e `midi/dispatch.js` le chiama. Lo strumento non legge lo stato del LEARN.
- **I nomi dei parametri sono per sempre.** Finiscono nei programmi salvati e nei backup. Un
  parametro nuovo ha un valore predefinito, così i programmi vecchi si caricano uguali.

- **Il motore legge i parametri dentro l'overlay.** L'aftertouch cambia quello che si sente, non il
  programma: chi manda `synthParams` o `polyParams` al suono lo fa dentro `synthOverlay.run()` o
  `polyOverlay.run()` (`core/param-overlay.js`). Chi salva li legge fuori.

## Come aggiungere

- Un parametro: il valore predefinito nei dati, la lettura nel motore, il controllo nel pannello con
  un identificatore stabile; se è collegabile con LEARN, nel `knobRegistry`.
- Un programma di fabbrica: una voce nel file dei dati, con le impostazioni degli effetti (`fx`) se
  servono.
- I banchi del Poli 8 stanno in `poly8/layout.js`: banchi 1–5 i classici (`factory-classics.js`),
  dal banco 6 i banchi propri, almeno 2 («I MIEI SUONI», «I MIEI SUONI 2»), di più se i dati salvati
  ne hanno bisogno (`polyBanksFor`). I nomi vengono da `polyBankNames()` in `poly8/programs.js`.
  I dati salvati prima del layout 2 si convertono al caricamento con `migratePolyLayout` (pura).
  I banchi propri si aggiungono, spostano, rinominano ed eliminano con le funzioni pure di
  `poly8/bank-ops.js` (al massimo 16 banchi, il limite del Program Change); i nomi scelti stanno in
  `v3poly.banks` (`null` = nome predefinito, che segue la lingua). **I classici sono bloccati:**
  SALVA su un classico va nel primo posto libero dei banchi propri, SALVA IN… e il trascinamento
  su un classico vengono rifiutati, un classico trascinato su un posto proprio si copia. Un posto senza suono di fabbrica
  è vuoto (`isEmptyPolyProgram`) finché la persona non ci salva o importa un suono. I suoni
  personali non vanno nel codice pubblico: si consegnano come file da importare.
- Il reset di fabbrica di uno strumento sta in `factory/` alla radice: un file da importare che
  mette a `null` i dati dello strumento. Uno strumento nuovo, o una chiave nuova, va aggiunto lì e
  nel test che carica `factory/tutti-gli-strumenti-fabbrica.json`. Con il dato a `null` lo
  strumento deve ripartire dai suoi dati di fabbrica senza errori.
- Un comportamento nuovo e lungo (un nuovo sequencer, un nuovo modo di suonare): un file nuovo nella
  cartella dello strumento, con il suo `init()` chiamato da `src/modules/main.js`.

## Da evitare

- Copiare tastiera, manopole o ruote: si usano i componenti.
- Allungare un file oltre le 500 righe: si divide per responsabilità.

## Debito

- **Import tra strumenti** (12): `synth/keyboard.js` → `bass/engine.js`, `bass/panel.js`,
  `poly8/keyboard.js`; `synth/banks.js` → `poly8/midi.js`; `poly8/keyboard.js` →
  `synth/keyboard.js`, `synth/wheels.js`; `poly8/midi.js` → `bass/engine.js`, `drumpad/edit.js`,
  `drumpad/programs.js`; `bass/engine.js` e `drumpad/edit.js` → `synth/voice.js`;
  `bass/panel.js` → `synth/wheels.js`. Le ruote e la costruzione della tastiera a schermo sono
  servizi comuni travestiti da Synth: vanno in `components/`. La parte di `synth/voice.js` usata dal
  basso e dal drumpad va in `audio/`.
- **Import verso l'alto:** `synth/panel.js` → `midi/learn-arm.js`; `poly8/midi.js` →
  `midi/map.js`, `midi/learn-arm.js`, `midi/default-cc.js`; `drumpad/edit.js` → `midi/map.js`;
  `synth/keyboard.js` → `setScreen`; `synth/transport.js`, `synth/autosave.js` → `ui/dock.js`;
  `synth/banks.js`, `poly8/views.js` → `ui/wide-view.js`.
- **DOM nei motori:** `bass/engine.js`, `poly8/engine.js`.
- **File lunghi:** `synth/banks.js` (~990 righe), `poly8/factory-classics.js` (dati, va bene).
