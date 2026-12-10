# Piano: codice più leggibile (branch `feature/refactor-codice`)

## Regole del branch

- **Aggiornamento del 06/12/2026:** provato da remvil sulla 49SL e portato su `main` come **V2.8.1** (anticipato rispetto al 19/12). Da qui il codice si modifica sempre in `src/` e `app/index.html` si genera con `npm run build`.
- Prima del merge: il branch partiva da `main` alla V2.8.0 del 05/12/2026 (commit `a4ee472`); le novità arrivate su `main` dopo quella data sono state riportate nei file di `src/`.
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

### Fase 2: moduli e cartelle per funzionalità

Fatta nel ramo `refactor-fase-2` (issue #18): tutto il codice è in moduli JavaScript divisi per
funzionalità, senza variabili globali. Conclusa (issue #18); quello che resta da sistemare è nella sezione «Debito» degli `AGENTS.md` di `src/modules/`.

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

Non serve più: il refactor della fase 1 è già su `main` (V2.8.1), che parte da `src/`. Si lavora su un ramo che nasce da `development`.
