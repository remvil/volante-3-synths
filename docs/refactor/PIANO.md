# Piano: codice più leggibile (branch `feature/refactor-codice`)

## Regole del branch

- Questo branch è una versione a parte. **Non si unisce né a `test` né a `main` almeno fino al 19/12/2026**: prima va provato a lungo, per vedere quanto è stabile e quanto pesa.
- `main` resta la versione per i concerti.
- Il branch parte da `main` alla V2.8.0 del 05/12/2026. Le novità che arrivano su `main` dopo quella data vanno riportate a mano nei file di `src/` (vedi «Riallineare con main» in fondo).
- Un passo per commit. Ogni passo deve superare il test di fumo prima del commit.
- Il file `app/index.html` cambia spesso su `main`: più il branch resta fermo, più i conflitti saranno difficili. Per questo i primi passi sono quelli che toccano meno codice.

## Passi

0. **Base e test** — fatto: `tests/smoke.py` apre la pagina in Chrome e segnala errori JavaScript ed elementi mancanti.
1. **Campioni fuori dall'HTML** — il blocco base64 da circa 570 KB passa in `assets/`. Nessun cambiamento di comportamento.
2. **CSS in un file** — lo stile esce da `index.html` e va in `css/`.
3. **JavaScript in moduli ES** — un file per area (audio, sequencer, MIDI, drumpad, interfaccia, LIVE). Senza rinominare nulla.
4. **Nomi comprensibili** — una sezione per commit, con verifica dopo ogni commit.
5. **Build** (facoltativo) — Vite per generare `app/index.html` da `src/`, con TypeScript introdotto file per file.

## Come si verifica

Automatica:

```
pip install playwright && python -m playwright install chromium
python tests/smoke.py
```

Manuale, prima di unire a `main`:

- [ ] Synth: nota, glide, filtro, LFO, banchi e programmi
- [ ] Poli 8: accordi, UNISONO, HOLD, STILE 5 e STILE 800
- [ ] Sequencer e arpeggiatore: play, step, BPM, TAP
- [ ] Drumpad: caricamento file, pad, EDIT, effetti
- [ ] MIDI: tastiera SL 49 e MPK Mini, MIDI Learn, mappatura, registro MIDI
- [ ] LIVE: trascinamento dei controlli, salvataggio del pannello
- [ ] BACKUP: esporta e importa, anche un file vecchio
- [ ] REC: la registrazione contiene l'audio atteso
- [ ] Versione Mac (`npm start`) e versione nel browser (Chrome)
