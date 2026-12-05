"""Aggiunge in cima a ogni file di src/js l'intestazione in italiano.

Prima: node docs/refactor/strumenti/dipendenze.mjs
Uso:   python docs/refactor/strumenti/intestazioni.py
Si può rieseguire: toglie l'intestazione vecchia e scrive quella nuova
(da fare dopo ogni rinomina, perché la rinomina non cambia i commenti).
"""
import json, textwrap, os
HERE = os.path.dirname(os.path.abspath(__file__))
repo = os.path.join(HERE, "..", "..", "..", "src", "js") + os.sep
deps = json.load(open(os.path.join(HERE, "dipendenze.json")))
D = {
'core/01-stato.js': "Parametri e valori iniziali del Volante-3 (synthParams), del sequencer e dell'arpeggiatore (seqSettings, steps) e i preset di fabbrica. All'avvio carica lo stato salvato nel browser con la chiave \"v3state\".",
'core/02-audio.js': "Catena audio comune a tutta l'app: AudioContext, volume master, compressore, limitatore, delay a nastro, LFO e ruote. La classe Voice è una nota del Volante-3: oscillatori, saturazione, due filtri passa-basso in serie e VCA con inviluppo. startVoice e releaseVoice accendono e rilasciano le note.",
'core/03-tasti.js': "Le note premute: keyOn e keyOff aggiungono e tolgono una nota dalla lista heldNotes e decidono se suonarla subito, passarla all'arpeggiatore o trasporre il sequencer. panic ferma tutto.",
'core/04-clock-sequencer.js': "Sequencer a 8 passi e arpeggiatore. scheduleAhead gira ogni 25 ms e prepara le note dei prossimi 120 ms usando l'orologio audio, così il ritmo non dipende dal carico del browser. schedule decide cosa suona a ogni passo.",
'core/05-interfaccia.js': "Interfaccia del Volante-3: selettori (seg), oscillatori, inviluppi disegnati, schede, BPM e TAP, passi del sequencer, ruote pitch e filtro, tastiera a schermo e del computer, oscilloscopio. Salva lo stato ogni 2 secondi. La manopola (knob) è nel modulo src/moduli/componenti/manopola.js.",
'core/06-drumpad.js': "Drumpad: 10 programmi da 8 pad, campioni salvati in IndexedDB, suoni dimostrativi sintetizzati, esecuzione dei pad (triggerPad), schermate PLAY, EDIT e PROGRAMMI. Qui c'è anche setScreen, che passa da uno strumento all'altro (0 Synth, 1 Pad, 2 Poli 8, 3 Basso).",
'core/07-drumpad-effetti.js': "Effetti del drumpad (filtro, drive, riverbero, eco) e scene di effetti con dissolvenza.",
'core/08-midi.js': "Web MIDI: apertura delle porte, smistamento dei messaggi (onMidi), note e controlli (midiNoteOn, midiCC) e MIDI Learn delle manopole. La mappa è midiMap, salvata con la chiave \"v3midi\".",
'core/09-poli8.js': "Poli 8: programmi di fabbrica (5 banchi da 8), collegamento al motore in AudioWorklet (polyNode, vedi src/audio/poli8-worklet.js), controlli, schede, tastiera, HOLD e ruote. Salva con la chiave \"v3poly\".",
'core/10-display-sl-mk3.js': "Display e luci della Novation SL MkIII (49SL), scritti con SysEx sulla porta InControl. Il display si accende da solo quando una SL MkIII è collegata (autoSlDisplay, chiamata da ACCENDI) e si riscrive ogni pochi secondi, perché la tastiera mostra Volante solo in modalità InControl e non avvisa quando ci entri. Contiene anche cosa mostrare per ogni schermata (SL_LAYOUT) e la gestione di manopole, fader, pad e tasti della SL in InControl (onSlMk3Message). Il supporto alla SL MkII è stato tolto.",
'core/11-basso.js': "Basso Volante-B: preset, motore a due oscillatori con filtri, tastiera, controlli e ruote. Salva con la chiave \"v3bass\".",
'core/12-backup.js': "Prima versione del backup: esporta e importa tutte le impostazioni e i campioni. La scelta di cosa salvare è in estensioni/13-backup-scegliendo-cosa.js.",
'core/13-registratore.js': "REC: registra l'uscita finale con un AudioWorklet e salva il file WAV (nell'app per Mac in Musica/Volante). Qui c'è anche il pulsante ACCENDI della schermata iniziale, che apre il MIDI e accende il display della SL MkIII se c'è.",
'estensioni/01-vista-mac-fila-live.js': "V2.4.0. Vista per schermi larghi: fila di controlli live, pannello senza schede, corde del basso.",
'estensioni/02-basso-giri-dimostrativi.js': "I 30 giri di basso dimostrativi.",
'estensioni/03-volante3-banchi-e-pannello.js': "V2.4.0. Volante-3: 5 banchi da 8 suoni, pannello in stile anni '70 e fila dei passi del sequencer.",
'estensioni/04-poli8-viste.js': "V2.4.0. Poli 8: viste STILE 5 e STILE 800, triangolo sull'oscillatore A, inviluppo del filtro bipolare.",
'estensioni/05-piu-tastiere.js': "V2.4.0. Più tastiere MIDI insieme: ognuna suona lo strumento a cui la assegni (SUONA DA). Mappa guidata della MPK Mini.",
'estensioni/06-lingua.js': "Traduzione dell'interfaccia in inglese. L'italiano è la lingua predefinita; i nomi dei suoni restano in italiano.",
'estensioni/07-midi-learn.js': "V2.5.0. MIDI Learn su tutti gli strumenti, con una mappa separata per strumento, e RESET MIDI.",
'estensioni/08-pagina-live.js': "V2.6.0. Pagina LIVE componibile: ci trascini i controlli dei quattro strumenti (fino a 16) e li colleghi alle manopole della tastiera. Salva con la chiave \"v3live\".",
'estensioni/09-mappatura-libera.js': "V2.6.0. Mappatura libera dalla mappa delle tastiere (tasto ?), terza tastiera qualsiasi, menu delle tastiere comuni.",
'estensioni/10-menu-programmi-fila-tastiera.js': "V2.7.0. Menu dei programmi sul display e fila live a forma della tastiera scelta.",
'estensioni/11-interruttori-learn.js': "V2.7.x. Interruttori del pannello (forme d'onda, HOLD, MONO, passi, programmi...) collegabili ai tasti e ai pad delle tastiere con LEARN.",
'estensioni/12-registro-midi-finestre.js': "Registro MIDI per la diagnostica (clic sulla versione), finestre trascinabili del registro e dell'onda in uscita.",
'estensioni/13-backup-scegliendo-cosa.js': "V2.8.0. BACKUP e IMPORTA scegliendo cosa: Synth, Poli 8, Drumpad, Basso, LIVE, MIDI, impostazioni, campioni.",
'estensioni/14-sposta-copia-programmi.js': "V2.8.0. Spostare e copiare programmi e banchi trascinandoli (Synth e Poli 8).",
}
def wrap(prefix, text, width=100):
    return textwrap.fill(text, width=width, initial_indent='// ' + prefix, subsequent_indent='//   ' if prefix else '// ')
for f, desc in D.items():
    if f not in deps:
        continue
    d = deps[f]
    lines = ['// ' + '-' * 96, wrap('', desc)]
    if d['definisce']:
        lines += ['//', wrap('Definisce: ', ', '.join(d['definisce']) + '.')]
    if d['usa']:
        lines += ['//', '// Usa da altri file:']
        for src, names in sorted(d['usa'].items()):
            lines.append(wrap('  ' + src + ': ', ', '.join(sorted(names)) + '.'))
    if d['modifica']:
        lines += ['//', wrap('Cambia variabili o sostituisce funzioni di altri file: ', ', '.join(d['modifica']) + '.')]
    lines += ['// ' + '-' * 96, '']
    p = repo + f; s = open(p, encoding='utf-8').read()
    # togli l'intestazione già presente (tra due righe "// ----")
    SEP = '// ' + '-' * 96
    parts = s.split('\n')
    i0 = 1 if parts and parts[0].startswith('//') and not parts[0].startswith(SEP) else 0
    if len(parts) > i0 and parts[i0] == SEP:
        i1 = parts.index(SEP, i0 + 1)
        s = '\n'.join(parts[:i0] + parts[i1 + 1:])
    # l'intestazione va dopo la riga del titolo originale
    first, rest = s.split('\n', 1) if s.startswith('//') else ('', s)
    if s.startswith('\n'): first, rest = '', s[1:]
    s2 = (first + '\n' if first else '') + '\n'.join(lines) + rest
    open(p, 'w', encoding='utf-8').write(s2)
print('ok', len(D))

# Il motore del Poli 8 ha un'intestazione fissa.
WORKLET_HDR = """// ------------------------------------------------------------------------------------------------
// Questo codice non gira nella pagina ma nel thread audio del browser (AudioWorklet). La pagina lo
// legge dal blocco <script id="polyWorkletSrc"> e lo carica in core/09-poli8.js (polyInit).
// Ha un ambito tutto suo: le variabili qui (per esempio P, i parametri) non sono quelle della
// pagina, e la rinomina di scripts/rinomina.mjs non lo tocca.
// La pagina manda i parametri con polyNode.port.postMessage; le note arrivano allo stesso modo.
// ------------------------------------------------------------------------------------------------
"""
wp = os.path.join(repo, "..", "audio", "poli8-worklet.js")
ws = open(wp, encoding="utf-8").read()
if "AudioWorklet). La pagina" not in ws:
    first, rest = ws.lstrip("\n").split("\n", 1)
    open(wp, "w", encoding="utf-8").write("\n" + first + "\n" + WORKLET_HDR + rest)
