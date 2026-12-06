// ===== Lingua: italiano (predefinito) o inglese =====
// ------------------------------------------------------------------------------------------------
// Traduzione dell'interfaccia in inglese. L'italiano è la lingua predefinita; i nomi dei suoni
// restano in italiano.
//
// Usa da altri file:
//   core/05-interfaccia.js: $.
// ------------------------------------------------------------------------------------------------
// Traduce solo l'interfaccia; i nomi dei suoni, dei banchi e dei giri restano in italiano.
(function () {
  const D = {
    // schermata d'avvio
    "▶ ACCENDI": "▶ POWER ON",
    "Su iPhone togli il silenzioso. Per suonare comodo, gira il telefono in orizzontale.":
      "On iPhone, turn off silent mode. For comfortable playing, turn the phone sideways.",
    // navigazione e barre
    "BASSO": "BASS",
    "Suoni": "Sounds",
    "SHORTCUT LIVE": "LIVE SHORTCUT",
    "= manopole 1–8 della tastiera": "= keyboard knobs 1–8",
    "TASTI": "KEYS",
    "OTT": "OCT",
    "NOTA": "NOTE",
    "BANCHI": "BANKS",
    "UNISONO": "UNISON",
    "GIRO": "GROOVE",
    "■ FERMA": "■ STOP",
    "INVIL.": "ENV.",
    "VOCE": "VOICE",
    "CHIUDI": "CLOSE",
    "FINE": "DONE",
    // synth mono
    "Taglio": "Cutoff",
    "Enfasi": "Emphasis",
    "Inviluppo": "Envelope",
    "Attacco": "Attack",
    "Decad.": "Decay",
    "Sostegno": "Sustain",
    "Rilascio": "Release",
    "FILTRO": "FILTER",
    "ECO": "ECHO",
    "RITMO": "RHYTHM",
    "Oscillatori": "Oscillators",
    "Piedi": "Range",
    "Intonaz.": "Tune",
    "Livello": "Level",
    "Rumore": "Noise",
    "Filtro 24 dB": "24 dB filter",
    "Tastiera": "Keyboard",
    "Inviluppo filtro": "Filter envelope",
    "Inviluppo volume": "Amp envelope",
    "Velocità": "Rate",
    "→ Filtro": "→ Filter",
    "Esecuzione": "Performance",
    "Eco a nastro": "Tape echo",
    "Ripetiz.": "Repeats",
    "Divisione": "Division",
    "Passi": "Steps",
    "🎲 PATTERN CASUALE": "🎲 RANDOM PATTERN",
    "CANCELLA": "CLEAR",
    "PATTERN BASE": "BASIC PATTERN",
    "⬇ ESPORTA BACKUP": "⬇ EXPORT BACKUP",
    "⬇ ESPORTA": "⬇ EXPORT",
    "⬆ IMPORTA": "⬆ IMPORT",
    "⬆ IMPORTA BACKUP": "⬆ IMPORT BACKUP",
    "Ottave": "Octaves",
    "tieni premuti più tasti · HOLD = latch": "hold several keys · HOLD = latch",
    "Manopole: trascina su/giù · doppio tocco = valore base · tastiera PC: A W S E D F T G Y H U J K O L P · Z/X ottava giù/su · spazio = play":
      "Knobs: drag up/down · double tap = default · computer keys: A W S E D F T G Y H U J K O L P · Z/X octave down/up · space = play",
    // drumpad
    "Scena": "Scene",
    "NATURALE": "NATURAL",
    "TELEFONO": "TELEPHONE",
    "SOTTOSUOLO": "UNDERGROUND",
    "VETRINA": "SHOP WINDOW",
    "SFUMA": "FADE",
    "Titolo (max 10)": "Title (max 10)",
    "Colore LED": "LED colour",
    "CARICA": "LOAD",
    "Muta": "Mute",
    "RIVERBERO": "REVERB",
    "EFFETTI ON": "EFFECTS ON",
    "Durata": "Time",
    "Tono": "Tone",
    "RINOMINA": "RENAME",
    "DUPLICA": "DUPLICATE",
    "SVUOTA": "EMPTY",
    "EFFETTI": "EFFECTS",
    "TOCCA IL DISPLAY PER I PROGRAMMI · SCORRI SULLA BARRA IN ALTO PER IL SYNTH":
      "TAP THE DISPLAY FOR PROGRAMS · SWIPE THE TOP BAR FOR THE SYNTH",
    // Poli 8
    "Risonanza": "Resonance",
    "LFO vel.": "LFO rate",
    "OSCILLATORE A": "OSCILLATOR A",
    "OSCILLATORE B": "OSCILLATOR B",
    "IMPULSO": "PULSE",
    "FILTRO 24 dB": "24 dB FILTER",
    "TASTIERA": "KEYBOARD",
    "INVILUPPO FILTRO": "FILTER ENVELOPE",
    "INVILUPPO VOLUME": "AMP ENVELOPE",
    "Inv. filtro": "Filter env.",
    "→ FILTRO": "→ FILTER",
    "LFO · RUOTA MOD": "LFO · MOD WHEEL",
    "Quantità": "Amount",
    "QUADRA": "SQUARE",
    "VOCE ED ESECUZIONE": "VOICE & PERFORMANCE",
    "Eco": "Echo",
    "Nome": "Name",
    "SALVA": "SAVE",
    "SALVA IN…": "SAVE TO…",
    "FABBRICA": "FACTORY",
    "1 OTTONI": "1 BRASS",
    "2 ARCHI": "2 STRINGS",
    "3 TASTIERE": "3 KEYS",
    "4 BASSI": "4 BASSES",
    "5 EFFETTI": "5 EFFECTS",
    // basso: corde
    "SOL": "G",
    "RE": "D",
    "LA": "A",
    "MI": "E",
    // etichette per lettori di schermo
    "Registra quello che suona": "Record what is playing",
    "Volume master di tutti gli strumenti": "Master volume of all instruments",
    "Sinusoide": "Sine",
    "Triangolo": "Triangle",
    "Dente di sega": "Sawtooth",
    "Quadra": "Square",
    "Impulso stretto": "Narrow pulse",
    "Tastiera fissa in basso": "Keyboard pinned at the bottom",
    "Apri i programmi": "Open programs",
    "Programma precedente": "Previous program",
    "Programma successivo": "Next program",
    "Colore rosso": "Red",
    "Colore arancio": "Orange",
    "Colore giallo": "Yellow",
    "Colore verde acqua": "Teal",
    "Colore blu": "Blue",
    "Colore crema": "Cream",
    "Ascolta il campione": "Preview sample",
    "Togli il campione": "Remove sample",
    "Preset del basso": "Bass presets",
    "Preset precedente": "Previous preset",
    "Preset successivo": "Next preset",
    "Corde del basso: il punto acceso indica corda e tasto della nota suonata":
      "Bass strings: the lit dot shows the string and fret of the note played",
    // V2.4.0 · mono
    "SIRENE E ALLARMI": "SIRENS & ALARMS",
    "INSEGUIMENTI": "CHASES",
    "SOLISTI": "LEADS",
    "BASSI": "BASSES",
    "RUMORI E FX": "NOISES & FX",
    "Banchi": "Banks",
    "CONTROLLI": "CONTROLLERS",
    "OSCILLATORI": "OSCILLATORS",
    "MIXER": "MIXER",
    "MODIFICATORI": "MODIFIERS",
    "USCITA": "OUTPUT",
    "SEQ · PASSI": "SEQ · STEPS",
    "Nome del suono": "Sound name",
    "Tocca il suono dove salvare": "Tap the sound slot to save into",
    // V2.4.0 · Poli 8
    "AMPLIFICATORE": "AMPLIFIER",
    "RUMORE": "NOISE",
    "PROGRAMMA": "PROGRAM",
    "BANCO": "BANK",
    "BANCO ◀": "BANK ◀",
    "BANCO ▶": "BANK ▶",
    "Vista del pannello": "Panel view",
    "OTTONI": "BRASS",
    "ARCHI": "STRINGS",
    "TASTIERE": "KEYS",
    // V2.4.0 · tastiere
    "SUONA DA": "PLAY FROM",
    "Suona da": "Play from",
    "TUTTE": "ALL",
    "⚙ MPK": "⚙ MPK",
    "MAPPA MPK": "MAP MPK",
    "Mappa MPK": "Map MPK",
    "SALTA I PAD": "SKIP PADS",
    "ANNULLA": "CANCEL",
    "Nessuna tastiera dedicata: suona lo strumento visibile":
      "No dedicated keyboard: plays the visible instrument",
    "Collegata": "Connected",
    "Non collegata": "Not connected",
    "MPK trovata: premi ⚙ MPK per mappare manopole e pad": "MPK found: press ⚙ MPK to map knobs and pads",
    "Non vedo la MPK: collegala con il cavo USB e riprova":
      "MPK not found: connect it with the USB cable and try again",
    "MPK mappata: manopole → fila live, pad → drumpad": "MPK mapped: knobs → live row, pads → drum pad",
    "Mappa delle tastiere": "Keyboard map",
    "SUONA →": "PLAYS →",
    "strumento visibile": "visible instrument",
    "? · MAPPA DELLE TASTIERE": "? · KEYBOARD MAP",
    "MAPPA TUTTA LA MPK": "MAP THE WHOLE MPK",
    "CHIUDI": "CLOSE",
    "JOYSTICK": "JOYSTICK",
    "per assegnare un controllo usa LEARN dalla schermata principale":
      "to assign a control, use LEARN from the main screen",
    "cosa fanno adesso manopole, pad e tasti · clicca una manopola o un pad della MPK per rimapparlo":
      "what knobs, pads and buttons do now · click an MPK knob or pad to remap it",
    "non mappata": "not mapped",
    "non mappato": "not mapped",
    "● collegata": "● connected",
    "○ non collegata": "○ not connected",
    "pitch / mod": "pitch / mod",
    "manopole = fila live dello strumento assegnato": "knobs = live row of the assigned instrument",
    "pad = drumpad, da qualunque schermata": "pads = drum pad, from any screen",
    "— = libero, assegnabile con LEARN": "— = free, assignable with LEARN",
    "▲ ▼ accanto al display: programma precedente / successivo":
      "▲ ▼ next to the display: previous / next program",
    "MPK trovata: premi ? per mappare manopole e pad": "MPK found: press ? to map knobs and pads",
    // V2.7.0
    "TEMPLATE": "TEMPLATE",
    "TASTIERA 3": "KEYBOARD 3",
    "TUTTI I PROGRAMMI ›": "ALL PROGRAMS ›",
    "libera": "free",
    "Ora tocca il posto sulla fila live": "Now tap the slot on the live row",
    "Trascina una manopola dal pannello su un posto. Doppio clic su un posto = libero.":
      "Drag a knob from the panel onto a slot. Double-click a slot = free.",
    // V2.6.0 · LIVE e mappatura
    "RINOMINA": "RENAME",
    "ELIMINA": "DELETE",
    "SICURO? ELIMINA": "SURE? DELETE",
    "PANNELLO": "PANEL",
    "POSTI": "SLOTS",
    "MAPPA LA MPK SU 1–8": "MAP MPK TO 1–8",
    "✎ COMPONI": "✎ BUILD",
    "MANOPOLE 1–8": "KNOBS 1–8",
    "FILA 9–16": "ROW 9–16",
    "= le 8 manopole della MPK Mini, nell'ordine": "= the 8 MPK Mini knobs, in order",
    "slider o manopole · per una seconda tastiera o per il mouse":
      "sliders or knobs · for a second keyboard or the mouse",
    "CONTROLLI DEGLI STRUMENTI": "INSTRUMENT CONTROLS",
    "MANOPOLA": "KNOB",
    "vuoto": "empty",
    "trascina qui": "drop here",
    "ANNULLA": "CANCEL",
    "SHORTCUT LIVE (NORMALE)": "LIVE SHORTCUT (DEFAULT)",
    "↺ RIFAI IL LEARN DELLA MANOPOLA": "↺ RE-LEARN THIS KNOB",
    "↺ RIFAI IL LEARN DEL PAD": "↺ RE-LEARN THIS PAD",
    "TOGLI": "REMOVE",
    "MAPPA TUTTA": "MAP ALL",
    "AZZERA": "CLEAR",
    "NOME": "NAME",
    "PORTA MIDI": "MIDI PORT",
    "MODELLO": "MODEL",
    "— scegli —": "— choose —",
    "cosa deve fare? vale da qualunque schermata": "what should it do? works from any screen",
    "quale pad del drumpad deve suonare?": "which drum pad should it play?",
    "Tastiera generica": "Generic keyboard",
    "Posti della pagina LIVE": "LIVE page slots",
    "Pad del drumpad": "Drum pads",
    "Generale": "General",
    "Pad selezionato": "Selected pad",
    "Controlli": "Controls",
    "Oscillatori": "Oscillators",
    "Filtro": "Filter",
    "Inviluppo filtro": "Filter envelope",
    "Inviluppo volume": "Amp envelope",
    "Esecuzione": "Performance",
    "Eco a nastro": "Tape echo",
    "Filtro FX": "FX filter",
    "Eco FX": "FX echo",
    "Riverbero FX": "FX reverb",
    "Oscillatore A": "Oscillator A",
    "Oscillatore B": "Oscillator B",
    "Amplificatore": "Amplifier",
    "Voce": "Voice",
    "○ nessuna porta scelta": "○ no port chosen",
    "Tastiera del palco": "Stage keyboard",
    "Manopole 1–8 della MPK collegate ai posti 1–8 della pagina LIVE":
      "MPK knobs 1–8 linked to LIVE slots 1–8",
    "Ora tocca il posto dove metterlo": "Now tap the slot to put it in",
    "Prima fai conoscere la MPK a Volante: tasto ? › MAPPA TUTTA LA MPK":
      "First teach Volante the MPK: ? button › MAP THE WHOLE MPK",
    "Scegli prima la porta MIDI della tastiera": "Choose the keyboard MIDI port first",
    "Nessun controllo ricevuto: riprova": "No control received: try again",
    "Annullato": "Cancelled",
    "Mappa completa ✓": "Map complete ✓",
    "Batti il pad sulla tastiera": "Hit the pad on the keyboard",
    "Questo controllo è fisso: muovine un altro": "This control is fixed: move another one",
    "LEARN LIVE: tocca un posto, poi muovi un controllo della tastiera. Vale da qualunque schermata":
      "LEARN LIVE: tap a slot, then move a keyboard control. Works from any screen",
    // messaggi
    "RESET MIDI": "RESET MIDI",
    "Backup importato: ricarico Volante…": "Backup imported: reloading Volante…",
    "Collegamenti MIDI azzerati": "MIDI mappings cleared",
    "Collegamento rimosso": "Mapping removed",
    "CC 51–58 suonano i pad: sono fissi, scegli un altro controllo":
      "CC 51–58 play the pads: they are fixed, pick another control",
    "Fader 8 (master) e mod wheel sono fissi: scegli un altro controllo":
      "Fader 8 (master) and the mod wheel are fixed: pick another control",
    "I pulsanti SYNTH / PAD / POLY sono fissi: scegli un altro controllo":
      "The SYNTH / PAD / POLY buttons are fixed: pick another control",
    "Il browser non ha dato il permesso SysEx: senza, i display non si possono scrivere":
      "The browser did not allow SysEx: without it the displays cannot be written",
    "Il browser non vede tastiere MIDI: ricollega la Launchkey e tocca di nuovo MIDI":
      "The browser sees no MIDI keyboards: reconnect the keyboard and tap MIDI again",
    "Il browser non vede uscite MIDI: la SL è collegata e accesa?":
      "The browser sees no MIDI outputs: is the SL connected and on?",
    "Il polifonico non può partire in questo browser": "The polysynth cannot start in this browser",
    "Il registratore non può partire in questo browser": "The recorder cannot start in this browser",
    "Learn annullato: nessun controllo ricevuto": "Learn cancelled: no control received",
    "MIDI bloccato qui: apri il file volante3.html in Chrome":
      "MIDI is blocked here: open the HTML file in Chrome",
    "Ora muovi una manopola o un fader della tastiera": "Now move a knob or fader on the keyboard",
    "Quello è una manopola o un fader: premi un pulsante": "That is a knob or a fader: press a button",
    "Questo browser non supporta il MIDI": "This browser does not support MIDI",
    "Questo browser non supporta il MIDI: serve Chrome (Android o computer)":
      "This browser does not support MIDI: use Chrome (Android or computer)",
    "Questo file non è un backup di Volante": "This file is not a Volante backup",
    "Registrazione avviata: tocca di nuovo per fermare (massimo 10 minuti)":
      "Recording started: tap again to stop (10 minutes max)",
    "Registrazione vuota": "Empty recording",
    "Ripristinato il suono di fabbrica": "Factory sound restored",
    "Tocca il programma dove salvare": "Tap the program to save into",
    "Backup annullato": "Backup cancelled",
    "Il backup non si può scaricare da qui: usa il file in Chrome":
      "The backup cannot be downloaded here: use the file in Chrome",
    "Download annullato: la registrazione è stata scartata":
      "Download cancelled: the recording was discarded",
    "Non posso scaricare da qui: usa il file in Chrome": "Cannot download here: use the file in Chrome",
    "LEARN: tocca una manopola sullo schermo, poi muovi un controllo. Ogni controllo della tastiera viene mostrato qui":
      "LEARN: tap a knob on screen, then move a control. Every keyboard control is shown here",
    "MIDI attivo, ma nessuna tastiera trovata": "MIDI on, but no keyboard found",
    "MIDI: nessuna tastiera collegata": "MIDI: no keyboard connected",
    "Display SL MkII attivi": "SL MkII displays on",
    "Annullato": "Cancelled",
    "SL MkIII: premi il tasto InControl sulla tastiera":
      "SL MkIII: press the InControl button on the keyboard",
    "Non vedo la porta InControl: collega la SL MkIII col cavo USB":
      "No InControl port found: connect the SL MkIII with the USB cable",
  };
  const NOTE = { DO: "C", RE: "D", MI: "E", FA: "F", SOL: "G", LA: "A", SI: "B" };
  const nt = (s) => s.replace(/^(DO|RE|MI|FA|SOL|LA|SI)(#?)(-?\d)$/, (m, a, b, c) => NOTE[a] + b + c);
  const RX = [
    [/^BANCO (\d)$/, "BANK $1"],
    [/^(Manopola|Fader) (\d+) → (.+) ✓$/, "$1 $2 → $3 ✓"],
    [/^Pannello (.+) eliminato$/, "Panel $1 deleted"],
    [/^PANNELLO DEL CONCERTO/, "CONCERT PANEL"],
    [/^Collegamenti MIDI azzerati: LIVE$/, "MIDI mappings cleared: LIVE"],
    [/^(.+) → (.+) ✓$/, "$1 → $2 ✓"],
    [/^Gira la manopola (.+) sulla tastiera$/, "Turn knob $1 on the keyboard"],
    [/^Muovi (il fader|la manopola) (\d+) di (.+)$/, "Move control $2 of $3"],
    [/^Trovata (.+): premi \? › TASTIERA 3 per usarla$/, "Found $1: press ? › KEYBOARD 3 to use it"],
    [/^(\d+) \/ (\d+) CONTROLLI$/, "$1 / $2 CONTROLS"],
    [/^Collegamenti MIDI azzerati: (.+)$/, "MIDI mappings cleared: $1"],
    [
      /^LEARN (.+): tocca una manopola, poi muovi un controllo della tastiera$/,
      "LEARN $1: tap a knob, then move a keyboard control",
    ],
    [/^SINTETIZZATORE MONOFONICO · 3 VCO/, "MONOPHONIC SYNTHESIZER · 3 VCO"],
    [/^POLIFONICO · 8 VOCI/, "POLYPHONIC · 8 VOICES"],
    [/^SYNTH BASSO · MONO/, "BASS SYNTH · MONO"],
    [/^Backup (salvato|scaricato): /, "Backup saved: "],
    [
      /^Ora premi il pulsante della tastiera per programma (.)$/,
      "Now press the keyboard button for program $1",
    ],
    [/^PAD (\d+) ← nota (\d+) \(canale (\d+)\) ✓$/, "PAD $1 ← note $2 (channel $3) ✓"],
    [/^Programma (.+) salvato: (.+)$/, "Program $1 saved: $2"],
    [/^Registrazione salvata \((\d+) s, WAV dentro uno zip\)$/, "Recording saved ($1 s, WAV inside a zip)"],
    [/^Registrazione scaricata: (\d+) s, WAV$/, "Recording downloaded: $1 s, WAV"],
    [/^Scena (.+) salvata con gli effetti attuali$/, "Scene $1 saved with the current effects"],
    [/^Tastiera del computer: A = (\S+) \(ottava (.+)\)$/, "Computer keyboard: A = $1 (octave $2)"],
    [/^Collegato: /, "Connected: "],
    [/^(.+) \(visibile\)$/, "$1 (visible)"],
    [
      /^(Manopola|Pad) (\d) della MPK mappata ✓$/,
      (m, k, n) => (k === "Pad" ? "Pad " : "Knob ") + n + " of the MPK mapped ✓",
    ],
    [/^Gira la manopola (\d) della MPK$/, "Turn knob $1 on the MPK"],
    [/^Batti il pad (\d) della MPK$/, "Hit pad $1 on the MPK"],
    [
      /^(SL|MPK|VOX) suona (il synth mono|il Poli 8|il basso)( \(non collegata ora\))?$/,
      (m, k, i, n) =>
        k +
        " plays " +
        { "il synth mono": "the mono synth", "il Poli 8": "Poli 8", "il basso": "the bass" }[i] +
        (n ? " (not connected now)" : ""),
    ],
    [
      /^PROGRAMMA · (.+)$/,
      (m, b) =>
        "PROGRAM · " +
        ({ OTTONI: "BRASS", ARCHI: "STRINGS", TASTIERE: "KEYS", BASSI: "BASSES", EFFETTI: "EFFECTS" }[b] ||
          b),
    ],
    [/^Suono (\d)·(\d) salvato: (.+)$/, "Sound $1·$2 saved: $3"],
    [/^Passo (\d)$/, "Step $1"],
    [/^(.+) · SEQ (\d+) BPM · ▶ \/ spazio$/, "$1 · SEQ $2 BPM · ▶ / space"],
    [/^MIDI collegato: /, "MIDI connected: "],
    [/^Non riconosco la SL dal nome, provo su: /, "SL not recognised by name, trying: "],
    [/^Suona sulla tastiera il pad da collegare al PAD (\d+)$/, "Play the keyboard pad to link to PAD $1"],
    [/^PAD (\d+) · VUOTO$/, "PAD $1 · EMPTY"],
    [/^trivella \(registrazione\)/, "trivella (recording)"],
    [/^suono di prova \(sintetizzato\)/, "demo sound (synthesized)"],
    [
      /^STAI SUONANDO: (\S+) · corda (\S+?)(, tasto (\d+)|, a vuoto)$/,
      (m, n, c, _x, f) =>
        "NOW PLAYING: " + nt(n) + " · " + NOTE[c] + " string" + (f ? ", fret " + f : ", open"),
    ],
    [/^STAI SUONANDO: (\S+) · sotto il MI basso$/, (m, n) => "NOW PLAYING: " + nt(n) + " · below low E"],
    [/^STAI SUONANDO: (\S+) · oltre il tasto 15$/, (m, n) => "NOW PLAYING: " + nt(n) + " · above fret 15"],
  ];
  const SKIP = "#bpresets,#bGiroSel,[data-noi18n]";
  let lang = "it";
  try {
    lang = localStorage.getItem("v3lang") === "en" ? "en" : "it";
  } catch (_) {}
  const orig = new Map();
  function tr(t) {
    const k = t.trim();
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(D, k)) return t.replace(k, D[k]);
    for (const [re, rep] of RX) if (re.test(k)) return t.replace(k, k.replace(re, rep));
    return null;
  }
  const skip = (el) => el && el.closest && el.closest(SKIP);
  function doText(n) {
    const p = n.parentElement;
    if (!p || /SCRIPT|STYLE/.test(p.tagName) || skip(p)) return;
    const r = tr(n.nodeValue);
    if (r != null && r !== n.nodeValue) {
      if (!orig.has(n)) orig.set(n, n.nodeValue);
      n.nodeValue = r;
    }
  }
  function doAttr(el) {
    if (skip(el)) return;
    ["aria-label", "title", "placeholder"].forEach((a) => {
      const v = el.getAttribute && el.getAttribute(a);
      if (!v) return;
      const r = tr(v);
      if (r != null && r !== v) {
        const key = el;
        if (!orig.has(key + a)) {
        }
        el.setAttribute("data-it-" + a, v);
        el.setAttribute(a, r);
      }
    });
  }
  function walk(root) {
    if (root.nodeType === 3) {
      doText(root);
      return;
    }
    if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) doText(n);
    doAttr(root);
    root.querySelectorAll("[aria-label],[title],[placeholder]").forEach(doAttr);
  }
  const mo = new MutationObserver((ms) => {
    if (lang !== "en") return;
    ms.forEach((m) => {
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "attributes") doAttr(m.target);
    });
  });
  function apply() {
    if (lang === "en") {
      walk(document.body);
      mo.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["aria-label", "title", "placeholder"],
      });
    } else {
      mo.disconnect();
      orig.forEach((v, n) => {
        n.nodeValue = v;
      });
      orig.clear();
      document.querySelectorAll("[data-it-aria-label],[data-it-title],[data-it-placeholder]").forEach((el) =>
        ["aria-label", "title", "placeholder"].forEach((a) => {
          const v = el.getAttribute("data-it-" + a);
          if (v != null) {
            el.setAttribute(a, v);
            el.removeAttribute("data-it-" + a);
          }
        }),
      );
    }
    document.documentElement.lang = lang;
  }
  // scelta della lingua sotto ACCENDI
  const st = $("#start");
  if (st) {
    const box = document.createElement("div");
    box.className = "lang";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", "Lingua / Language");
    box.innerHTML =
      '<button type="button" data-l="it">ITALIANO</button><button type="button" data-l="en">ENGLISH</button>';
    st.querySelector("button").insertAdjacentElement("afterend", box);
    const mark = () =>
      box.querySelectorAll("button").forEach((b) => {
        const on = b.dataset.l === lang;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on);
      });
    box.onclick = (e) => {
      e.stopPropagation();
      const b = e.target.closest("button");
      if (!b) return;
      lang = b.dataset.l;
      try {
        localStorage.setItem("v3lang", lang);
      } catch (_) {}
      mark();
      apply();
    };
    mark();
  }
  window.vLang = () => lang;
  apply();
})();
