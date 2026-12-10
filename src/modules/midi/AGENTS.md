# Layer midi

**Cosa fa:** tutto il MIDI. Ingressi (`input.js`: `midiInit`, `midiInputs`), smistamento
(`dispatch.js`: `onMidi`, catena di strati con `addMidiLayer`, `midiNoteOn`), controlli in ingresso
(`cc.js`), mappa e stato del LEARN (`map.js`: `midiMap` salvata in `v3midi`, `learnMode`), armare
un controllo (`learn-arm.js`), salvare un collegamento (`learn.js`), LEARN per strumento e RESET
MIDI (`learn-per-instrument.js`), interruttori collegabili (`learn-switches.js`), più tastiere e
mappa guidata della MPK (`keyboards.js`), mappatura libera e terza tastiera (`free-mapping.js`),
CC predefiniti (`default-cc.js`), registro (`midi-log.js`), display e luci della SL MkIII
(`sl-mk3.js`).

**Può importare:** tutti i layer sotto (`core`, `components`, `audio`, `effects`, `instruments`),
`ui/`, `src/i18n/`. È un layer che orchestra.

## Regole

- **Un solo ingresso.** Ogni porta chiama `dispatchMidi`; nessun altro modulo ascolta le porte.
  Chi vuole intercettare un messaggio aggiunge uno strato con `addMidiLayer((ev, next) => ...)` e
  chiama `next(ev)` se non lo gestisce.
- **Una tastiera è un profilo.** Il modello (MPK, SL, altra) si riconosce dal nome della porta in
  `keyboards.js`. Il codice comune non fa `if (MPK)`: chiede al profilo.
- **«C'è un dispositivo» vuol dire `midiInputs().length > 0`**, qualunque sia il modello.
- **Un collegamento salvato vale anche a tastiera staccata.** La chiave è `canale:CC`, la
  destinazione è l'identificatore stabile del controllo. Si mostra e si modifica anche senza
  dispositivo; solo l'apprendimento di un CC nuovo ha bisogno del dispositivo.
- I CC riservati (pad della MPK 51–58 sul canale 1, 48 e 76–79 della SL) non si possono collegare
  a un controllo. L'elenco dovrebbe stare in un punto solo (vedi «Debito»).

## Regole decise, non ancora nel codice

Da implementare nel ramo `feature/live-controls-fixes`:

- La fila LIVE fa due cose: **associare** un controllo di uno strumento a un posto, e
  **imparare** il CC (MIDI Learn). Con un dispositivo collegato (`needMIDI()` vero) fa entrambe,
  come un'unica operazione: o si salvano destinazione e CC insieme, o niente. Senza dispositivo fa
  solo l'associazione, e il CC già salvato per quel posto resta.
- Il CC collegato a un posto si vede anche quando la tastiera è staccata.

## Come aggiungere

- Una tastiera nuova: un profilo in `keyboards.js` e un test in `tests/` con una porta finta
  (come `tests/mpk.py` e `tests/sl.py`).
- Un tipo di controllo collegabile nuovo: identificatore stabile, registrazione nel LEARN, voce nel
  backup se si salva.

## Da evitare

- Logica di uno strumento dentro `dispatch.js`: lo strumento esporta una funzione, il dispatch la
  chiama.
- Cambiare il formato di `v3midi` senza conversione: le persone hanno mappature salvate.

## Debito

- `keyboards.js` (~600 righe), `free-mapping.js` (~680), `learn-switches.js` (~720) hanno quasi
  tutto dentro `init()`. Si dividono portando fuori le funzioni che non dipendono dall'avvio.
- In `keyboards.js` la mappa guidata controlla solo la MPK (`needMPK()`): va generalizzata con la
  regola «c'è un dispositivo» sopra.
- I CC riservati sono ripetuti a mano in `cc.js`, `keyboards.js`, `free-mapping.js`,
  `learn-per-instrument.js`, `sl-mk3.js` e `live/live-page.js`. Vanno in una funzione sola
  (`isReservedCC(ch, cc, profilo)`) usata da tutti.
- `replaceMidiCC` e le altre funzioni `replaceX` avvolgono una funzione di un altro modulo. Se ne
  servono altre, si fa un aggancio come `addMidiLayer`.
