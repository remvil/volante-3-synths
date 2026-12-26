# Layer midi

**Cosa fa:** tutto il MIDI. Ingressi (`input.js`: `midiInit`, `midiInputs`), smistamento
(`dispatch.js`: `onMidi`, catena di strati con `addMidiLayer`, `midiNoteOn`), controlli in ingresso
(`cc.js`), mappa e stato del LEARN (`map.js`: `midiMap` salvata in `v3midi`, `learnMode`), armare
un controllo (`learn-arm.js`), salvare un collegamento (`learn.js`), LEARN per strumento e RESET
MIDI (`learn-per-instrument.js`), interruttori collegabili (`learn-switches.js`; i collegamenti per strumento in `switch-links.js`), più tastiere e
mappa guidata della MPK (`keyboards.js`), mappatura libera e terza tastiera (`free-mapping.js`),
CC predefiniti (`default-cc.js`), registro (`midi-log.js`; l'aftertouch raggruppato per pressione in `aftertouch-log.js`), display e luci della SL MkIII
(`sl-mk3.js`), aftertouch (`aftertouch.js`: TOUCH, il collegamento sta nel programma in `params.touch`; la
luce è `ui/touch-light.js`).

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

## LEARN con e senza tastiera

- `needMIDI()` (`input.js`) dice se c'è almeno un dispositivo in ingresso.
- Con un dispositivo, LEARN fa due cose: **associa** un controllo a un posto della fila e
  **impara** il CC che arriva subito dopo (entro 15 secondi, poi il posto tiene il CC che aveva).
- Senza dispositivo il pulsante MIDI entra lo stesso in LEARN, ma solo per **associare**: il posto
  cambia controllo e tiene il CC salvato; toccare un controllo per imparare un CC dà un avviso
  (`armKnobForLearn`) invece di metterlo in attesa. I badge con i CC salvati si vedono anche così.
- Interruttori sui tasti e sui pad della fila (`learn-switches.js`): senza dispositivo un
  interruttore trascinato su un posto prende il tasto già salvato per quel posto; un posto mai
  imparato avvisa che serve la tastiera. Toccare un interruttore per impararlo avvisa allo stesso modo.
- Ruote PITCH e MOD: non hanno un CC da imparare, quindi senza dispositivo il collegamento si salva
  subito (trascinando il controllo sulla ruota, o toccando la ruota e poi il controllo).
- COLLEGA NOTA del pad (`reset.js`): senza dispositivo avvisa invece di aspettare una nota.
- Codice nuovo che aspetta un CC o una nota controlla `needMIDI()` prima di mettersi in attesa.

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
- In `keyboards.js` la mappa guidata della MPK (`needMPK()`) richiede proprio la MPK, perché
  impara la disposizione delle sue manopole: è giusto così. Non va usata per altro.
- I CC riservati sono ripetuti a mano in `cc.js`, `keyboards.js`, `free-mapping.js`,
  `learn-per-instrument.js`, `sl-mk3.js` e `live/slot-learn.js`. Vanno in una funzione sola
  (`isReservedCC(ch, cc, profilo)`) usata da tutti.
- (Risolto) Le funzioni `replaceX` che sostituivano una funzione di un altro modulo sono diventate
  agganci espliciti: `afterSaveMidiMap`, `afterMidiInit`, `afterSetSlDisplay`, `beforeSendToSlMk3`,
  `interceptMidiCC`, `interceptArmKnobForLearn`. Non dipendono più dall'ordine degli `init()`.
