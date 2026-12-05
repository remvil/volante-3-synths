# Volante 3

> **Branch `feature/refactor-codice`: versione sperimentale.** Qui il codice è diviso in file leggibili dentro `src/` e `app/index.html` si genera con `npm run build`. Da non unire a `test` o `main` prima del 19/12/2026. Guida: [src/LEGGIMI.md](src/LEGGIMI.md) · Piano e verifiche: [docs/refactor/PIANO.md](docs/refactor/PIANO.md).

Synth per il live in stile anni '70: quattro strumenti in una sola app, tutti suonabili da tastiere MIDI.

- **Volante-3**: synth monofonico a 3 oscillatori, con banchi di suoni e fila di controlli live
- **Drumpad**: 8 pad, 10 programmi, con vista EDIT per costruire i suoni
- **Poli 8**: polifonico a 8 voci, con due pannelli a scelta (STILE V e STILE 800)
- **Basso**: 20 preset e 30 giri dimostrativi

Funziona come app per Mac oppure come semplice pagina HTML aperta in Chrome.

## Autore

Ideato e sviluppato da **remvil** ([github.com/remvil](https://github.com/remvil)) per i live della sua band, con l'aiuto di Claude (Anthropic) per il codice.

## Come è fatto

| Parte | Tecnologia |
|---|---|
| Interfaccia e suoni | HTML, CSS e JavaScript senza librerie esterne. Si scrivono divisi in `src/` e il build li riunisce in un'unica pagina, `app/index.html` |
| Build | Node.js: `scripts/build.mjs`, con esbuild per la versione compatta |
| Motore audio | Web Audio API; il Poli 8 usa un AudioWorklet dedicato a 8 voci |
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
│   └── js/
│       ├── core/            il blocco principale, un file per sezione
│       │                    (stato, audio, tasti, sequencer, interfaccia, drumpad,
│       │                     MIDI, Poli 8, display SL, basso, backup, registratore)
│       └── estensioni/      le aggiunte delle versioni 2.4–2.8 (LIVE, MIDI Learn,
│                            più tastiere, lingua, backup a sezioni…)
├── app/index.html           la pagina generata dal build: non modificarla a mano
├── main.js                  la finestra dell'app Electron (Mac e Windows)
├── scripts/                 build.mjs (crea la pagina), rinomina.mjs (rinomina sicura)
├── tests/smoke.py           test automatico, con tastiere MIDI simulate
├── build/icon.png           icona dell'app
├── docs/v2.8/               manuale e guide per SL 49 e MPK Mini
├── docs/refactor/           piano del riordino del codice e strumenti
├── CHANGELOG.md             cosa cambia in ogni versione
└── LICENSE                  testo della licenza GPL v3
```

La divisione di `src/js` segue ancora la storia del codice (blocco principale più aggiunte per versione). Il passo successivo, descritto in [docs/refactor/PIANO.md](docs/refactor/PIANO.md), è dividerlo per funzionalità: componenti, strumenti, audio, MIDI e dati.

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
| `npm run dist:win` | `Volante-3-…-Windows.zip`, versione portatile per Windows 64 bit | Mac, Windows o Linux, senza programmi in più |
| `npm run dist:win:installer` | `Volante-3-…-Windows-setup.exe`, installatore classico | Windows, oppure Mac o Linux con Wine installato |

**Mac.** Il `.dmg` è `-arm64` per Mac Apple Silicon, `-x64` per Mac Intel. Aprilo e trascina **Volante 3** in **Applicazioni**. L'app non è firmata con un certificato Apple: al primo avvio fai clic destro sull'icona › **Apri** › **Apri**.

**Windows.** Scompatta lo ZIP in una cartella e apri **Volante 3.exe**, oppure usa l'installatore. L'app non è firmata: al primo avvio Windows mostra «Windows ha protetto il PC», scegli **Ulteriori informazioni** › **Esegui comunque**. La versione Windows non è ancora stata provata con tastiere MIDI e audio veri. Le registrazioni e i backup vanno nella cartella **Musica\Volante**.

## Uso veloce

1. Collega le tastiere MIDI e apri Volante 3, poi premi **ACCENDI**.
2. In **SUONA DA** scegli quale strumento suona ogni tastiera.
3. Il tasto **?** mostra la mappa delle tastiere: clicca una manopola o un pad e scegli cosa deve fare. C'è posto anche per una terza tastiera qualsiasi.
4. Il tasto **LIVE** apre il pannello del concerto: ci trascini i controlli che ti servono dai quattro strumenti (fino a 16) e li colleghi alle manopole della tastiera.
5. Dalla tastiera del computer: **Z** e **X** cambiano ottava.

## Dove finiscono i dati

- **Suoni, banchi, mappature:** dentro l'app (su Mac `~/Library/Application Support/Volante 3`, su Windows `%APPDATA%\Volante 3`) o nel browser. Usa **⬇ ESPORTA BACKUP** per averne una copia e **⬆ IMPORTA BACKUP** per ripristinarla.
- **Registrazioni (REC):** nella cartella **Musica/Volante** (su Windows `Musica\Volante`).

## Versioni

`Vmaggiore.minore.correzione`: le correzioni alzano l'ultimo numero, le novità quello di mezzo, un cambio completo il primo. Ogni rilascio ha il suo tag (es. `v2.4.0`); per tornare a una versione: `git checkout v2.4.0`. Le novità sono in [CHANGELOG.md](CHANGELOG.md).

## Licenza

Volante 3 è software libero, distribuito con licenza **GNU General Public License versione 3** (GPL v3). Il testo completo è nel file [LICENSE](LICENSE).

In breve, chiunque può:
- usare Volante 3, anche dal vivo e per lavoro;
- studiarne e modificarne il codice;
- ridistribuirlo, modificato o no.

Chi ridistribuisce Volante 3, o un programma che ne contiene il codice, deve farlo con la stessa licenza GPL v3, insieme al codice sorgente e citando l'autore. Il software è fornito così com'è, senza garanzie.

Copyright © remvil.
