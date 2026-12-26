"""Test degli interruttori sui tasti: ogni strumento ha i suoi collegamenti
(src/modules/midi/switch-links.js).

Uso (dalla cartella del repository):
    python tests/switches.py
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import mpk  # noqa: E402

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


def switches(p):
    # un collegamento salvato con il formato vecchio (solo il tasto): SAW dell'oscillatore A del POLI
    app = mpk.App(p, {
        "v3route": json.dumps({"G": "SL"}),
        "v3tg": json.dumps({"c16:60": "tg:polyScreen:poA:1"}),
        "v3slt": json.dumps({"b": [None] * 8 + ["c16:60"], "p": []}),
    })
    pg = app.pg
    links = lambda: pg.evaluate("() => JSON.parse(localStorage.getItem('v3tg') || '{}')")  # noqa: E731
    saw = lambda: pg.evaluate("() => document.querySelector('#poA button').classList.contains('on')")  # noqa: E731
    cell = lambda scr: pg.evaluate(  # noqa: E731
        "s => [...document.querySelectorAll('.slx [data-t=\"b8\"]')]"
        ".find(c => !!c.closest('#polyScreen') === (s === 2)).textContent", scr)

    def press():
        app.midi([0xBF, 60, 127], port="sl")
        pg.wait_for_timeout(300)

    pg.evaluate("() => volante.setScreen(2)")
    pg.wait_for_timeout(900)
    before = saw()
    press()
    check("sul POLI il tasto preme il suo interruttore", saw() != before)
    check("sul POLI il posto ha il nome dell'interruttore", cell(2) == "A SAW", cell(2))

    pg.evaluate("() => volante.setScreen(0)")
    pg.wait_for_timeout(900)
    before = saw()
    press()
    check("sul MINI lo stesso tasto non tocca il POLI", saw() == before)
    check("sul MINI il posto è libero", cell(0) == "", cell(0))
    # LEARN sul MINI: lo stesso tasto collegato a HOLD non toglie il SAW al POLI
    pg.click("#midiS")
    pg.wait_for_timeout(200)
    pg.click("#hold")
    press()
    pg.click("#midiS")
    pg.wait_for_timeout(300)
    check("lo stesso tasto tiene un collegamento per strumento (quello vecchio va al POLI)",
          links() == {"2|c16:60": "tg:polyScreen:poA:1", "0|c16:60": "tg:hold"}, str(links()))
    check("sul MINI il posto ha il nome del suo interruttore", cell(0) == "HOLD", cell(0))
    hold = lambda: pg.evaluate("() => document.querySelector('#hold').classList.contains('on')")  # noqa: E731
    before, held = saw(), hold()
    press()
    check("sul MINI il tasto preme HOLD e non il SAW del POLI", hold() != held and saw() == before)
    check("nessun errore JavaScript", not app.errors, "; ".join(app.errors))
    app.close()


def main():
    with sync_playwright() as p:
        switches(p)
    ok = sum(RESULTS)
    print(f"{'TUTTO OK' if ok == len(RESULTS) else 'CI SONO PROBLEMI'}: {ok} controlli su {len(RESULTS)} passati")
    return 0 if ok == len(RESULTS) else 1


if __name__ == "__main__":
    sys.exit(main())
