"""Test dell'aftertouch nel registro MIDI (src/modules/midi/aftertouch-log.js).

Usa i valori mandati da una SL MkIII 49 vera con quattro zone attive: ogni valore arriva quattro
volte, sui canali 1–4. Nel registro ci deve essere una riga sola per pressione.

Uso (dalla cartella del repository):
    python tests/aftertouch.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import mpk  # noqa: E402

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


def main() -> int:
    with sync_playwright() as p:
        app = mpk.App(p)
        pg = app.pg
        pg.click(".brand small")

        def press(values, channels=(1, 2, 3, 4)):
            for v in values:
                for ch in channels:
                    app.midi([0xD0 | (ch - 1), v])

        def rows():
            return [r for r in pg.inner_text("#midiLog .lg-rows").split("\n") if "AFTERTOUCH" in r]

        app.midi([0x92, 76, 106])
        press([22, 103, 127])
        r = rows()
        check("mentre premi: una riga sola con il valore e i canali",
              len(r) == 1 and "AFTERTOUCH 127 · max 127 (canali 1–4)" in r[0], str(r))
        press([93, 15, 4, 0])
        app.midi([0x82, 76, 0])
        r = rows()
        check("al rilascio la stessa riga torna a 0 e ricorda il massimo",
              len(r) == 1 and "AFTERTOUCH 0 · max 127 (canali 1–4)" in r[0], str(r))
        text = pg.inner_text("#midiLog .lg-rows")
        check("nota e nota off restano nel registro", "NOTA 76" in text and "NOTA OFF 76" in text, text[:300])

        press([40], channels=(3,))
        r = rows()
        check("una nuova pressione apre una riga nuova, con un canale solo",
              len(r) == 2 and "AFTERTOUCH 40 · max 40 (canale 3)" in r[0], str(r))
        press([50], channels=(1,))
        check("canali non vicini", "(canali 1, 3)" in rows()[0], str(rows()))

        pg.click("#lgClr")
        press([60], channels=(3,))
        check("dopo CANCELLA la pressione in corso ricompare", len(rows()) == 1, str(rows()))

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
