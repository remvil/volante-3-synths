# Volante · Manuale (V2.11.2)

## Novità della 2.11.2

- I **bottoni** della fila collegati con LEARN sono separati per strumento: lo stesso tasto può fare una cosa sul MINI e un'altra sul POLI.

## Novità della 2.11.0

- **TOUCH**: su MINI e POLI l'aftertouch muove il controllo che scegli tu, diverso per ogni suono.
- Nella pagina LIVE, **◀ ▶** passano al pezzo precedente o successivo e **DASHBOARD LIVE** apre i controlli dello strumento in uso. Vedi il capitolo 10.
- Eliminare un pezzo chiede conferma.
- Un doppio clic sul display di MINI, POLI o BASS apre **ONDA**.
- **RESET MIDI** compare solo con il LEARN acceso.
- Importando un file, i classici del POLI non modificati non vengono ricaricati.

## Novità della 2.10.0

- **La pagina LIVE è la scaletta del set.** I pezzi in ordine, ognuno con il suo strumento e programma. Vedi la sezione 10.
- **Post-it.** Appunti da attaccare ai pezzi, che compaiono sullo strumento quando carichi quel programma.
- **BACKUP** non è più nelle testate: sta nella pagina LIVE, nella pagina `?` e nel pannello del MINI.
- **MASTER KEYBOARD MAPPING** apre i 16 posti di controllo.
- **VOX** è diventata uno dei modelli di ALTRA.

**Se vieni da prima della 2.9.1:** i programmi del POLI hanno cambiato numero. Fai un **backup** prima di aggiornare e ricontrolla le associazioni della 49SL o dell'MPK Mini.

## 1. I quattro strumenti

In alto scegli lo strumento: **MINI**, **SAMP**, **POLI**, **BASS**, più la pagina **LIVE**. Ogni schermata ha la stessa testata: a sinistra il nome (VOLANTE-MINI, VOLANTE-SAMP…), poi il display, i pulsanti degli strumenti, il tasto **LIVE** con accanto quello dei post-it, REC, la presa degli effetti e il MASTER.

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

> **Se vieni dalla 2.8.** Fino alla 2.8 l'app si chiamava *Volante 3* e teneva i dati in un'altra cartella. Fai un **BACKUP** con la versione vecchia, installa la 2.9 e premi **IMPORTA** nella finestra BACKUP (§13).

## 3. La testata

- **Display**: mentre suoni mostra l'onda in uscita, a riposo il programma scelto. Un clic sul display apre l'elenco dei suoni (MINI: 5 banchi da 8 suoni; POLI e BASS: i loro programmi).
- **◀ ▶** accanto al display: suono precedente e successivo.
- **MINI · SAMP · POLI · BASS · LIVE**: cambiano schermata.
- **Post-it**: accanto a LIVE, mostra o nasconde i post-it del programma caricato (§10).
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
| **SUONA DA** | Quale tastiera suona lo strumento: TUTTE, 49SL, MPK, ALTRA. Il puntino verde indica le tastiere collegate |
| **?** | Mappa delle tastiere e TASTIERA 3 (§9) |
| **DASHBOARD LIVE** | Mostra o nasconde lo SHORTCUT LIVE (§10) |

Sul POLI a destra ci sono anche **OTT**, **HOLD**, **UNISONO** e **STOP**.

## 5. RESET MIDI

![RESET MIDI](img/12-reset-midi.png)

Il tasto **RESET MIDI** compare solo con il LEARN acceso. **RESET MIDI** chiede cosa azzerare:

- **SOLO MINI** (o lo strumento in cui sei): i collegamenti di questo strumento.
- **TUTTO**: tutti gli strumenti, la pagina LIVE, le manopole della MPK, PITCH e MOD.
- **ANNULLA** (o Esc): non cambia niente.

Il fader 8 della 49SL resta sempre il **master**. I suoni salvati non si toccano.

## 6. Banchi e programmi

Su MINI e POLI i **banchi** stanno sotto i pannelli. Qui scegli il programma, lo salvi (**SALVA**, **SALVA IN…**) e torni al suono originale con **FABBRICA**.

### Come sono fatti i banchi (POLI)

- **Banchi 1–5: i classici di fabbrica.** Sono 40 programmi (BRASS, LOW STRINGS, MUTED CLAV, FLUTES, SYNC I…). Non si modificano: se provi a salvarci sopra, Volante salva il suono nel primo posto libero dei tuoi banchi.
- **Banchi 6–16: i tuoi.** Puoi averne fino a 16 in tutto, cioè 11 tuoi, ognuno con 8 programmi. Quando i tuoi banchi sono pieni, **+ NUOVO BANCO** dalla gestione ne crea un altro, fino al limite.
- **FABBRICA** riporta il programma a come era di fabbrica (nel POLI: posto vuoto, parametri azzerati). Non tocca i banchi.

### Come sono fatti i banchi (MINI)

- **Banchi 1–5: quelli di fabbrica.** I loro suoni si cambiano e si salvano uno per uno, ma i banchi non si rinominano, non si spostano e non si cancellano.
- **Dal banco 6: i tuoi.** Come sul POLI, fino a 16 banchi in tutto, 8 suoni ciascuno. Li crei con **+ NUOVO BANCO** (o con ⧉, che duplica un banco) e li gestisci dalla stessa finestra. Un posto vuoto di un banco tuo suona il suono di partenza del MINI.

### Gestione banchi

Apri **TUTTI I PROGRAMMI** dal menu a tendina in alto, su POLI o su MINI. Si apre la finestra **GESTIONE BANCHI**, con un riquadro per ogni banco. Le stesse cose valgono per tutti e due gli strumenti:

- **Spostare un programma:** trascinalo su un altro posto per scambiarli.
- **Copiare un programma:** tieni premuto **Alt** (Opt sul Mac) mentre trascini.
- **Copiare un banco intero:** trascina il suo nome su un altro banco.
- **Riordinare i banchi:** trascina il banco con la maniglia **⋮⋮**. Cambia il numero del banco, quindi anche il numero di Program Change.
- **Rinominare:** doppio clic sul nome del banco (o **✎**).
- **Duplicare un banco:** **⧉** ne fa una copia tra i tuoi (anche di un banco di fabbrica).
- **Cancellare un banco:** clicca **?** e poi **✕** per confermare. Il banco sparisce e i suoi suoni vanno via con lui: esporta prima se ti servono.
- **Esportare un banco:** il tasto **⇩** del banco salva un file con quel banco.
- **+ NUOVO BANCO** aggiunge un banco vuoto tra i tuoi.
- **SALVA E CARICA…** apre la procedura guidata (sotto).

I banchi di fabbrica (1–5) non si spostano, non si rinominano e non si cancellano (🔒); con ⧉ ne fai una copia tua. Il tasto banco resta il modo più veloce per associarli alla 49SL: non serve passare dalla gestione.

### SALVA, SALVA IN… e i banchi

**SALVA** scrive il programma nel suo posto, ma solo se è uno dei tuoi. **SALVA IN…** ti fa scegliere il posto tra i tuoi banchi. Non si può salvare nei classici: Volante te lo dice e ti porta al primo posto libero.

### SALVA E CARICA (import ed export)

Dalla gestione banchi, su POLI o su MINI, **SALVA E CARICA…** apre la procedura guidata. Il primo passo chiede cosa vuoi fare: **IMPORTA** o **ESPORTA**.

**Importare**

1. **File:** scegli uno o più file `.json`, anche insieme. Vanno bene i banchi e i suoni salvati con **⇩** o con SALVA E CARICA (anche con banchi di POLI e MINI nello stesso file) e i **file di BACKUP**, di qualunque versione di Volante. Per ogni file vedi quanti banchi e suoni contiene. **aggiungi file** ne aggiunge altri, **ricomincia** svuota l'elenco.
   Da un backup arrivano solo **i tuoi suoni**: i suoni di fabbrica del MINI che non hai cambiato non vengono proposti, e un suono che c'è già in un altro file scelto compare una volta sola. I banchi del backup si chiamano come erano, oppure *BACKUP BANCO 6*, *BACKUP MINI 2*…
2. **Posti:** in alto i suoni dei file, raggruppati per banco; sotto i banchi di POLI e MINI. Volante ha già proposto un posto per ogni suono, e la proposta **non sostituisce mai un suono che hai**: uno o due suoni vanno nei primi posti liberi, un banco intero va in un banco vuoto o in un banco nuovo. Se non c'è più posto (16 banchi), il suono resta *non importato*.
   Per cambiare la proposta:
   - trascina un suono su un posto, oppure clicca il suono e poi il posto;
   - trascina **⠿ trascina tutto** per mettere un banco intero in un altro banco, con i suoni negli stessi posti;
   - trascina un suono o un banco su **＋ NUOVO BANCO** per crearne uno;
   - **✕** sul suono: quel suono non viene importato.

   Se lasci un suono su un posto già occupato, il suono che c'era viene **sostituito**. Il riepilogo in basso dice quanti suoni hanno un posto e quanti ne sostituiscono. Sul POLI i classici (banchi 1–5) sono bloccati. Premi **IMPORTA** per scrivere tutto.

**Esportare**

1. **Suoni:** clicca i suoni che vuoi, o il pallino di un banco per prenderlo tutto. Puoi mescolare suoni di POLI e di MINI.
2. **Conferma:** controlla il riepilogo e premi **ESPORTA**: Volante salva il file.

I file si chiamano per esempio `volante-poli8-<nome>.json` o `volante-mini-<nome>.json`. Sono quelli che puoi tenere come copia di sicurezza o portare su un altro computer.

I classici del POLI non modificati, presi da un banco CLASSICI, non vengono ricaricati: ci sono già.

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

Qui si configura la **TASTIERA 3**, una tastiera qualsiasi in più: nome, porta MIDI e modello (Arturia MiniLab 3, KeyLab Essential 49, Launchkey Mini/49 MK3, Oxygen Pro 49, Vox Continental, nanoKONTROL2, Nektar Impact LX25+ o generica). **MAPPA TUTTA** la impara in sequenza, **AZZERA** la cancella. In alto ci sono anche **BACKUP** e **IMPORTA**.

MPK Mini e 49SL si collegano con LEARN dalla schermata principale (§8, §10).

## 10. SHORTCUT LIVE, set live e post-it

### SHORTCUT LIVE

Sotto la barra MIDI di MINI e POLI c'è la fila delle manopole 1–8 e dei fader della tastiera.

- **La forma segue la tastiera** scelta in **SUONA DA**: con **49SL** ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader e i tasti ▲ ▼ ■ ▶ ● a destra; con **MPK** 8 manopole e 8 pad.
- **TOUCH** (con **49SL**, su MINI e POLI) è il quadratino che si illumina con l'aftertouch, cioè quando premi a fondo un tasto già suonato. Per collegarlo accendi **LEARN**, tocca TOUCH e poi il controllo da muovere. A LEARN spento un clic apre la **QUANTITÀ** (anche negativa) e **LIBERA**. Quando lasci, il suono torna com'era. Il collegamento è del singolo suono: premi **SALVA** per tenerlo. Si collegano solo i controlli che si sentono su una nota tenuta.
- **DASHBOARD LIVE** la mostra o la nasconde. La scelta viene ricordata.

**Collegare un posto della fila:**

1. Premi **MIDI** (LEARN).
2. Trascina un controllo del pannello su un posto della fila, poi gira la manopola (o premi il tasto) sulla tastiera. Oppure clicca il posto, muovi il controllo sulla tastiera e poi clicca il controllo sul pannello.
3. Per togliere un collegamento trascina il controllo dalla fila verso il pannello.
4. Se il controllo della tastiera comanda già qualcos'altro compare **ANNULLA / CONFERMA**: solo con CONFERMA il vecchio collegamento viene sostituito.

### La pagina LIVE: il set live

![La pagina LIVE](img/16-live.png)

Si apre con **LIVE** nella testata di qualunque strumento. È la scaletta del set: ogni riquadro è un pezzo, con numero, nome, programma e strumento. A sinistra ci sono i post-it, in alto le scalette. Per tornare a uno strumento premi **MINI**, **SAMP**, **POLI** o **BASS**.

### Creare un set live, passo per passo

1. **Salva i suoni.** Regola ogni suono sul suo strumento e salvalo (**SALVA** o **SALVA IN…**). Un pezzo richiama un programma salvato: le modifiche non salvate non ci sono.
2. **Scegli la scaletta.** Ce n'è già una pronta. Con **+** ne crei un'altra; con **RINOMINA** le dai il nome che vuoi.
3. **Aggiungi i pezzi.** Ci sono due strade:
   - premi **NUOVO PEZZO**, scrivi il nome, scegli lo strumento e il programma (c'è la ricerca: **Invio** prende il primo risultato), poi **SALVA**;
   - oppure, da uno strumento, **trascina un programma sul tasto LIVE**: diventa un pezzo dell'ultima scaletta non bloccata. Su MINI e POLI lo trascini dai tasti dei programmi, sul BASS dai preset; in tutti e quattro anche dal menu che si apre cliccando il display.
4. **Metti in ordine.** Trascina un pezzo sopra un altro per spostarlo. Trascinalo sul nome di un'altra scaletta per passarlo di là.
5. **Scrivi i post-it** (vedi sotto) e collegali ai pezzi.
6. **Blocca** la scaletta con **BLOCCA**.
7. **Fai un BACKUP**: comprende scalette e post-it (voce «LIVE»).

Se non scrivi un nome, il pezzo prende quello del programma. Con **✎** cambi nome, strumento, programma o scaletta, oppure **ELIMINA** il pezzo: chiede conferma.

### Usare il set live

- **Un clic sul pezzo** apre il suo strumento con il suo programma: suoni subito.
- **◀ ▶** passano al pezzo precedente o successivo: il nome compare in grande per 2 secondi, poi si apre lo strumento. Premendo ancora cambi pezzo senza aspettare, **Esc** annulla. In alternativa premi di nuovo **LIVE** e clicca il riquadro.
- **DASHBOARD LIVE** nella pagina LIVE mostra o nasconde i controlli dello strumento in uso.
- Per usare ◀, ▶ e DASHBOARD LIVE dal controller: premi **MIDI** (LEARN) nella pagina LIVE, clicca il comando, poi premi il tasto. Se quel tasto fa già altro, Volante chiede conferma.
- Sullo strumento compaiono i post-it di quel programma.
- Con la scaletta **bloccata** i pezzi si aprono e basta: non si spostano, non si modificano e non si eliminano. Sugli strumenti i post-it si possono solo spostare.
- Se sposti o rinomini un programma, il pezzo lo segue. Se non lo trova più scrive **Programma non trovato**: con la scaletta sbloccata un clic apre il pezzo per sceglierne un altro.

### I post-it

![Un post-it sullo strumento](img/17-post-it.png)

- **Scrivere:** nella colonna **POST-IT DELLA SCALETTA** premi **NUOVO POST-IT**, scrivi e scegli il colore con i pallini.
- **Collegare:** trascina il post-it su un pezzo. Può stare su più pezzi, anche di strumenti diversi. Sotto il testo vedi a quali pezzi è collegato: un clic sulla **✕** accanto al nome lo stacca.
- **Cambiare:** **✎** o doppio clic per riscriverlo, **✕** per eliminarlo (se c'è del testo chiede conferma).
- **Sui pezzi** compare un'icona: passandoci sopra con il mouse leggi il testo, fino a tre righe.
- **Sugli strumenti** il post-it compare quando è caricato il programma di un pezzo a cui è collegato. Trascinalo dove non ti copre i controlli, ridimensionalo dall'angolo: il posto resta memorizzato.
- Il tasto dei post-it, accanto a LIVE, mostra o nasconde quelli dello strumento. Nella pagina LIVE il tasto **POST-IT** in basso mostra o nasconde la colonna.

### MASTER KEYBOARD MAPPING: i 16 posti

![I 16 posti di controllo](img/18-mapping.png)

È una funzione a parte dalla scaletta, ancora in sviluppo. **MASTER KEYBOARD MAPPING** apre i controlli presi dai quattro strumenti, su 8, 12 o 16 posti; **← SCALETTA** torna indietro.

- **✎ COMPONI**: trascina i controlli sui posti, oppure toccali e poi tocca il posto. **✕** toglie un posto.
- **PANNELLO**: più pannelli; **+** ne crea uno.
- **MIDI** (LEARN): tocchi un posto e giri un controllo della tastiera. Resta collegato anche quando guardi un altro strumento.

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
- Suoni, banchi, effetti, scalette, post-it e collegamenti sono salvati nell'app (Mac: `~/Library/Application Support/Volante`, Windows: `%APPDATA%\Volante`) o nel browser.
- **BACKUP** (nella pagina LIVE e nel tasto `?`) → **ESPORTA** chiede cosa salvare: MINI, POLI, SAMP, BASS, Effetti, LIVE, MIDI, impostazioni, campioni audio. **IMPORTA** legge il file e chiede cosa ripristinare; poi l'app si ricarica. Fallo prima di cambiare computer, reinstallare o aggiornare.
- **⬇ ESPORTA BACKUP / ⬆ IMPORTA BACKUP** nel pannello RITMO del MINI fanno la stessa cosa.
- **Prendere solo dei suoni da un backup**, senza toccare il resto: usa **SALVA E CARICA › IMPORTA** dalla gestione banchi e scegli il file di backup (§6). I tuoi suoni vengono aggiunti nei posti liberi e l'app non si ricarica.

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

## 15. Come si costruisce un suono (MINI e POLI)

Questa sezione è per chi non ha mai programmato un synth. Un suono nasce da una catena semplice: un **oscillatore** fa il suono grezzo, un **filtro** lo rende più scuro o più chiaro, un **inviluppo** decide come cambia nel tempo, e un **LFO** lo muove. Il **mixer** dice quanto di ciascuna parte arriva all'uscita.

### Le parole chiave

- **Oscillatore (OSC)**: genera l'onda di base. Ogni forma d'onda ha un suono diverso: la **sinusoide** è pura e morbida, la **sawtooth** (dente di sega) è piena e ricca, la **quadra** e l'**impulso** sono più nasali e vuote.
- **Piedi**: l'altezza dell'oscillatore, in ottave. Su MINI va da 32′ (grave) a 2′ (acuto). L'8′ è l'altezza di partenza.
- **Filtro**: toglie frequenze. Il **taglio** (cutoff) decide da dove si comincia a togliere; l'**enfasi** (risonanza) accentua le frequenze vicine al taglio, e con valori alti il filtro «canta» da solo.
- **Inviluppo**: una curva che si attiva quando suoni una nota. **Attacco** è quanto ci mette a salire, **decadimento** a scendere al livello di **sostegno**, **rilascio** a spegnersi quando lasci il tasto.
- **LFO**: un'onda lenta che muove un parametro (intonazione, filtro, forma) su e giù in continuazione. Serve per vibrato, tremolo e movimento.
- **Mixer**: il livello di ogni oscillatore e del rumore, più il volume generale.

### MINI: i pannelli

![Il pannello MINI](img/02-mini.png)

- **CONTROLLI** (in basso a sinistra): **GLIDE** fa scivolare da una nota all'altra, **BEND** è la rotella di intonazione e decide di quanti semitoni si piega. Sotto, l'**LFO** con la sua velocità, la scelta del tipo d'onda, e le quantità verso intonazione (**→ PITCH**) e filtro (**→ FILTRO**).
- **OSCILLATORI**: tre righe, una per oscillatore. In ogni riga scegli la forma d'onda (sinusoide, triangolo, Sharktooth, sawtooth, quadra, impulso), i **piedi** e l'**intonazione** (fine, da −12 a +12).
- **MIXER**: tre fader per gli oscillatori (**OSC 1, 2, 3**) con il loro **livello**, il **RUMORE** e il **VOLUME**. I tasti OSC 1, 2 e 3 accendono e spengono ciascun oscillatore.
- **FILTRO 24 dB**: **TAGLIO**, **ENFASI**, **DRIVE** (spinge il segnale nel filtro, più sporco e caldo), **INVILUPPO** (quanto l'inviluppo del filtro lo muove), **TASTIERA** (quanto il filtro segue l'altezza della nota).
- **INVILUPPO FILTRO** e **INVILUPPO VOLUME**: ciascuno con **attacco, decadimento, sostegno, rilascio**. Il primo decide come si apre e si chiude il filtro, il secondo come cresce e cala il volume.
- **ECO**: **R-ECHO** e **TAMBURO** (vedi sezione 7).
- **CLOCK · ARP · SEQUENCER**: **TEMPO** in battiti al minuto, **SWING** che sposta una nota su due, **GATE** per quanto dura ogni nota, **DIVISIONE** (1/4, 1/8, 1/8 con terzine, …) e **PASSI**. Con **PATTERN CASUALE** e **PATTERN BASE** hai subito dei ritmi da cui partire.
- **Barra in basso**: **TASTI / ARP / SEQ** scegli se il synth suona le note che premi, un arpeggio o la sequenza dei passi.

### POLI: il pannello

![Il pannello POLI](img/05-poli.png)

Il POLI ha otto voci, cioè può suonare otto note insieme, e il suo pannello è pensato per i suoni più ricchi.

- **OSCILLATORE A** e **OSCILLATORE B**: il primo ha **FREQ** e **FINE** per l'altezza. Con **SAW**, **TRI**, **QUADRA** e **IMPULSO** scegli la forma. L'oscillatore A ha anche **SYNC** (si aggancia all'altro) e **PW**, la larghezza dell'impulso.
- **LFO · RUOTA MOD**: **VELOCITÀ**, **QUANTITÀ** e **RUMORE** del vibrato. I pulsanti sotto dicono dove va: **FREQ A**, **FREQ B**, **PW A**, **PW B**, **FILTRO**. La ruota di modulazione del controllore regola la quantità.
- **POLY-MOD**: fa muovere un oscillatore con l'altro. **OSC B** e **INV. FILTRO** sono le sorgenti da mandare a **FREQ A**, **PW A** o **FILTRO**.
- **FILTRO 24 dB**: come sul MINI, con **TAGLIO**, **RISONANZA**, **INVILUPPO**, **RUMORE**, e la **TASTIERA** che ha tre posizioni: OFF, ½ e 1.
- **AMPLIFICATORE**: l'inviluppo del volume, con **VOLUME** generale.
- **VOCE ED ESECUZIONE**: **GLIDE**, **DETUNE** (fa suonare le voci un po' scordate tra loro, per un suono più largo), **VELOCITY** (quanto conta la forza con cui premi), **BEND**, e le mandate agli echi.

### Ricetta per il primo suono

1. Parti da un programma vicino a quello che vuoi, o da **FABBRICA** per uno vuoto.
2. Suona una nota e alza il **TAGLIO** del filtro finché la voce diventa chiara.
3. Aggiungi **ENFASI** per dare carattere, poi **INVILUPPO FILTRO** per farlo aprire quando suoni.
4. Regola l'**INVILUPPO VOLUME**: un **attacco** corto per un suono pizzicato, lungo per un pad.
5. Muovi un **LFO** verso il filtro o l'intonazione per dare vita.
6. Quando ti piace, dai un **nome** e premi **SALVA**. Per tenerlo in un posto preciso usa **SALVA IN…**.

Ogni controllo ha un nome che puoi collegare a un controllore con **LEARN** (sezione 8): così lo muovi dal vivo con una manopola della tastiera.
