# Piano: codice più leggibile (branch `feature/refactor-codice`)

## Regole del branch

- Questo branch è una versione a parte. **Non si unisce né a `test` né a `main` almeno fino al 19/12/2026**: prima va provato a lungo, per vedere quanto è stabile e quanto pesa.
- `main` resta la versione per i concerti.
- Il branch parte da `main` alla V2.8.0 del 05/12/2026 (commit `a4ee472`). Le novità che arrivano su `main` dopo quella data vanno riportate nei file di `src/` (vedi «Riallineare con main»).
- Un passo per commit. Ogni passo deve superare `npm test` prima del commit.

## Stato

| Passo | Stato | Verifica |
|---|---|---|
| 0. Test automatico (`tests/smoke.py`) | fatto | Accende, suona, sequencer, manopole e forme d'onda in ogni strumento, volume master, campione caricato su un pad, due tastiere MIDI simulate (note, CC, pitch bend, LEARN, display SL MkIII). Confronta con un'altra versione localStorage, IndexedDB e messaggi mandati alla SL, e prova il caricamento incrociato dei dati. Verificato che si accorge di errori inseriti apposta (chiave di salvataggio, una lettera sul display SL) |
| 1. Sorgenti in `src/` e build (`scripts/build.mjs`) | fatto | `app/index.html` ricostruito identico byte per byte alla V2.8.0 |
| 2. Formattazione con Prettier | fatto | Stesso albero sintattico per tutti i 16 script, schermate identiche |
| 3. Strumento di rinomina sicura (`scripts/rinomina.mjs`) e serie 1 (72 nomi) | fatto | Andata e ritorno con lo stesso albero sintattico, dati salvati identici, schermate identiche |
| 4. Serie 2 (114 nomi: drumpad, Poli 8, basso) | fatto | Come la serie 1 |
| 5. Intestazioni in italiano su ogni file e guida `src/LEGGIMI.md` | fatto | Solo commenti: albero sintattico invariato |
| 6. Serie 3 (69 nomi: MIDI, LEARN, display SL MkII e MkIII, registratore) | fatto | Andata e ritorno, test con MIDI simulato, dati e messaggi SL identici a main, schermate identiche |
| 7. Build compatto (`npm run build:min`, usato dai comandi dist) | fatto | Test completo contro main, schermate identiche, Poli 8 con lo stesso livello d'uscita |
| 10. Solo SL MkIII: tolto il supporto MkII, codice della SL in `core/10-display-sl-mk3.js`, display automatico (niente pulsante DISPLAY SL), riscrittura ogni 3 s; file core rinumerati (basso 11, backup 12, registratore 13); `tests/sl.py` | fatto | 10 controlli con SL simulata; confronto con main: unica differenza la voce `v3sl` e i messaggi in più per la riscrittura. **Da provare sulla SL vera:** che il display compaia dopo aver premuto InControl |
| 9. MPK Mini: manopole 7 e 8 (CC 76–77) collegabili, niente parametri nascosti sui posti liberi della fila; `tests/mpk.py` | fatto | 25 controlli con MPK Mini 3 simulata; 49SL invariata; confronto con main identico |
| 8. Comandi `dist:mac`, `dist:win` (ZIP portatile), `dist:win:installer` | fatto | ZIP Windows creato qui; installatore non verificato (Wine si blocca in questo ambiente); mai provato su un PC Windows |

### Fase 2: moduli e cartelle per funzionalità (prossima)

Oggi la divisione segue la storia del file: blocco principale più estensioni per versione. Solo 31 funzioni su 324 hanno un commento proprio, e alcuni file sono lunghi (Poli 8 1.432 righe, drumpad 1.319, interfaccia 1.040). La fase 2:

- passa ai moduli JavaScript (`import` / `export`): ogni file dichiara cosa usa; esbuild li riunisce comunque in una sola pagina;
- divide per funzionalità: `componenti/` (manopola, selettore, ruota, fader, tastiera a schermo), `strumenti/` (synth, poli8, basso, drumpad), `audio/` (catena audio, voci, worklet), `midi/` (ingresso, learn, display SL), `dati/` (salvataggio, backup), `interfaccia/` (schermate, LIVE, lingua);
- mette un commento su ogni funzione (cosa fa, parametri, cosa restituisce);
- riunisce le funzioni che più file sostituiscono (`onMidi`, `setScreen` e altre) in un solo punto.

Cambia il funzionamento interno, non solo i nomi: si fa un componente alla volta, con `npm test` dopo ogni passo e una prova con le tastiere a ogni tappa.

**Stato (5 dic):**

| Passo | Stato | Verifica |
|---|---|---|
| 2.0 Build dei moduli (`<!-- @module -->` con esbuild), `src/moduli/ponte.js`, rinomina e intestazioni che capiscono i moduli | fatto | Rinomina provata attraverso un modulo e il ponte |
| 2.1 Manopola → `moduli/componenti/manopola.js` | fatto | `npm test` (scenario e MPK), confronto con main, schermate identiche, versione compatta |
| 2.2 Selettore (`seg`), ruote (`wheel`), fader del master → `componenti/` | da fare | |
| 2.3 Utilità comuni (`clamp`, formati, `$`) → `componenti/` o `utili/` | da fare | |
| 2.4 Salvataggio e backup → `dati/` | da fare | |
| 2.5 Ingresso MIDI: una sola catena al posto delle 5 funzioni che avvolgono `onMidi` → `midi/` | da fare | Serve prova con 49SL e MPK vere |
| 2.6 Strumenti, uno alla volta: basso, drumpad, Poli 8, synth → `strumenti/` | da fare | Prova d'ascolto per ognuno |
| 2.7 Estensioni rimaste → nei moduli giusti; via `ponte.js` | da fare | |

L'ordine va dal più semplice e meno rischioso (componenti senza stato) al più delicato (MIDI e strumenti).

### Fase 3: bassa urgenza

TypeScript, un file alla volta partendo dai componenti; valutare librerie o framework esterni, forse in un progetto separato.

## Peso

Misure in Chrome senza finestra, 8 avvii per versione:

| | V2.8.0 (main) | Questo branch |
|---|---|---|
| Dimensione di `app/index.html` | 1.033 KB | 1.186 KB (+15%: spazi, commenti, nomi lunghi) |
| Avvio (mediana) | 1,5–1,8 s | 1,4–1,5 s, nel rumore della misura |
| Memoria JavaScript | 10,0 MB | 10,0 MB |

Il peso vero dell'app sono i caratteri (117 KB) e i campioni incorporati (571 KB), non il codice.

## Come si verifica

Automatica:

```
pip install playwright && python -m playwright install chromium
npm test
python tests/smoke.py --confronta /percorso/di/main/app/index.html
```

Manuale, prima di qualunque merge:

- [ ] Synth: nota, glide, filtro, LFO, banchi e programmi, spostare e copiare programmi
- [ ] Poli 8: accordi, UNISONO, HOLD, STILE 5 e STILE 800
- [ ] Sequencer e arpeggiatore: play, step, BPM, TAP
- [ ] Drumpad: caricamento file, pad, EDIT, effetti e scene
- [ ] Basso: preset, giri dimostrativi
- [ ] MIDI con le tastiere vere: 49SL e MPK Mini, SUONA DA, LEARN dalla fila, pad MPK come pulsanti, registro MIDI (il test usa tastiere simulate)
- [ ] Display SL MkIII: nomi e luci dei tasti
- [ ] LIVE: trascinamento dei controlli, salvataggio del pannello
- [ ] BACKUP e IMPORTA: anche un file di backup fatto con main
- [ ] Suoni e impostazioni salvati con main che si aprono qui senza perdite
- [ ] REC: la registrazione contiene l'audio atteso
- [ ] Versione Mac (`npm start`, `npm run dist`) e versione nel browser

## Riallineare con main

Su `main` si continua a modificare `app/index.html` direttamente. Qui invece `app/index.html` è generato: un merge di `main` dentro questo branch darebbe conflitti su tutto il file. Il modo sicuro è riportare le modifiche a mano:

1. Guardare cosa è cambiato su main: `git diff a4ee472 origin/main -- app/index.html`.
2. Trovare il punto corrispondente in `src/` (le intestazioni e `src/LEGGIMI.md` aiutano). Ricordarsi che qui alcuni nomi sono diversi: le tabelle in `docs/refactor/nomi-serie-*.json` dicono il nome nuovo di ogni nome vecchio.
3. Applicare la modifica, poi `npm run build && npm test`.
4. Aggiornare in questo file il commit di partenza.

Se le modifiche su main sono molte, conviene un'altra strada: ripartire da main e rifare i passi 1–5. Sono automatici, ma dopo vanno rifatti a mano anche i passi successivi (MPK, moduli, solo SL MkIII), che non sono in questa ricetta:

```
git checkout -b feature/refactor-codice-2 origin/main
git checkout feature/refactor-codice -- scripts tests docs/refactor package.json package-lock.json .prettierrc.json .prettierignore src/LEGGIMI.md
npm install
python docs/refactor/strumenti/estrai.py app/index.html src
npm run format
node scripts/rinomina.mjs --mappa docs/refactor/nomi-serie-1.json
node scripts/rinomina.mjs --mappa docs/refactor/nomi-serie-2.json
node scripts/rinomina.mjs --mappa docs/refactor/nomi-serie-3.json
node docs/refactor/strumenti/dipendenze.mjs
python docs/refactor/strumenti/intestazioni.py
npm run format && npm run build && npm test
```

Se main ha introdotto un nome nuovo uguale a uno dei nomi delle mappe, `rinomina.mjs` si ferma e lo dice. Un'estensione nuova si chiamerà `NN-nuova-estensione.js`: va rinominata a mano e descritta in `intestazioni.py`.
