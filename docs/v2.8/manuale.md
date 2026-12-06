# Volante 3 · Manuale (V2.8)

## 1. I quattro strumenti

In alto scegli lo strumento: **SYNTH**, **PAD**, **POLI 8**, **BASSO**, più la pagina **LIVE**.

![Il Synth con SHORTCUT LIVE aperto](img/01-synth.png)

*Il Synth. In alto il display, i pulsanti degli strumenti, REC e MASTER; sotto la barra MIDI e lo SHORTCUT LIVE.*

- **Synth**: monofonico a 3 oscillatori.
- **Pad**: 8 pad, 10 programmi, vista EDIT per costruire i suoni.
- **Poli 8**: polifonico a 8 voci, due pannelli (STILE V e STILE 800).
- **Basso**: 20 preset e giri dimostrativi.

![Il Poli 8](img/02-poli8.png)

*Il Poli 8: stessa barra MIDI in alto, banchi e programmi sotto i pannelli.*

![Il Pad](img/04-pad.png)

*Il Pad con le sue 8 casse.*

## 2. Accendere e collegare le tastiere

1. Collega le tastiere MIDI e apri Volante 3 (app Mac, oppure `app/index.html` in Chrome).
2. Premi **ACCENDI**.
3. Il pulsante **MIDI** si accende quando una tastiera è collegata e lampeggia quando riceve messaggi.

## 3. La barra MIDI (Synth e Poli 8)

![La barra MIDI del Poli 8, numerata](img/03-barra-midi.png)

I numeri nell'immagine corrispondono alla prima colonna della tabella (7 = HOLD, UNISONO e STOP; 6 e 7 solo sul Poli 8).

Sopra i pannelli di Synth e Poli 8 c'è la stessa barra, sempre nello stesso posto:

| N. | Controllo | A cosa serve |
|---|---|---|
| 1 | **MIDI** | Attiva il MIDI e mostra l'attività; premuto entra in modalità learn (vedi §6) |
| 2 | ~~DISPLAY SL~~ | Tolto: il display della Novation SL MkIII si accende da solo quando la tastiera è collegata (vedi [guida SL 49](guida-sl49.md)). Nell'immagine compare ancora |
| 3 | **RESET MIDI** | Azzera i collegamenti MIDI dello strumento in cui sei |
| 4 | **SUONA DA** | Sceglie quale tastiera suona questo strumento: TUTTE, SL, MPK, VOX, ALTRA |
| 5 | **?** | Mappa delle tastiere: cosa fanno adesso manopole, pad e tasti |

Solo sul Poli 8, a destra della barra: **6 · OTT** (ottava), **7 · HOLD**, **UNISONO**, **STOP**. Il tasto **8 · DASHBOARD LIVE** è descritto al §8.

## 4. Il display in alto

Mostra due cose a seconda del momento:

- **Mentre suoni**: l'onda reale in uscita (verde sul Synth, ambra sul Poli 8).
- **A riposo**: il nome del programma selezionato.

È una vista rapida: per scegliere, salvare e rinominare si usano i banchi sotto.

## 5. Banchi e programmi

Su Synth e Poli 8 i **banchi** stanno sotto i pannelli dei suoni, così la parte di controllo MIDI resta sempre in alto. Qui scegli il programma, lo salvi (**SALVA**, **SALVA IN…**) e puoi tornare ai suoni originali con **FABBRICA** (Poli 8).

**Spostare e copiare (con il mouse):** trascina un programma su un altro per scambiarli; tieni premuto **Alt** (Opt sul Mac) per copiarlo invece di scambiarlo. Durante il trascinamento, fermandoti un attimo su un tasto banco cambi banco, così puoi lasciare il programma in un altro banco. Per copiare un banco intero, trascina il suo tasto banco sul tasto di un altro banco e conferma: i suoni del banco di arrivo vengono sostituiti.

## 6. Mappare manopole e fader (MIDI learn)

1. Premi **MIDI** per entrare in modalità learn.
2. Clicca la manopola o lo slider di Volante che vuoi controllare (si illumina).
3. Muovi il controllo sulla tastiera: il collegamento è fatto e sul controllo compare il numero **CC**.

Note:
- Si possono mappare solo manopole e slider. I tasti on/off (per esempio OSC ON/OFF) non sono ancora mappabili.
- Il fader 8 (CC 48) è il **master**, la rotella MOD (CC 1) e il sustain (CC 64) hanno funzioni fisse.
- **RESET MIDI** cancella i collegamenti dello strumento in cui sei.

## 7. Il tasto ? · mappa delle tastiere

![Mappa delle tastiere](img/08-mappa-tastiere.png)

*Dall'alto: MPK Mini, SL 49 e TASTIERA 3.*

Mostra cosa fa ogni manopola e ogni pad delle tastiere. Per la MPK clicca una manopola o un pad per rimapparlo, oppure usa **MAPPA TUTTA LA MPK** per farlo in sequenza. C'è posto anche per una terza tastiera qualsiasi (**TASTIERA 3**, vedi §8).

## 8. Pagina LIVE e SHORTCUT LIVE

### Pagina LIVE

![La pagina LIVE in modalità COMPONI](img/06-live-componi.png)

*COMPONI: a destra i controlli dei quattro strumenti, a sinistra i posti da riempire.*

![La pagina LIVE pronta per il concerto](img/07-live.png)

*La pagina LIVE finita, con le manopole della MPK collegate (CC70–77 nell'esempio).*

È il pannello del concerto. **✎ COMPONI** apre a destra l'elenco dei controlli di Synth, Pad, Poli 8 e Basso: trascinali sui posti (8, 12 o 16) o toccali e poi tocca il posto. **MANOPOLA / SLIDER** cambia il tipo, **✕** lo toglie. **RINOMINA** e **ELIMINA** lavorano sul pannello scelto. **MAPPA LA MPK SU 1–8** collega le otto manopole della MPK ai primi otto posti.

### SHORTCUT LIVE (nuovo nome della fila live)

![Synth con DASHBOARD LIVE spento](img/10-synth-dashboard-nascosto.png)

*Con DASHBOARD LIVE spento lo SHORTCUT LIVE sparisce e resta più spazio per i suoni (confronta con la prima immagine).*

Sotto Synth e Poli 8 c'è la fila delle manopole 1–8 e dei fader della tastiera, ora chiamata **SHORTCUT LIVE**.

- **La forma segue la tastiera** scelta in **SUONA DA** (**49SL**, **MPK**, **VOX**, **ALTRA**): non serve cambiare scheda.
- **49SL**: ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader e i tasti ▲ ▼ ■ ▶ ● a destra.
- **✎ COMPONI**: trascini i controlli sui posti.
- **DASHBOARD LIVE** (ultimo tasto a destra della barra MIDI): mostra o nasconde lo SHORTCUT LIVE con una piccola animazione. Quando studi un suono lo nascondi, in concerto lo mostri. La scelta viene ricordata.

#### Mappare manopole, tasti e ruote sulla fila

1. Premi **LEARN**: i controlli mappabili si vedono tratteggiati.
2. Clicca un posto della fila (manopola, fader, tasto, PITCH, MOD) e muovi o premi il controllo sulla tastiera; poi tocca il controllo sul pannello. Oppure fai al contrario: trascina il controllo del pannello su un posto e muovi o premi sulla tastiera.
3. Per togliere il collegamento trascina il controllo dalla fila verso il pannello.
4. Se la manopola, il tasto o la ruota comanda già qualcos'altro, compare ANNULLA / CONFERMA: solo con CONFERMA il vecchio collegamento viene sostituito.

Sono mappabili anche i bottoni: forme d'onda di oscillatori e LFO, step e play del sequencer, HOLD, MONO, UNISONO, effetti, banchi e programmi (con PROG ◀ ▶), pad e le ruote pitch e filtro a schermo. Un tasto fisico (come ▶) può per esempio far partire il sequencer.

### Tastiera 3

In **?** scegli nome, porta MIDI e modello (per esempio Arturia MiniLab 3, KeyLab Essential 49, Launchkey Mini/49 MK3, Oxygen Pro 49, nanoKONTROL2, Nektar Impact LX25+ o generica). **MAPPA TUTTA** la mappa in sequenza, **AZZERA** la cancella.

## 9. Registro MIDI e finestre mobili

![Il registro MIDI](img/09-registro-midi.png)

*Ogni riga dice da quale tastiera arriva il messaggio e cosa ha fatto in Volante.*

Si apre cliccando la **scritta della versione** (es. «V2.8.0») sotto il logo in alto. Mostra i messaggi in arrivo e le porte: utile per scoprire che numero manda un tasto. Ha **ONDA** (apre la finestra dell'onda), **COPIA**, **CANCELLA**, **CHIUDI**.

Dalla V2.7.2 le finestre del registro e dell'onda si **trascinano** dalla barra del titolo:
- la posizione viene ricordata;
- **doppio clic** sulla barra le rimette al loro posto;
- quella che tocchi passa davanti.

## 10. Scorciatoie dal computer

**Z** e **X** abbassano e alzano l'ottava dalla tastiera del computer.

## 11. Registrare, salvare, fare backup

- **REC** registra l'uscita: i file finiscono in **Musica/Volante**.
- Suoni, banchi e mappature sono salvati nell'app (`~/Library/Application Support/Volante 3`) o nel browser.
- **BACKUP** (schermata iniziale e tasto `?`) ti chiede cosa salvare: Synth, Poli 8, Drumpad, Basso, LIVE, MIDI, impostazioni, campioni audio. **IMPORTA** legge il file e ti chiede cosa ripristinare; poi l'app si ricarica. Fallo prima di cambiare computer o reinstallare.
- Il vecchio **⬇ ESPORTA BACKUP / ⬆ IMPORTA BACKUP** nel Synth resta, e i suoi file si possono importare anche con il nuovo IMPORTA.

## 12. Problemi comuni

| Sintomo | Cosa fare |
|---|---|
| La tastiera non risponde | Ricollega, premi **MIDI**, controlla **SUONA DA**. In Chrome consenti l'accesso MIDI |
| Suona lo strumento sbagliato | Cambia **SUONA DA** sullo strumento giusto |
| Un controllo è collegato male | Entra in learn e rifallo, oppure **RESET MIDI** |
| Il display della SL non si accende | Vedi [guida SL 49](guida-sl49.md) |
| Voglio ripartire pulito | **RESET MIDI** e rimappa; i suoni salvati non si toccano |
