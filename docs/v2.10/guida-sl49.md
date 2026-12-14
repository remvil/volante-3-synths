# Novation SL 49 MkIII con Volante

## Collegamento

1. Collega la SL con il cavo USB.
2. Apri Volante, premi **ACCENDI** e consenti il MIDI.
3. In **SUONA DA** scegli **49SL** sullo strumento che deve suonare (oppure **TUTTE**).

## Display

Volante scrive sui display della SL i nomi e i valori dei controlli. Non c'è niente da accendere in Volante: dopo **ACCENDI**, se la SL è collegata il display parte da solo (anche se la colleghi dopo).

1. **Sulla tastiera** premi il tasto **InControl**: la SL mostra quello che scrive Volante solo in questa modalità.
2. Entro qualche secondo compaiono i nomi di manopole e fader, e li vedi cambiare con lo strumento.
3. Il **quinto display** (al centro) mostra a sinistra lo strumento e il banco (per esempio POLI / BANCO 2-3, BASS / PRESET 07), a destra il nome del programma.

Nelle altre modalità della SL (Zones, Sequencer…) i display mostrano le schermate della tastiera: torna in InControl per rivedere Volante. I nomi sui display restano corti e in italiano anche con l'interfaccia in inglese.

Se non succede: controlla che la SL sia collegata via USB (Volante deve vedere la porta *InControl*) e che il MIDI con SysEx sia consentito (nel browser compare una richiesta; l'app lo consente da sola). Volante supporta solo la SL **MkIII**.

## Cosa controlla (mappa di partenza)

Le mappe valgono finché non rimappi nulla; con LEARN le cambi a piacere.

### Manopole 1–8

| # | MINI | SAMP | POLI | BASS |
|---|---|---|---|---|
| 1 | Taglio | Taglio | Taglio | Taglio |
| 2 | Enfasi | Enfasi | Risonanza | Risonanza |
| 3 | Inviluppo | Drive | Inviluppo | Inviluppo |
| 4 | Drive | Riverbero mix | Inv. filtro | Decadimento |
| 5 | Attacco | Riverbero durata | Osc B freq | Glide |
| 6 | Decadimento | Eco mix | Osc A PW | Drive |
| 7 | Sostegno | Eco tempo | LFO velocità | Volume |
| 8 | Rilascio | Eco ripetizioni | Glide | — |

### Fader 1–7

| # | MINI | SAMP | POLI |
|---|---|---|---|
| 1 | Livello OSC 1 | Taglio | Attacco volume |
| 2 | Livello OSC 2 | Enfasi | Decadimento volume |
| 3 | Livello OSC 3 | Drive | Sostegno volume |
| 4 | Rumore | Riverbero mix | Rilascio volume |
| 5 | LFO velocità | Riverbero durata | Attacco filtro |
| 6 | LFO → Pitch | Riverbero tono | Decadimento filtro |
| 7 | LFO → Filtro | Eco mix | Sostegno filtro |

Il **fader 8** è sempre il **master**, anche dopo **RESET MIDI › TUTTO**.

### Altri comandi

- **Tasti prev / next** accanto al display: programma precedente e successivo.
- **Pad**: le note 36–43 sul canale 10 e i CC 51–58 suonano gli otto pad del SAMP.
- **Tasti scena** (CC 76–79): cambiano strumento, nell'ordine MINI, SAMP, POLI, BASS.
- **Mod wheel** muove la modulazione, il **sustain** (CC 64) fa HOLD, il **pitch bend** piega le note (con una piccola zona morta al centro, così a ruota ferma la nota è intonata).

## SHORTCUT LIVE con la SL

Con **SUONA DA › 49SL** lo SHORTCUT LIVE prende la forma della tastiera: ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader, tasti ▲ ▼ ■ ▶ ● a destra.

Con **LEARN** trascina un controllo del pannello su un posto e muovi o premi il controllo sulla SL; oppure clicca il posto, premi il controllo sulla SL e poi scegli il bersaglio sul pannello. Sono collegabili PITCH, MOD, i 16 tasti, i tasti a destra (per esempio ▶ come play del sequencer) e tutti i bottoni dei pannelli. Per togliere un collegamento trascinalo fuori dalla fila.

Se un tasto o una ruota comanda già qualcos'altro, Volante chiede **ANNULLA / CONFERMA** prima di sostituire il collegamento.

**Luci:** in InControl i tasti collegati a un interruttore si illuminano quando l'interruttore è acceso e si spengono quando è spento.

## Effetti dalla SL

Anche i controlli della finestra EFFETTI (R-ECHO, TAMBURO, ENSEMBLE, mandate ECO 1 ed ECO 2) si collegano con LEARN: apri la finestra, premi **MIDI**, clicca il controllo e muovi la manopola o il fader della SL.

## Se un tasto non fa quello che ti aspetti

Apri il registro MIDI (clicca la scritta della versione sotto il logo) e premi il tasto sulla SL: vedi il numero che manda e cosa ha fatto in Volante. Con quel numero puoi collegarlo con LEARN.
