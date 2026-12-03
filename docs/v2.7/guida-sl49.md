# Novation SL 49 MkIII con Volante 3

## Collegamento

1. Collega la SL con il cavo USB.
2. Apri Volante 3, premi **ACCENDI** e consenti il MIDI.
3. In **SUONA DA** scegli **SL** sullo strumento che deve suonare.

## Display (DISPLAY SL)

Volante scrive sul display della SL i nomi dei controlli.

1. **Sulla tastiera** premi il tasto **InControl**.
2. In Volante premi **DISPLAY SL** (nella barra MIDI).
3. Compaiono i nomi di manopole e fader e li vedi cambiare con lo strumento.

Se non succede: controlla che la SL sia collegata via USB (Volante deve vedere la porta *InControl*), che il MIDI con SysEx sia consentito, e riprova a premere InControl.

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

Non sono ancora mappabili: pitch e mod come controlli assegnabili e i tasti on/off. Sono previsti nella V2.8.

## SHORTCUT LIVE con la SL

Nel pannello SHORTCUT LIVE scegli **TEMPLATE › SL 49** per vedere manopole e fader nella forma della tastiera. Con **✎ COMPONI** trascini sui posti i controlli che ti servono: la SL li comanda e il display li mostra.

## Se un tasto non fa quello che ti aspetti

Apri il registro MIDI (clicca la scritta della versione sotto il logo) e premi il tasto sulla SL: vedi il numero che manda. Con quel numero puoi mapparlo con il learn.
