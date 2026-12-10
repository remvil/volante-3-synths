# Volante

Synth per il live in stile anni '70: quattro strumenti in una sola app, tutti suonabili da tastiere MIDI.

- **MINI**: synth monofonico a 3 oscillatori, con banchi di suoni e fila di controlli live
- **SAMP**: 8 pad, 10 programmi, con vista EDIT per costruire i suoni
- **POLI**: polifonico a 8 voci, con due pannelli a scelta (STILE V e STILE 800)
- **BASS**: 20 preset e 30 giri dimostrativi

Effetti condivisi (R-ECHO, TAMBURO, ENSEMBLE) e una pagina LIVE per il concerto.

Funziona come app per Mac e Windows oppure come semplice pagina HTML aperta in Chrome. Interfaccia in italiano e in inglese.

## Autore

Ideato e sviluppato da **remvil** ([github.com/remvil](https://github.com/remvil)) per i live della sua band, con l'aiuto di Claude (Anthropic) per il codice.

## Come è fatto

| Parte | Tecnologia |
|---|---|
| Interfaccia e suoni | HTML, CSS e JavaScript senza librerie esterne. Si scrivono divisi in `src/` e il build li riunisce in un'unica pagina, `app/index.html` |
| Build | Node.js: `scripts/build.mjs`, con esbuild per la versione compatta |
| Motore audio | Web Audio API; il POLI usa un AudioWorklet dedicato a 8 voci |
| Tastiere | Web MIDI con SysEx: più tastiere insieme, ognuna assegnata a uno strumento, mappatura col learn |
| Memoria | Suoni, banchi e mappature salvati in locale (localStorage e IndexedDB), con backup esportabile |
| App per Mac e Windows | Electron: permessi MIDI automatici, schermo sempre acceso, registrazioni nella cartella Musica/Volante |
| Lingue | Italiano e inglese |

## Struttura

```
volante-3-synths/
├── src/                     il codice da modificare (guida: src/LEGGIMI.md)
│   ├── index.html           struttura della pagina, con i segnaposto per il build
│   ├── css/                 stile e caratteri incorporati
│   ├── assets/              campioni audio incorporati
│   ├── audio/               motore del Poli 8 (gira nel thread audio)
│   ├── i18n/                testi dell'interfaccia, un file per lingua
│   └── modules/             tutto il codice, in moduli JavaScript per funzionalità:
│                            strumenti (synth, poly8, bass, drumpad), audio, MIDI,
│                            LIVE, salvataggi, interfaccia, effetti, componenti
├── app/index.html           la pagina generata dal build: non modificarla a mano
├── main.js                  la finestra dell'app Electron (Mac e Windows)
├── scripts/build.mjs        crea la pagina
├── tests/                   test automatici, con tastiere MIDI simulate
├── build/icon.png           icona dell'app
├── docs/v2.9/               manuale (anche in PDF) e guide per 49SL e MPK Mini
├── docs/refactor/           piano del riordino del codice e strumenti
├── CHANGELOG.md             cosa cambia in ogni versione
└── LICENSE                  testo della licenza GPL v3
```

Il codice è diviso per funzionalità in moduli JavaScript (fase 2 del riordino, issue #18). Come sono collegati i moduli e da dove partire: [src/LEGGIMI.md](src/LEGGIMI.md). Regole per chi scrive codice, layer per layer: [AGENTS.md](AGENTS.md).

Per riportare uno strumento allo stato di fabbrica: i file in [factory/](factory/README.md), da importare con BACKUP › IMPORTA.

## Installazione

### Nel browser (senza installare niente)

Apri `app/index.html` con **Google Chrome**, consenti l'accesso ai dispositivi MIDI e premi **ACCENDI**.

### App per Mac e Windows

Serve **Node.js** LTS (da https://nodejs.org oppure `brew install node`).

```
git clone https://github.com/remvil/volante-3-synths.git
cd volante-3-synths
npm install
```

Per provarla:
```
npm start
```

### Lavorare sul codice

Il codice si modifica **solo in `src/`**. La pagina `app/index.html` si rigenera con il build; `npm start` e tutti i comandi `dist` lo fanno da soli.

| Comando | A cosa serve |
|---|---|
| `npm start` | Rifà il build e apre l'app |
| `npm run build` | Crea `app/index.html` leggibile, con commenti e spazi: per lavorare e cercare errori |
| `npm run build:min` | Crea `app/index.html` compatto, senza commenti e spazi (circa 180 KB in meno). I comandi `dist` usano questa versione e alla fine rimettono quella leggibile |
| `npm run check` | Controlla che `app/index.html` sia aggiornato rispetto a `src/` |
| `npm test` | Test automatico: apre l'app in Chrome senza finestra, suona, usa tutti gli strumenti e simula due tastiere MIDI. Serve una volta `pip install playwright && python -m playwright install chromium` |
| `npm run format` | Rimette in ordine la formattazione dei file di `src/` |

Per creare l'app installabile (ogni comando rifà prima il build di `app/index.html`):

| Comando | Cosa crea in `dist/` | Da dove |
|---|---|---|
| `npm run dist:mac` (o `npm run dist`) | `.dmg` per Mac | Mac |
| `npm run dist:win` | `Volante-…-Windows.zip`, versione portatile per Windows 64 bit | Mac, Windows o Linux, senza programmi in più |
| `npm run dist:win:installer` | `Volante-…-Windows-setup.exe`, installatore classico | Windows, oppure Mac o Linux con Wine installato |

**Mac.** Il `.dmg` è `-arm64` per Mac Apple Silicon, `-x64` per Mac Intel. Aprilo e trascina **Volante** in **Applicazioni**. L'app non è firmata con un certificato Apple: al primo avvio fai clic destro sull'icona › **Apri** › **Apri**.

**Windows.** Scompatta lo ZIP in una cartella e apri **Volante.exe**, oppure usa l'installatore. L'app non è firmata: al primo avvio Windows mostra «Windows ha protetto il PC», scegli **Ulteriori informazioni** › **Esegui comunque**. La versione Windows non è ancora stata provata con tastiere MIDI e audio veri. Le registrazioni e i backup vanno nella cartella **Musica\Volante**.

## Uso veloce

1. Collega le tastiere MIDI e apri Volante, poi premi **ACCENDI** (sotto puoi scegliere **IT** o **EN**).
2. In **SUONA DA** scegli quale strumento suona ogni tastiera.
3. Il tasto **?** mostra la mappa delle tastiere: clicca una manopola o un pad e scegli cosa deve fare. C'è posto anche per una terza tastiera qualsiasi.
4. Il tasto **LIVE** apre il pannello del concerto: ci trascini i controlli che ti servono dai quattro strumenti (fino a 16) e li colleghi alle manopole della tastiera.
5. La presa **FX** tra REC e MASTER apre gli effetti.
6. Dalla tastiera del computer: **Z** e **X** cambiano ottava.

La guida completa è in [docs/v2.9/](docs/v2.9/README.md).

## Dove finiscono i dati

- **Suoni, banchi, mappature:** dentro l'app (su Mac `~/Library/Application Support/Volante`, su Windows `%APPDATA%\Volante`) o nel browser. Il pulsante **BACKUP** (in ogni schermata e in quella iniziale) ne fa una copia; **IMPORTA** la ripristina. Fino alla 2.8 l'app si chiamava Volante 3 e teneva i dati in `Volante 3`: passando alla 2.9 fai un backup prima e importalo dopo.
- **Registrazioni (REC):** nella cartella **Musica/Volante** (su Windows `Musica\Volante`).

## Versioni

`Vmaggiore.minore.correzione`: le correzioni alzano l'ultimo numero, le novità quello di mezzo, un cambio completo il primo. Ogni rilascio ha il suo tag (es. `v2.4.0`); per tornare a una versione: `git checkout v2.4.0`. Le novità sono in [CHANGELOG.md](CHANGELOG.md).

## Licenza

Volante è software libero, distribuito con licenza **GNU General Public License versione 3** (GPL v3). Il testo completo è nel file [LICENSE](LICENSE).

In breve, chiunque può:
- usare Volante, anche dal vivo e per lavoro;
- studiarne e modificarne il codice;
- ridistribuirlo, modificato o no.

Chi ridistribuisce Volante, o un programma che ne contiene il codice, deve farlo con la stessa licenza GPL v3, insieme al codice sorgente e citando l'autore. Il software è fornito così com'è, senza garanzie.

Copyright © remvil.
