# Volante · Manuale (V2.9)

## 1. I quattro strumenti

In alto scegli lo strumento: **MINI**, **SAMP**, **POLI**, **BASS**, più la pagina **LIVE**. Ogni schermata ha la stessa testata: a sinistra il nome (VOLANTE-MINI, VOLANTE-SAMP…), poi il display, i pulsanti degli strumenti, BACKUP, REC, la presa degli effetti e il MASTER.

![Il MINI](img/02-mini.png)

*Il MINI. Sotto la testata la barra MIDI e lo SHORTCUT LIVE, poi i pannelli del suono, i banchi e la tastiera.*

- **MINI**: monofonico a 3 oscillatori, con sequencer e arpeggiatore (prima si chiamava Synth).
- **SAMP**: 8 pad, 10 programmi, vista EDIT per costruire i suoni e i suoi effetti (prima Pad o Drumpad).
- **POLI**: polifonico a 8 voci, due pannelli (STILE V e STILE 800) (prima Poli 8).
- **BASS**: 20 preset e giri dimostrativi (prima Basso).

![Il POLI](img/05-poli.png)

*Il POLI: stessa barra MIDI in alto, banchi e programmi sotto i pannelli.*

![Il SAMP](img/04-samp.png)

*Il SAMP con i suoi 8 pad.*

![Il BASS](img/06-bass.png)

*Il BASS: il manico mostra corda e tasto della nota che suoni.*

## 2. Accendere e scegliere la lingua

![La schermata iniziale](img/01-avvio.png)

1. Collega le tastiere MIDI e apri Volante (app per Mac o Windows, oppure `app/index.html` in Chrome).
2. Sotto **ACCENDI** scegli la lingua: **IT** o **EN**. La pagina si ricarica nella lingua scelta; i collegamenti MIDI restano gli stessi.
3. Premi **ACCENDI**.
4. Il pulsante **MIDI** si accende quando una tastiera è collegata e lampeggia quando riceve messaggi.

**BACKUP** e **IMPORTA** sono anche qui (vedi §13).

> **Se vieni dalla 2.8.** Fino alla 2.8 l'app si chiamava *Volante 3* e teneva i dati in un'altra cartella. Fai un **BACKUP** con la versione vecchia, installa la 2.9 e premi **IMPORTA** nella schermata iniziale.

## 3. La testata

- **Display**: mentre suoni mostra l'onda in uscita, a riposo il programma scelto. Un clic sul display apre l'elenco dei suoni (MINI: 5 banchi da 8 suoni; POLI e BASS: i loro programmi).
- **◀ ▶** accanto al display: suono precedente e successivo.
- **MINI · SAMP · POLI · BASS · LIVE**: cambiano schermata.
- **BACKUP**: salva o ripristina, scegliendo cosa (§13).
- **REC**: registra quello che suona (§13).
- **Presa FX**: gli effetti (§7).
- **MASTER**: il volume di tutto. Il fader 8 della 49SL lo muove sempre.

![Il menu dei suoni del MINI](img/11-menu-suoni.png)

*Clic sul display del MINI: in alto i banchi, sotto gli 8 suoni del banco.*

## 4. La barra MIDI (MINI e POLI)

![La barra MIDI](img/03-barra-midi.png)

| Controllo | A cosa serve |
|---|---|
| **MIDI** | Attiva il MIDI e mostra l'attività; premuto entra in **LEARN** (§8) |
| **RESET MIDI** | Azzera i collegamenti MIDI (§5) |
| **SUONA DA** | Quale tastiera suona lo strumento: TUTTE, 49SL, MPK, VOX, ALTRA. Il puntino verde indica le tastiere collegate |
| **?** | Mappa delle tastiere e TASTIERA 3 (§9) |
| **DASHBOARD LIVE** | Mostra o nasconde lo SHORTCUT LIVE (§10) |

Sul POLI a destra ci sono anche **OTT**, **HOLD**, **UNISONO** e **STOP**.

## 5. RESET MIDI

![RESET MIDI](img/12-reset-midi.png)

**RESET MIDI** chiede cosa azzerare:

- **SOLO MINI** (o lo strumento in cui sei): i collegamenti di questo strumento.
- **TUTTO**: tutti gli strumenti, la pagina LIVE, le manopole della MPK, PITCH e MOD.
- **ANNULLA** (o Esc): non cambia niente.

Il fader 8 della 49SL resta sempre il **master**. I suoni salvati non si toccano.

## 6. Banchi e programmi

Su MINI e POLI i **banchi** stanno sotto i pannelli. Qui scegli il programma, lo salvi (**SALVA**, **SALVA IN…**) e torni al suono originale con **FABBRICA**.

**Spostare e copiare (con il mouse):** trascina un programma su un altro per scambiarli; tieni premuto **Alt** (Opt sul Mac) per copiarlo. Durante il trascinamento, fermandoti un attimo su un tasto banco cambi banco. Per copiare un banco intero trascina il suo tasto banco su un altro banco e conferma.

## 7. Effetti

![La presa FX e il suo menu](img/07-presa-fx.png)

Tra REC e MASTER c'è una **presa**: quando gli effetti dello strumento sono accesi si vede il cavo inserito. Un clic apre il menu:

- **BASE**: accende o spegne gli effetti dello strumento sullo schermo (spento = niente ensemble e niente mandate). L'ingranaggio **⚙** apre la sua scheda.
- **R-ECHO** e **TAMBURO**: aprono i due echi.

### La scheda dello strumento

![Scheda dello strumento](img/08-effetti-strumento.png)

Ogni strumento (MINI, POLI, BASS) ha:

- **ENSEMBLE**, un coro triplo in serie: modi **I** (lento), **II** (veloce), **I+II** (insieme), profondità, velocità, livello, ampiezza stereo, tono, fruscio.
- **MANDATE AGLI ECHI**: **ECO 1** manda allo R-ECHO, **ECO 2** al TAMBURO.

Ensemble e mandate si salvano **nel programma**: cambiando suono cambiano con lui. Un programma che non li ha parte con le mandate a zero e l'ensemble spento.

Le manopole **Eco** nei pannelli del MINI e del POLI sono le stesse mandate (R-ECHO e TAMBURO).

### R-ECHO

![R-ECHO](img/09-effetti-r-echo.png)

Eco a nastro a tre testine con riverbero a molla:

- **MODO** (1–12): quali testine e la molla. Passa con il mouse sul modo per i dettagli.
- **VELOCITÀ** (velocità del nastro, sotto i tempi delle testine), **RIPETIZIONI**, **ECO LEVEL**, **RIVERBERO**, **INGRESSO**, **USCITA**.
- **TAP**: batti due volte il tempo della testina 1. **BYPASS**: ferma l'ingresso senza tagliare le code. **1·2·3 / D'EPOCA**: distanza tra le testine.
- I cursori in basso danno il carattere del nastro: drive, wow e flutter, ampiezza, saturazione, bassi, acuti, usura, fruscio.

### TAMBURO

![TAMBURO](img/10-effetti-tamburo.png)

Eco a tamburo magnetico con quattro testine (**T1–T4**, accendi quelle che vuoi): velocità, ripetizioni, **SWELL** (le ripetizioni crescono invece di calare), livello, e in basso drive, tono, motore, ampiezza. Anche qui c'è **TAP**.

### Da sapere

- R-ECHO e TAMBURO sono **condivisi** da tutti gli strumenti: le impostazioni si salvano da sole e sono nel BACKUP (voce «Effetti»).
- Tutti i controlli degli effetti si collegano con **LEARN**, come le manopole dei pannelli.
- Il **SAMP** ha i suoi effetti (filtro, drive, eco, riverbero e le scene) nella sua schermata, tasto **FX**.
- La finestra EFFETTI si sposta trascinandola e si stacca in una finestra propria (§11).

## 8. Mappare manopole e fader (MIDI learn)

1. Premi **MIDI** per entrare in LEARN: i controlli mappabili si vedono tratteggiati.
2. Clicca la manopola o il cursore di Volante che vuoi controllare (si illumina).
3. Muovi il controllo sulla tastiera: il collegamento è fatto e sul controllo compare il numero **CC**.

Sono mappabili anche i bottoni (forme d'onda, step e play del sequencer, HOLD, MONO, UNISONO, banchi e programmi con ◀ ▶, pad, scene) e i controlli degli effetti.

Il fader 8 della 49SL è il **master**, il sustain (CC 64) fa HOLD.

## 9. Il tasto ? · mappa delle tastiere

![Mappa delle tastiere](img/13-mappa-tastiere.png)

Qui si configura la **TASTIERA 3**, una tastiera qualsiasi in più: nome, porta MIDI e modello (Arturia MiniLab 3, KeyLab Essential 49, Launchkey Mini/49 MK3, Oxygen Pro 49, nanoKONTROL2, Nektar Impact LX25+ o generica). **MAPPA TUTTA** la impara in sequenza, **AZZERA** la cancella. In alto ci sono anche **BACKUP** e **IMPORTA**.

MPK Mini e 49SL si collegano con LEARN dalla schermata principale (§8, §10).

## 10. SHORTCUT LIVE e pagina LIVE

### SHORTCUT LIVE

Sotto la barra MIDI di MINI e POLI c'è la fila delle manopole 1–8 e dei fader della tastiera.

- **La forma segue la tastiera** scelta in **SUONA DA**: con **49SL** ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader e i tasti ▲ ▼ ■ ▶ ● a destra; con **MPK** 8 manopole e 8 pad.
- **DASHBOARD LIVE** la mostra o la nasconde. La scelta viene ricordata.

**Collegare un posto della fila:**

1. Premi **MIDI** (LEARN).
2. Trascina un controllo del pannello su un posto della fila, poi gira la manopola (o premi il tasto) sulla tastiera. Oppure clicca il posto, muovi il controllo sulla tastiera e poi clicca il controllo sul pannello.
3. Per togliere un collegamento trascina il controllo dalla fila verso il pannello.
4. Se il controllo della tastiera comanda già qualcos'altro compare **ANNULLA / CONFERMA**: solo con CONFERMA il vecchio collegamento viene sostituito.

### Pagina LIVE

![La pagina LIVE](img/16-live.png)

È il pannello del concerto: i controlli che ti servono, presi dai quattro strumenti, su 8, 12 o 16 posti.

![COMPONI](img/17-live-componi.png)

*✎ COMPONI apre a destra i controlli di MINI, SAMP, POLI e BASS.*

- **✎ COMPONI**: trascina i controlli sui posti, oppure toccali e poi tocca il posto. **✕** toglie un posto.
- **PANNELLO**: più pannelli (CONCERTO 1, 2…), **+** ne crea uno, **RINOMINA** ed **ELIMINA** lavorano su quello scelto.
- **MAPPA LA MPK SU 1–8** collega le otto manopole della MPK ai primi otto posti.
- Un posto collegato funziona anche quando guardi un altro strumento.

## 11. Registro MIDI, onda e pannelli che si staccano

![Il registro MIDI](img/14-registro-midi.png)

*Ogni riga dice da quale tastiera arriva il messaggio e cosa ha fatto in Volante.*

Il **registro MIDI** si apre cliccando la scritta della versione sotto il logo (es. «V2.9.0»). Mostra i messaggi in arrivo e in uscita: utile per scoprire che numero manda un tasto. Ha **ONDA** (l'onda in uscita), **COPIA**, **CANCELLA** e la **✕** per chiudere.

**Pannelli che si staccano.** Registro MIDI, ONDA ed EFFETTI hanno in alto a destra l'icona con i due riquadri: la finestra esce da Volante e diventa una finestra propria, che puoi spostare (anche su un altro schermo) e ridimensionare. L'icona la rimette dentro; la **✕** la chiude. Posizione e grandezza vengono ricordate. Nel browser, se non si apre, consenti le finestre popup per Volante.

Dentro Volante le finestre si **trascinano** dalla barra del titolo; **doppio clic** sulla barra le rimette al loro posto.

## 12. Scorciatoie dal computer

- La fila di tasti **A S D F G H J K…** suona come una tastiera.
- **Z** e **X** abbassano e alzano l'ottava.
- Sul MINI la **barra spaziatrice** fa partire e ferma il sequencer.
- **Esc** chiude menu e finestre.

## 13. Registrare, salvare, fare backup

![BACKUP](img/15-backup.png)

- **REC** registra l'uscita (dopo il limitatore): i file finiscono in **Musica/Volante**.
- Suoni, banchi, effetti e collegamenti sono salvati nell'app (Mac: `~/Library/Application Support/Volante`, Windows: `%APPDATA%\Volante`) o nel browser.
- **BACKUP** (in ogni schermata, nella schermata iniziale e nel tasto `?`) → **ESPORTA** chiede cosa salvare: MINI, POLI, SAMP, BASS, Effetti, LIVE, MIDI, impostazioni, campioni audio. **IMPORTA** legge il file e chiede cosa ripristinare; poi l'app si ricarica. Fallo prima di cambiare computer, reinstallare o aggiornare.
- **⬇ ESPORTA BACKUP / ⬆ IMPORTA BACKUP** nel pannello RITMO del MINI fanno la stessa cosa.

## 14. Problemi comuni

| Sintomo | Cosa fare |
|---|---|
| La tastiera non risponde | Ricollega, premi **MIDI**, controlla **SUONA DA**. In Chrome consenti l'accesso MIDI |
| Suona lo strumento sbagliato | Cambia **SUONA DA** sullo strumento giusto |
| Un controllo è collegato male | Entra in LEARN e rifallo, oppure **RESET MIDI › SOLO …** |
| Voglio ripartire pulito | **RESET MIDI › TUTTO** e rimappa; i suoni salvati non si toccano |
| Dopo l'aggiornamento mancano i miei suoni | Sono nella cartella della 2.8: **IMPORTA** il backup (§2) |
| Il display della SL non si accende | Vedi la [guida 49SL](guida-sl49.md) |
| Un pannello staccato non si apre (browser) | Consenti le finestre popup per la pagina di Volante |
| Un suono di fabbrica non ha più l'eco | Il vecchio eco interno non c'è più: alza **ECO 1** o **ECO 2** nella scheda dello strumento (§7) |
