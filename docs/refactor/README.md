# docs/refactor

Documenti del riordino del codice.

- `PIANO.md`: fase 1 (codice in `src/`, nomi leggibili), fatta e su `main` da V2.8.1.
- `FASE-2.md`: fase 2 (moduli JavaScript, cartelle per funzionalità), issue #18.

Gli strumenti della fase 1 (`rinomina.mjs`, `dipendenze.mjs`, `intestazioni.py`) servivano per gli
script classici, che si vedevano tra loro solo per nome. Con i moduli non servono più: gli `import`
dicono da dove arriva ogni nome, e l'editor sa rinominarlo in tutti i file. Restano nella storia di
git: l'ultimo commit che li contiene è `092860c`.

I manuali e le guide di ogni versione stanno in `docs/v2.7`, `docs/v2.8` e `docs/v2.9`.
