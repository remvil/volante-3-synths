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
| Interfaccia e suoni | Sorgenti in `src/` (HTML, CSS, JavaScript senza librerie esterne), riuniti in `app/index.html` da `npm run build` |
| Motore audio | Web Audio API; il Poli 8 usa un AudioWorklet dedicato a 8 voci |
| Tastiere | Web MIDI con SysEx: più tastiere insieme, ognuna assegnata a uno strumento, mappatura col learn |
| Memoria | Suoni, banchi e mappature salvati in locale (localStorage e IndexedDB), con backup esportabile |
| App per Mac | Electron: permessi MIDI automatici, schermo sempre acceso, registrazioni in Musica/Volante |
| Lingue | Italiano e inglese |

## Struttura

| Percorso | Cosa contiene |
|---|---|
| `src/` | Il codice da modificare, diviso per argomento (vedi `src/LEGGIMI.md`) |
| `scripts/` | `build.mjs` crea `app/index.html`; `rinomina.mjs` rinomina in sicurezza |
| `tests/` | Test automatico (`npm test`) |
| `app/index.html` | La pagina generata dal build: non modificarla a mano |
| `main.js` | La finestra dell'app Electron |
| `package.json` | Nome, versione e comandi |
| `build/icon.png` | Icona dell'app |
| `docs/v2.8/` | Manuale e guide per SL 49 e MPK Mini |
| `CHANGELOG.md` | Cosa cambia in ogni versione |

## Installazione

### Nel browser (senza installare niente)

Apri `app/index.html` con **Google Chrome**, consenti l'accesso ai dispositivi MIDI e premi **ACCENDI**.

### App per Mac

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

Per creare l'app installabile (ogni comando rifà prima il build di `app/index.html`):

| Comando | Cosa crea in `dist/` | Da dove |
|---|---|---|
| `npm run dist:mac` (o `npm run dist`) | `.dmg` per Mac | Mac |
| `npm run dist:win` | `Volante-3-…-Windows.zip`, versione portatile per Windows 64 bit | Mac, Windows o Linux, senza programmi in più |
| `npm run dist:win:installer` | `Volante-3-…-Windows-setup.exe`, installatore classico | Windows, oppure Mac o Linux con Wine installato |

**Mac.** Il `.dmg` è `-arm64` per Mac Apple Silicon, `-x64` per Mac Intel. Aprilo e trascina **Volante 3** in **Applicazioni**. L'app non è firmata con un certificato Apple: al primo avvio fai clic destro sull'icona › **Apri** › **Apri**.

**Windows.** Scompatta lo ZIP in una cartella e apri **Volante 3.exe**, oppure usa l'installatore. L'app non è firmata: al primo avvio Windows mostra «Windows ha protetto il PC», scegli **Ulteriori informazioni** › **Esegui comunque**. La versione Windows non è ancora stata provata con tastiere MIDI e audio veri. Le registrazioni e i backup vanno nella cartella **Musica\\Volante**.

## Uso veloce

1. Collega le tastiere MIDI e apri Volante 3, poi premi **ACCENDI**.
2. In **SUONA DA** scegli quale strumento suona ogni tastiera.
3. Il tasto **?** mostra la mappa delle tastiere: clicca una manopola o un pad e scegli cosa deve fare. C'è posto anche per una terza tastiera qualsiasi.
4. Il tasto **LIVE** apre il pannello del concerto: ci trascini i controlli che ti servono dai quattro strumenti (fino a 16) e li colleghi alle manopole della tastiera.
5. Dalla tastiera del computer: **Z** e **X** cambiano ottava.

## Dove finiscono i dati

- **Suoni, banchi, mappature:** dentro l'app (su Mac `~/Library/Application Support/Volante 3`, su Windows `%APPDATA%\\Volante 3`) o nel browser. Usa **⬇ ESPORTA BACKUP** per averne una copia e **⬆ IMPORTA BACKUP** per ripristinarla.
- **Registrazioni (REC):** in **Musica/Volante**.

## Versioni

`Vmaggiore.minore.correzione`: le correzioni alzano l'ultimo numero, le novità quello di mezzo, un cambio completo il primo. Ogni rilascio ha il suo tag (es. `v2.4.0`); per tornare a una versione: `git checkout v2.4.0`. Le novità sono in [CHANGELOG.md](CHANGELOG.md).

## Licenza

GNU GPL v3, vedi [LICENSE](LICENSE).
