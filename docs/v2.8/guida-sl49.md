# Novation SL 49 MkIII con Volante 3

## Collegamento

1. Collega la SL con il cavo USB.
2. Apri Volante 3, premi **ACCENDI** e consenti il MIDI.
3. In **SUONA DA** scegli **49SL** sullo strumento che deve suonare.

## Display

Volante scrive sui display della SL i nomi e i valori dei controlli. Non c'è niente da accendere in Volante: appena premi **ACCENDI**, se la SL è collegata il display parte da solo (anche se la colleghi dopo).

1. **Sulla tastiera** premi il tasto **InControl**: la SL mostra quello che scrive Volante solo in questa modalità.
2. Entro qualche secondo compaiono i nomi di manopole e fader, e li vedi cambiare con lo strumento.

Nelle altre modalità della SL (Zones, Sequencer…) i display mostrano le schermate della tastiera: torna in InControl per rivedere Volante.

Se non succede: controlla che la SL sia collegata via USB (Volante deve vedere la porta *InControl*) e che il MIDI con SysEx sia consentito (nel browser compare una richiesta; l'app per Mac lo consente da sola). Volante supporta solo la SL **MkIII**.

![SL 49 nella mappa delle tastiere](img/08-mappa-tastiere.png)

*La SL 49 nel tasto `?`: 8 manopole, 8 fader (l'ultimo è il master) e 8 pad.*

## Cosa controlla (mappa di partenza)

Le mappe valgono quando non hai rimappato nulla; con il learn le cambi a piacere.

### Manopole 1–8

| # | Synth | Poli 8 |
|---|---|---|
| 1 | Taglio | Taglio |
| 2 | Enfasi | Risonanza |
| 3 | Inviluppo | Inviluppo |
| 4 | Drive | Inv. filtro |
| 5 | Attacco | Osc B freq |
| 6 | Decadimento | Osc A PW |
| 7 | Sostegno | LFO velocità |
| 8 | Rilascio | Glide |

### Fader 1–7

| # | Synth | Poli 8 |
|---|---|---|
| 1 | Livello OSC 1 | Attacco amp |
| 2 | Livello OSC 2 | Decadimento amp |
| 3 | Livello OSC 3 | Sostegno amp |
| 4 | Rumore | Rilascio amp |
| 5 | LFO velocità | Attacco filtro |
| 6 | LFO → Pitch | Decadimento filtro |
| 7 | LFO → Filtro | Sostegno filtro |

Il fader 8 è sempre il **master**. Sul Poli 8 il rilascio del filtro non ha fader di partenza: mappalo con il learn.

### Altri comandi

- **Pulsanti prev / next** del programma (quelli accanto al display) cambiano programma.
- **Pad**: le note 36–43 (e i CC 51–58) suonano gli otto pad dello strumento PAD.
- **Pulsanti scena SYNTH / PAD / POLY** (CC 76–79) cambiano strumento.
- **Mod wheel** muove la modulazione dello strumento in uso, il **sustain** (CC 64) fa HOLD, il **pitch bend** piega le note.

Dalla V2.8 sono mappabili anche **PITCH**, **MOD**, i **16 tasti**, i tasti ▲ ▼ ■ ▶ ● e tutti i bottoni on/off dei pannelli (vedi sotto).

## SHORTCUT LIVE con la SL

Con **SUONA DA › 49SL** lo SHORTCUT LIVE prende la forma della tastiera: ruote PITCH e MOD, 8 manopole, 16 tasti sopra gli 8 fader, tasti ▲ ▼ ■ ▶ ● a destra. Con **LEARN** clicca un posto, premi il controllo sulla SL e poi scegli il bersaglio sul pannello (oppure trascina il bersaglio sul posto). Per togliere un collegamento trascinalo fuori dalla fila.

Se un tasto o una ruota comanda già qualcos'altro, Volante ti chiede **ANNULLA / CONFERMA** prima di sostituire il collegamento.

**Luci:** in modalità InControl i tasti collegati a un interruttore si illuminano di verde quando l'interruttore è acceso e si spengono quando è spento.

Il numero che manda ogni tasto fisico lo impara Volante al primo uso: vedi anche il registro MIDI.

## Se un tasto non fa quello che ti aspetti

Apri il registro MIDI (clicca la scritta della versione sotto il logo) e premi il tasto sulla SL: vedi il numero che manda. Con quel numero puoi mapparlo con il learn.
