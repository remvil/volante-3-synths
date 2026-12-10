# Layer components

**Cosa fa:** i controlli riutilizzabili dell'interfaccia: manopola (`knob.js`), selettore
(`segmented.js`), ruota (`wheel.js`), fader del master (`fader.js`), tastiera a schermo
(`keyboard.js`, una sola per Synth, Poli 8 e Basso).

**Può importare:** `core/`, `ui/dom.js`, `ui/toast.js`, `src/i18n/`.

## Regole

- Un componente non sa quale strumento lo usa. Riceve l'elemento in cui disegnarsi e un oggetto di
  opzioni con i valori e le funzioni da chiamare (lettura, scrittura, cambio), e restituisce un
  oggetto con i suoi metodi (`build`, `mark`, `set`...).
- Lo stato del valore appartiene allo strumento: il componente lo legge e lo scrive con le funzioni
  che riceve, non con variabili importate.
- Un controllo collegabile con LEARN riceve il suo identificatore stabile da chi lo crea e si
  registra in `knobRegistry` (`ui/dom.js`). L'identificatore non si costruisce dal testo tradotto.
- Lo stile sta in `src/css/stile.css`, nelle classi del componente.

## Come aggiungere

- Un componente nuovo: un file suo che esporta una funzione `nome(elemento, opzioni)`.
- Un comportamento nuovo di un componente esistente: un'opzione in più, con un valore predefinito
  che lascia uguale il comportamento di chi già lo usa.

## Da evitare

- Copiare un componente dentro uno strumento per cambiarlo un po': si aggiunge un'opzione.
- Ascoltatori su `document` o `window` che restano attivi dopo che il componente non serve più.

## Debito

Questi import vanno verso l'alto. Il modo giusto è passare la cosa come opzione o usare un aggancio:

- `knob.js`, `fader.js`: `learnMode` da `midi/map.js`; `knob.js`: `armKnobForLearn` da
  `midi/learn-arm.js`. Il componente dovrebbe ricevere un'opzione `onLearnClick` invece di sapere
  cos'è il LEARN.
- `segmented.js`: `ICONS`, `WNAME` da `instruments/synth/panel.js`. Le icone delle onde vanno
  passate dal pannello del Synth, o spostate in un file di dati comune.
- `knob.js`, `fader.js`, `wheel.js`, `keyboard.js`, `segmented.js`: `initAudio` da
  `audio/engine.js`, per accendere l'audio al primo tocco. Andrebbe fatto una volta sola, da chi
  costruisce la pagina (`ui/power-on.js` o un ascoltatore unico), non da ogni controllo.
