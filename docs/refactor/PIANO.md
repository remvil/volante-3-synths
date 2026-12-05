# Piano: codice più leggibile (branch `refactor/leggibilita`)

## Regole del branch

- `main` resta la versione per i concerti. Il branch non si unisce a `main` finché non è verificato, sia con il test automatico sia con una prova d'ascolto.
- Il branch va riallineato con `main` a ogni rilascio (merge di `main` dentro il branch, non rebase), così le correzioni fatte su `main` arrivano anche qui.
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
