# Novità di Volante

## V2.11.2 — 26/12/2026
I bottoni della fila ora cambiano con lo strumento, come manopole e fader.

- **Bottoni per strumento:** lo stesso tasto può premere un interruttore sul MINI e un altro sul POLI. I collegamenti già salvati vanno allo strumento del loro interruttore.
- **Se torni a una versione precedente**, dopo aver cambiato i bottoni, quella non legge i nuovi collegamenti: fai un **BACKUP** prima di aggiornare.

## V2.11.1 — 26/12/2026
Corretto un click del MINI.

- **MINI in MONO:** una nota suonata mentre la precedente sta ancora sfumando non fa più «clic»: volume e filtro ripartono dal livello in cui si trovano.

## V2.11.0 — 26/12/2026
Arriva TOUCH, l'aftertouch su MINI e POLI; nella pagina LIVE si passa al pezzo precedente o successivo.

- **◀ ▶ nella scaletta.** Passano al pezzo precedente o successivo: il nome compare in grande per 2 secondi (anche sul display della SL 49), poi si apre lo strumento con quel suono. **Esc** annulla.
- **DASHBOARD LIVE** anche nella pagina LIVE, con i controlli dello strumento in uso.
- **LEARN** per ◀, ▶ e DASHBOARD LIVE: se il tasto fa già altro, chiede conferma.
- **Eliminare un pezzo** ora chiede conferma.
- **TOUCH: aftertouch su MINI e POLI.** Il quadratino a destra in SHORTCUT LIVE si illumina quando premi i tasti a fondo. Con il LEARN lo colleghi a un controllo (per esempio il taglio del filtro); a LEARN spento un clic apre quantità e LIBERA. Ogni suono ha il suo collegamento: premi SALVA per tenerlo.
- **Registro MIDI:** mostra anche l'aftertouch.
- **Importazione:** i classici del Poli 8 non modificati non diventano più banchi doppi.
- **SL 49:** i nomi sul display seguono i nuovi collegamenti, e anche SHORTCUT LIVE si aggiorna.
- Corretto un difetto interno dei post-it, che restavano in ascolto anche dopo essere stati tolti.
- Nella mappatura libera non c'è più la scheda LIVE 1–16; i collegamenti già salvati restano.
- I messaggi del LEARN non parlano più di «tastiera».
- **Doppio clic sul display** di MINI, POLI e BASS apre la finestra ONDA.
- **RESET MIDI** compare solo con il LEARN acceso.
- I messaggi a schermo compaiono **in basso** e si possono chiudere con la **✕**.
- **Per chi ci lavora:** tag e release partono quando una versione nuova arriva su `main`.

## V2.10.0 — 14/12/2026
La pagina LIVE diventa la scaletta per il set live, con i post-it sugli strumenti.

**Prima di aggiornare fai un BACKUP.** Il tasto BACKUP non è più nelle testate: sta nella pagina LIVE, nella pagina `?` e nel pannello del MINI.

- **Scalette.** La pagina LIVE mostra i pezzi del set, ognuno con nome, strumento e programma: un clic apre lo strumento con quel suono. Si possono avere più scalette, riordinare i pezzi trascinandoli, spostarli da una scaletta all'altra e **bloccare** la scaletta per non modificarla per sbaglio. Il pezzo segue il suo programma se lo sposti o lo rinomini. Un programma trascinato sul tasto LIVE diventa un pezzo.
- **Post-it.** Si scrivono nella pagina LIVE e si trascinano sui pezzi (anche su più di uno). Compaiono sullo strumento quando è caricato quel programma: si spostano, si ridimensionano e si riscrivono lì. Sui pezzi un'icona li mostra al passaggio del mouse. Con la scaletta bloccata sugli strumenti si possono solo spostare.
- **BACKUP** comprende le scalette e i post-it (voce «LIVE»).
- **I 16 posti della vecchia pagina LIVE** non si perdono: si aprono con **MASTER KEYBOARD MAPPING**. Il tasto «MAPPA LA MPK SU 1–8» non c'è più; i posti si collegano con LEARN.
- **VOX** non è più un tasto di «SUONA DA»: la Vox Continental è uno dei modelli di **ALTRA**.
- Corretti: la finestra di conferma in inglese aveva un tasto in italiano.
- **Codice** (per chi ci lavora): la pagina LIVE è divisa in più moduli in `live/`, la finestra di conferma sta in `ui/confirm.js`, i post-it seguono gli strumenti con agganci.

## V2.9.1 — 10/12/2026
Banchi del Poli 8 riordinati, banchi propri anche sul MINI, gestione banchi e SALVA E CARICA per importare (anche dai backup) ed esportare.

**Prima di aggiornare fai un BACKUP.** Il Poli 8 cambia l'ordine dei suoi banchi: i classici (suoni di fabbrica) sono ora nei banchi 1–5, i tuoi suoni dal 6 in poi. Al primo avvio i tuoi suoni che stavano sopra i vecchi posti vengono spostati nei posti liberi dal banco 6, nello stesso ordine: il programma che avevi caricato segue il suo suono. **Dopo l'aggiornamento i numeri di program change dei classici e dei tuoi suoni sono cambiati**: se li richiami dalla 49SL o dalla MPK con un numero preciso, va rifatto il collegamento.

- **GESTIONE BANCHI.** Dal menu dei programmi, con **TUTTI I PROGRAMMI ›**, si apre la finestra con tutti i banchi del Poli 8 e del MINI, otto suoni per riga. Si trascina un suono su un altro posto per scambiarlo (con **Alt** si copia). Nei banchi tuoi si riordinano i banchi (⋮⋮), si rinominano (doppio clic sul nome), si duplicano (⧉), si salvano in un file (⇩) e si eliminano (✕, con conferma). **+ NUOVO BANCO** ne aggiunge uno; al massimo ce ne sono 16.
- **I classici sono protetti.** Non si modificano: **SALVA** su un classico mette il suono nel primo posto libero dei tuoi banchi, e **SALVA IN…** chiede un posto tuo. Trascinando un suono tuo su un classico, il suono non va; trascinando un classico su un tuo posto, si copia.
- **SALVA E CARICA.** Un percorso guidato, dal tasto **SALVA E CARICA…** nella gestione banchi (sia sulla scheda POLI 8 sia sul MINI): scegli se **IMPORTARE** o **ESPORTARE**.
  - **Importare.** Scegli uno o più file `.json` insieme (con **aggiungi file** ne aggiungi altri, **ricomincia** svuota l'elenco): banchi o suoni salvati con ⇩ o con SALVA E CARICA, anche con banchi di tutti e due gli strumenti, e anche **i file di BACKUP** di qualunque versione. Da un backup arrivano solo i tuoi suoni: i suoni di fabbrica del MINI non modificati e i suoni già presenti in un altro file scelto vengono lasciati fuori.
  - **Mettere i suoni al loro posto.** In alto i suoni dei file, sotto i tuoi banchi. Volante propone già un posto per ogni suono e **non sostituisce mai un suono che hai**: uno o due suoni vanno nei primi posti liberi, un banco intero va in un banco vuoto o in un banco nuovo. Puoi cambiare la proposta: trascina un suono su un posto (o clicca il suono e poi il posto), trascina **⠿ trascina tutto** per spostare un banco intero, trascina su **＋ NUOVO BANCO** per crearne uno, e con **✕** un suono non viene importato. Se lo lasci su un posto occupato, il suono che c'era viene sostituito: il riepilogo in fondo dice quanti suoni hanno un posto e quanti ne sostituiscono. Sul POLI 8 i classici (banchi 1–5) sono bloccati.
  - **Esportare.** Scegli i banchi (clic sul pallino) o i singoli suoni, anche di tutti e due gli strumenti, controlla e salva un file.
- **Il MINI ha TUTTI I PROGRAMMI** come il Poli 8, con la stessa gestione banchi, e ora **ha anche i suoi banchi**: dopo i 5 di fabbrica puoi aggiungerne fino a 16 in tutto, rinominarli, duplicarli, spostarli ed eliminarli come sul Poli 8. I 5 banchi di fabbrica del MINI si cambiano suono per suono, ma non si rinominano né si eliminano.
- **STILE 800: BANCO ◀ ▶** scorre tutti i banchi, non solo i primi cinque.
- **Codice** (per chi ci lavora): i banchi del Poli 8 stanno in `poly8/layout.js` (conversione pura dei dati vecchi) e `poly8/bank-ops.js` (operazioni pure); la finestra in `ui/bank-manager.js`, il percorso guidato in `ui/transfer-wizard.js`, i posti proposti all'importazione in `storage/placement.js` (puro), i file e i backup in `storage/bank-files.js`; i banchi del MINI in `synth/bank-ops.js` (operazioni pure). I file con più banchi usano il formato 2; un banco solo si scrive ancora nel formato 1, che le versioni precedenti leggono. I testi sono in `src/i18n/`. Test automatici per banchi, file, backup e percorso guidato in `tests/mpk.py`, dentro `npm test` e `npm run test:min`.

## V2.9.0 — 09/12/2026
Effetti, nuovi nomi, l'inglese e i pannelli che si staccano.

**Prima di aggiornare fai un BACKUP.** L'app ora si chiama **Volante** e tiene i dati in una cartella nuova (`~/Library/Application Support/Volante` sul Mac, `%APPDATA%\Volante` su Windows): suoni, banchi e collegamenti della 2.8 non passano da soli. Dopo l'aggiornamento premi **IMPORTA** nella schermata iniziale e scegli il file del backup.

- **Si chiama Volante, gli strumenti si chiamano MINI, SAMP, POLI e BASS** (prima Synth, Pad, Poli 8 e Basso). Ogni schermata ha la stessa testata, VOLANTE-MINI, VOLANTE-SAMP…, e i pulsanti degli strumenti sono larghi uguali.
- **Effetti nuovi: R-ECHO, TAMBURO ed ENSEMBLE.** Tra REC e MASTER, in ogni schermata, c'è una presa (jack) con un menu: **BASE** accende o spegne gli effetti dello strumento, **R-ECHO** e **TAMBURO** aprono i loro cruscotti, l'ingranaggio accanto a BASE apre la scheda dello strumento.
  - **Scheda dello strumento** (MINI, POLI o BASS): **ECO 1** manda allo R-ECHO, **ECO 2** al TAMBURO, più l'**ENSEMBLE** (modi I, II, I+II, profondità, velocità, ampiezza, tono, livello, fruscio). Si salvano nel programma: un programma che non li ha parte con le mandate a zero e l'ensemble spento.
  - **R-ECHO**: eco a nastro a tre testine con molla, 12 modi, velocità, ripetizioni, eco, riverbero, ingresso, uscita, distanze 1·2·3 o d'epoca, BYPASS, TAP e il suono del nastro (drive, saturazione, wow e flutter, ampiezza, EQ, usura, fruscio).
  - **TAMBURO**: eco a tamburo magnetico a quattro testine, velocità, ripetizioni, SWELL, livello, drive, tono, motore, ampiezza, TAP.
  - R-ECHO e TAMBURO sono condivisi da tutti gli strumenti: le loro impostazioni si salvano da sole e sono nel BACKUP (voce «Effetti»). Tutti i controlli si collegano con LEARN.
  - Le manopole **Eco** del MINI e del POLI ora regolano le mandate ECO 1 ed ECO 2. Il vecchio eco a nastro interno non c'è più: i programmi di fabbrica che lo usavano vanno ritoccati con le mandate.
  - Il SAMP tiene i suoi effetti (filtro, drive, eco, riverbero) nella sua schermata.
- **Pannelli che si staccano.** Registro MIDI, ONDA ed EFFETTI hanno in alto a destra l'icona per staccarli in una finestra propria, che puoi spostare e ridimensionare (anche su un altro schermo); la ✕ li chiude. La posizione delle finestre viene ricordata.
- **RESET MIDI a due livelli.** Chiede se azzerare **SOLO** lo strumento in cui sei o **TUTTO** (tutti gli strumenti, la pagina LIVE, le manopole della MPK, PITCH e MOD). Il fader 8 della 49SL resta sempre il master.
- **MINI: ◀ ▶ e menu dei suoni** come sul POLI: i tasti ◀ ▶ nella testata cambiano suono, un clic sul display apre l'elenco dei 5 banchi da 8 suoni.
- **Inglese.** Sotto **ACCENDI** scegli **IT** o **EN**: la pagina si ricarica nella lingua scelta. I collegamenti MIDI restano validi in tutte e due le lingue.
- **MPK Mini.** Collegando con LEARN più manopole una dopo l'altra, quelle già collegate continuano a funzionare. Una manopola non collegata non muove più parametri nascosti. Se cambi programma sulla MPK, la fila impara i numeri nuovi.
- **Pitch bend**: zona morta al centro e fondo corsa pieno, la nota non resta più leggermente stonata a ruota ferma.
- **Guida nuova** in `docs/v2.9/`, con le schermate e il PDF.
- **Codice** (per chi ci lavora): fase 2 del refactor conclusa (issue #18). Tutto il codice è in moduli JavaScript in `src/modules/`, gli effetti (compressore e limiter compresi) in `src/modules/effects/`, i testi passano da `t("chiave")` (`src/i18n/`). Test automatici per effetti, finestre staccate, testate e lingue dentro `npm test`.

## V2.8.1 — 06/12/2026
Correzioni per la SL MkIII e la MPK Mini, BACKUP sempre a portata di mano, codice riordinato.
- **SL MkIII: display aggiornati al cambio di programma.** In InControl, cambiando programma sul Poli 8 o sul Basso i display mostrano subito i valori dei controlli del programma nuovo.
- **SL MkIII: il quinto display (schermo centrale) è usato.** A sinistra lo strumento e il banco (POLI 8 / BANCO 2-3, DRUMPAD / PROG 4, BASSO / PRESET 07), a destra il nome del programma su due righe.
- **BACKUP in ogni schermata.** Accanto a SYNTH · PAD · POLI 8 · BASSO c'è il pulsante **BACKUP**: apre ESPORTA / IMPORTA con la scelta di cosa salvare, come nella schermata d'avvio. Anche ⬇ ESPORTA e ⬆ IMPORTA BACKUP nel pannello Ritmo del Synth usano la stessa scelta.
- **Pagina ? semplificata.** Il mapping si fa con LEARN dalla schermata principale: tolto MAPPA TUTTA LA MPK e nascosti i disegni di MPK e SL 49. Resta la scheda TASTIERA 3. La pagina sarà rivista più avanti (manuale e guida).
- **MPK Mini: le manopole 7 e 8 funzionano.** Sulla MPK Mini 3 mandano CC 76 e 77, che sulla 49SL sono i tasti di cambio strumento: girarle faceva saltare l'app sul Synth o sul Pad e il LEARN le rifiutava («I pulsanti SYNTH / PAD / POLY sono fissi»). Ora sulla MPK sono manopole normali e si collegano come le altre; sulla 49SL quei tasti cambiano strumento come prima, anche se lo stesso numero è collegato sulla MPK.
- **MPK Mini: niente parametri nascosti sulla fila.** Con la fila a forma di MPK (Synth e Poli 8) una manopola con il posto «libera» muoveva comunque il parametro di fabbrica della fila della 49SL (Taglio, Enfasi, Inviluppo…). Ora un posto libero non muove niente finché non lo colleghi con LEARN.
- Test automatico delle associazioni della MPK (`tests/mpk.py`, dentro `npm test`).
- **Display della SL MkIII automatico.** Il pulsante **DISPLAY SL** non c'è più: se una SL MkIII è collegata, il display si accende da solo dopo **ACCENDI** (anche se la colleghi dopo). Basta premere **InControl** sulla tastiera; Volante riscrive i display ogni pochi secondi, così compaiono poco dopo aver premuto InControl.
- **Tolto il supporto alla SL MkII** (display Automap, encoder e pad della MkII): Volante supporta la SL MkIII. Il codice della SL è ora in un solo file.
- Test automatico del display della SL MkIII (`tests/sl.py`, dentro `npm test`).
- **Codice riordinato** (per chi ci lavora): sorgenti divisi in `src/` e `app/index.html` generato con `npm run build` (`npm run build:min` per le app); testi dell'interfaccia in `src/i18n/` (`it.js`, `en.js`), un file per lingua con le stesse chiavi; effetti nuovi (R-ECHO, eco a tamburo, Ensemble) già pronti in `src/modules/effects/` ma non ancora collegati; build per Windows (`npm run dist:win`). Test automatici con tastiere simulate: `npm test`.

## V2.8.0 — 04/12/2026
SHORTCUT LIVE come la Novation SL 49 MkIII, mappatura di tutti i bottoni e backup scegliendo cosa.
- **Spostare e copiare programmi trascinando** (Synth e Poli 8): trascina un programma su un altro per scambiarli, con Alt (Opt sul Mac) premuto per copiarlo; passando un attimo su un tasto banco durante il trascinamento si cambia banco, così lo puoi lasciare in un altro banco. Trascina un tasto banco su un altro per copiare tutto il banco (con conferma). Vale con il mouse.
- **MPK Mini: LEARN diretto sulla fila live**: non serve più il giro guidato «MAPPA TUTTA LA MPK». Con LEARN tocca un controllo del pannello e muovi una manopola della MPK: si assegna al primo posto libero della fila (oppure clicca prima il posto libero che vuoi e muovi la manopola).
- **MPK Mini: i pad come pulsanti dei synth**: nella fila live della MPK gli 8 pad sono posti collegabili come i tasti della SL. In LEARN clicca un PAD, battilo sulla MPK e clicca l’interruttore del pannello (oppure trascina l’interruttore sul PAD). Un pad collegato non suona più il drumpad; i pad non collegati funzionano come prima.
- **Fila live a forma di tastiera**: segue la tastiera scelta in **SUONA DA** (**49SL**, MPK, VOX, ALTRA); le schede MPK / SL49 / TAST2 e l'etichetta TEMPLATE non servono più. La SL si chiama ora **49SL**.
- **Layout della 49SL**: ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader verticali (a destra), e i cinque tasti ▲ ▼ ■ ▶ ● a destra. Tolti i 16 pad.
- **Tutto è mappabile**: PITCH, MOD, i 16 tasti e i tasti a destra (per esempio ▶ come play del sequencer). Anche tutti i bottoni di Synth, Poli 8 e Pad: forme d'onda degli oscillatori e dell'LFO, step 1–8 e play del sequencer, HOLD, MONO, UNISONO, effetti, banchi e programmi (anche PROG ◀ ▶ del Poli 8), pad e scene. Le ruote pitch e filtro a schermo si possono usare come bersaglio.
- **LEARN dalla fila**: clicchi un posto sulla fila, premi o muovi il controllo sulla tastiera, poi scegli il bersaglio sul pannello. Oppure trascini un controllo del pannello su un posto e poi muovi la manopola o premi il tasto. In LEARN i controlli mappabili sono tratteggiati.
- **Togliere un collegamento**: trascina il controllo dalla fila verso il pannello.
- **Manopola 8**: non muove più il master (c'è già il fader 8); i vecchi collegamenti vengono ripuliti.
- **Conferma prima di sostituire**: se un tasto, una ruota o una manopola della tastiera comanda già qualcos'altro, compare una finestra ANNULLA / CONFERMA; solo con CONFERMA il vecchio collegamento viene sostituito. Vale per i tasti, i posti della fila, le ruote PITCH/MOD e le manopole collegate ai posti LIVE.
- **Luce sulla SL**: con DISPLAY SL acceso (modo InControl) i tasti collegati a un interruttore si accendono quando l'interruttore è acceso sul pannello e si spengono quando lo spegni o togli il collegamento.
- **Uscita più alta**: guadagno fisso di circa +5 dB dopo il compressore e limitatore finale che impedisce di saturare l'impianto. Il MASTER si usa come prima (100% = pieno); anche REC registra dopo il limitatore.
- **BACKUP e IMPORTA** (schermata iniziale e tasto `?`): scegli cosa salvare o ripristinare — Synth, Poli 8, Drumpad, Basso, LIVE, MIDI, impostazioni e campioni audio. L'importazione legge anche i file del vecchio ⬇ ESPORTA BACKUP.

## V2.7.2 — 03/12/2026
Riordino dell'interfaccia di Synth e Poli 8.
- Barra MIDI uguale su Synth e Poli 8, sopra la fila live: MIDI, DISPLAY SL, RESET MIDI, SUONA DA e `?`. Sul Poli 8 a destra restano OTT, HOLD, UNISONO e STOP.
- Banchi e programmi del Synth sotto le sezioni, come sul Poli 8, così i controlli MIDI stanno sempre in alto.
- Display in alto: da fermo mostra il nome del programma, quando suoni mostra l'onda reale (verde sul Synth, ambra sul Poli 8).
- Nuovo tasto DASHBOARD LIVE all'estrema destra della barra: mostra o nasconde la fila live con una piccola animazione. La scelta viene ricordata.
- La fila live si chiama ora SHORTCUT LIVE.
- Le finestre del registro MIDI e dell'onda in uscita si trascinano dall'intestazione, la posizione viene ricordata e un doppio clic sull'intestazione la rimette al suo posto. Quella che tocchi passa davanti all'altra.

## V2.7.1 — 03/12/2026
Correzioni.
- Le manopole della MPK Mini sulla fila live non rispondevano con il nome di porta «MK Mini MK2»: ora la tastiera viene riconosciuta.
- Sulla schermata PAD i tasti C3–G3 non suonano più i pad fissi: suonano solo i pad che hai collegato.
- Scheda del pad: nuovo pulsante SCOLLEGA, toglie solo il collegamento MIDI di quel pad.
- La tastiera scelta (SL, MPK, …) vale per tutte le schermate e suona lo strumento che guardi; le altre porte vengono escluse sempre, anche se la scelta non è collegata (i note-off passano, così non restano note appese). Il registro scrive «IGNORATO» per i messaggi esclusi.
- Cambiando schermata, le note tenute e l'HOLD dello strumento che lasci vengono rilasciate: il Poli 8 non resta attivo sul Synth, sul Pad o sul Basso.
- Sulla fila live la scritta FORMA diventa TEMPLATE.
- Menu dei programmi anche sul display del Basso.
- Il nome di un nuovo concerto non si ripete più dopo aver cancellato un pannello.
- La pagina LIVE avvisa se la MPK non è ancora mappata; il messaggio «MIDI collegato» compare sopra la pagina LIVE.
- Registro MIDI (clic sulla scritta della versione): messaggi in arrivo con porta e destinazione, collegamenti e pad creati o tolti, porte collegate e scollegate, messaggi inviati ai display della SL con eventuale errore. Pulsanti COPIA e ONDA (forma d'onda reale in uscita).

## V2.7.0 — 02/12/2026
- Barra in alto di colore diverso per strumento: Synth mono grigio scuro quasi nero, Pad rosso, Poli 8 color legno, Basso com'era.
- Clic sul display del Poli 8 o del Pad: menu dei programmi per sceglierli subito (sul Poli 8 con i 5 banchi). TUTTI I PROGRAMMI › apre la vista di prima.
- Fila live a forma di tastiera su Synth e Poli 8: FORMA MPK MINI (joystick, 8 pad, 8 manopole come sulla MPK), SL 49 (8 manopole e 8 fader, F8 resta il master) o TASTIERA 3 (i suoi controlli già conosciuti).
- ✎ COMPONI sulla fila live: trascini una manopola dal pannello sopra un posto (oppure la tocchi e poi tocchi il posto); doppio clic su un posto lo libera. Le manopole e i fader della tastiera muovono quello che hai messo lì; il learn su un posto collega direttamente il parametro.

## V2.6.0 — 02/12/2026
- **Pagina LIVE**: tasto LIVE accanto a SYNTH · PAD · POLI 8 · BASSO. Parte vuota; con ✎ COMPONI trascini (o tocchi e posizioni) i controlli dei quattro strumenti su 8, 12 o 16 posti. Ogni posto può essere manopola o slider, ha il colore dello strumento da cui viene e si toglie con ✕. Più pannelli salvati (CONCERTO 1, 2, …): in ✎ COMPONI si rinominano (anche con doppio clic sul nome) e si eliminano (ELIMINA, poi conferma). REC e MASTER ci sono anche sulla pagina LIVE.
- I posti LIVE si collegano col MIDI LEARN e funzionano da qualunque schermata. MAPPA LA MPK SU 1–8 collega in un colpo le manopole della MPK ai posti 1–8. RESET MIDI sulla pagina LIVE azzera solo i suoi collegamenti.
- Mentre sei sulla pagina LIVE la tastiera continua a suonare l'ultimo strumento aperto (lo vedi nel display: TASTI → …).
- **Mappatura libera** nella schermata ?: clic su una manopola della MPK o della SL → scegli qualsiasi comando di Volante (strumento per strumento, posti LIVE, master, programma ◀ ▶) → resta collegato. FILA LIVE (NORMALE) la riporta com'era. Clic su un pad della MPK → scegli quale pad del drumpad suona.
- **Tastiera 3**: nuova scheda nella schermata ? per una tastiera qualsiasi. Nome, porta MIDI, modello; clic su una manopola, un fader o un pad del disegno, scegli il comando e muovi il controllo. MAPPA TUTTA li chiede uno dopo l'altro. Compare in SUONA DA col suo nome.
- **Menu delle tastiere comuni** (MiniLab 3, KeyLab Essential 49, Launchkey Mini MK3 e 49 MK3, Oxygen Pro 49, Keystation 49 MK3, microKEY Air 37, nanoKONTROL2, Impact LX25+): prepara il disegno con tasti, manopole, fader e pad giusti e viene riconosciuto dal nome della porta USB. I numeri dei controlli si prendono col learn.
- I collegamenti della mappatura libera valgono per quella tastiera soltanto: lo stesso CC su due tastiere diverse non si scontra.

## V2.5.0 — 02/12/2026
- MIDI Learn su tutti e quattro gli strumenti (Synth, Pad, Poli 8, Basso), separato per strumento: tocca MIDI per entrare in LEARN, tocca una manopola, muovi un controllo della tastiera. Il messaggio dice in quale strumento stai collegando.
- In LEARN la MPK Mini non viene più dirottata sulla fila live: qualsiasi sua manopola si collega a qualsiasi parametro. Anche i pad della MPK si collegano ai pad del drumpad.
- Un collegamento imparato vince sempre sulla mappa di partenza e funziona anche se lo strumento non è visibile: prima lo strumento suonato da quella tastiera (SUONA DA), poi quello sullo schermo, poi gli altri.
- RESET MIDI azzera solo lo strumento in cui sei. Su Pad e Basso compare accanto a LEARN mentre il LEARN è acceso.

## V2.4.0 — 26/11/2026
- Più tastiere insieme: Volante riconosce SL, MPK e Vox dal nome della porta USB.
- Fila SUONA DA su synth mono, Poli 8 e basso (TUTTE · SL · MPK · VOX): la tastiera scelta suona sempre quello strumento, anche se sullo schermo ne vedi un altro. Ogni tastiera può essere assegnata a un solo strumento; TUTTE = segue lo strumento visibile. Un pallino verde indica le tastiere collegate.
- Tasto ? accanto a SUONA DA: schermata con MPK Mini e SL viste dall'alto. Su ogni manopola, pad e tasto c'è scritto cosa controlla adesso e a quale strumento suona la tastiera.
- Mappatura della MPK dalla stessa schermata: MAPPA TUTTA LA MPK illumina una alla volta le manopole 1–8 e i pad 1–8 da toccare; cliccando una singola manopola o un pad lo rimappi da solo. Le manopole muovono la fila live dello strumento assegnato, i pad suonano gli 8 pad del drumpad da qualunque schermata. La mappa resta salvata ed entra nel backup.
- I pulsanti per cambiare strumento (CC 76–79), il master (CC 48) e i pad CC 51–58 funzionano come prima, da qualunque tastiera.

## V2.3.6 — 26/11/2026
- Poli 8 STILE 800: Voce in colonna sul lato destro, Volume fuori dai riquadri in basso a destra (come sul Pro-800), Amplificatore con solo Attacco, Decad., Sostegno, Rilascio.
- Le due righe del Filtro sono allineate con Oscillatore B e Poly-Mod.

## V2.3.5 — 26/11/2026
- Poli 8: accordatura fine (Fine) anche sull'oscillatore A.
- Oscillatori A e B con lo stesso ordine: Freq e Fine a sinistra, levette al centro, PW e Livello a destra (STILE 800), così Freq e Fine stanno nella stessa colonna.

## V2.3.4 — 26/11/2026
- Poli 8 STILE 800: blocchi disposti come deciso sulla tela. Colonna sinistra Osc A, Osc B, Poly-Mod, LFO-Mod; Rumore e Glide accanto a Poly-Mod e LFO-Mod; Filtro (con ADSR) e Voce affiancati sulle righe centrali; Amplificatore in basso a destra. In alto a destra resta uno spazio libero per l'arpeggiatore.
- Tastierino dei programmi su 3 colonne, tasti più grandi.

## V2.3.3 — 26/11/2026
- Poli 8 STILE 800: disposizione come sul Pro-800. In alto Oscillatore A e B; sotto Poly-Mod, Rumore e Filtro (con il suo inviluppo dentro lo stesso riquadro); in fondo LFO-Mod, Glide e Amplificatore.
- Glide in un riquadro suo sotto il Rumore; Voce (Detune, Velocity, Bend, Eco) nello spazio in alto a destra invece che su tutta la larghezza.
- Pulsanti di Poly-Mod e LFO-Mod allineati in colonne anche in STILE 800.

## V2.3.2 — 26/11/2026
- Poli 8 STILE V: Filtro (Taglio, Risonanza, Inviluppo, Tastiera, Rumore) e Amplificatore (Attacco, Decad., Sostegno, Rilascio, Volume) su una riga ciascuno; LFO più stretto.
- Pulsanti di Poly-Mod e LFO allineati in colonne: forme d'onda sopra, destinazioni sotto, scritte centrate senza la freccia.

## V2.3.1 — 26/11/2026
- Poli 8: la vista "STILE 5" si chiama ora STILE V.
- STILE V senza la sezione Mixer: i livelli Osc A e Osc B sono dentro i loro oscillatori, il Rumore è nel Filtro (entra prima del filtro, come sul Prophet).
- Il volume del Poli 8 è passato da Voce all'Amplificatore (anche in STILE 800); la fascia Voce sta su una riga. Il fader MASTER in alto resta il volume di tutti gli strumenti.

## V2.3.0 — 26/11/2026
- Poli 8, vista Mac: due stili di pannello, con il tasto STILE 5 / STILE 800 in alto (la scelta resta salvata).
- STILE 5 (ispirato al Prophet-5): sezioni in fila (Poly-Mod, LFO, Oscillatori, Mixer, Filtro, Amplificatore), pulsanti crema con LED rosso, fila dei programmi con 5 banchi e 8 tasti grandi, SALVA, SALVA IN… e FABBRICA sempre a vista.
- STILE 800 (ispirato al Pro-800): blocco programmi con display rosso (A-3 = banco A, programma 3) e tastierino 1–8, riquadri arrotondati con il titolo sul bordo, levette, livelli degli oscillatori nei loro riquadri, fascia VOCE per i comandi in più.
- Motore: triangolo anche sull'oscillatore A; inviluppo del filtro bipolare (sotto lo zero chiude il filtro).
- Corretto: con SALVA IN… il nome scritto non veniva più cancellato prima di salvare.

## V2.2.0 — 26/11/2026
- Volante-3 mono, vista Mac: pannello nero in stile synth anni '70, con le sezioni da sinistra a destra e il nome sotto (Controlli, Oscillatori, Mixer, Modificatori, Uscita, Ritmo), pannello leggermente inclinato.
- Mixer come sugli strumenti originali: interruttori colorati e livelli dei tre oscillatori spostati nel mixer (solo vista Mac).
- Fila dei passi del sequencer sempre visibile sopra la tastiera: tocca un passo per accenderlo o spegnerlo, il LED segue il passo che suona, ▶ SEQ avvia il sequencer.
- Banchi del mono: 5 banchi da 8 suoni (Sirene e allarmi, Inseguimenti, Solisti, Bassi, Rumori e FX) con SALVA, SALVA IN… e FABBRICA. Gli 8 suoni di prima sono nei banchi, più 32 suoni nuovi.
- Nuovo suono "Corsa nel tunnel" (banco Inseguimenti): sequenza originale a 8 passi a 165 BPM, filtro risonante che si apre e si chiude, eco.
- I tasti ◀ ▶ del programma sulla tastiera MIDI scorrono anche i suoni del mono.

## V2.1.0 — 26/11/2026
- Scelta della lingua sotto ACCENDI: italiano (predefinito) o inglese. Volante ricorda la scelta.
- In inglese si traducono tasti, manopole, sezioni e messaggi; i nomi dei suoni, dei banchi e dei giri restano in italiano.
- Tolto `app/poly-worklet.js`: il motore del Poli 8 è già dentro `index.html`.

## V2.0.0 — 26/11/2026
- Volante diventa un'app per Mac (Electron): finestra propria, icona nel Dock.
- MIDI e SysEx sempre permessi, senza avvisi del browser.
- Schermo sempre acceso mentre Volante è aperto.
- REC e backup propongono di salvare in Musica/Volante; menu "Apri cartella registrazioni".
- Audio e clock non rallentano quando la finestra è in secondo piano.

## V1.9.0 — 26/11/2026 (ultima versione per browser)
- Vista Mac: pannello completo senza schede e senza scorrere, che si adatta alla finestra.
- Fila live: 8 manopole grandi uguali alle manopole 1–8 della tastiera, su mono e Poli 8; girano da sole quando cambi suono.
- Poli 8: nuovo nome del polifonico, tasto BANCHI.
- Basso: corde disegnate con la nota suonata, manopole numerate, menu GIRO con 30 giri e tasto PLAY.
- Tastiera a 4 ottave sul computer (3 con finestra stretta).
- Z/X cambiano l'ottava della tastiera del computer su tutti gli strumenti.
- Sul telefono resta la vista a schede.

## Prima della V1.9.0
- Synth mono a 3 oscillatori, filtro 24 dB, arpeggiatore e sequencer.
- Drumpad a 8 pad e 10 programmi, effetti e scene, campione TRIVELLA.
- Poli 8 a 8 voci con 40 suoni in 5 banchi.
- Basso con 20 preset.
- MIDI learn, controlli condivisi, display della SL MkIII, REC in WAV, backup.
