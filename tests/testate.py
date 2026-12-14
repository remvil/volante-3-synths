"""Test delle testate dei quattro strumenti.

VOLANTE-MINI, -SAMP, -POLI, -BASS; i pulsanti per cambiare strumento tutti larghi uguali;
su MINI ◀ ▶ cambiano suono e il clic sul display apre il menu dei suoni, come su POLI.

Uso (dalla cartella del repository):
    python tests/testate.py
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


TOP = {0: "header", 1: "#padScreen .ptop", 2: "#ytop", 3: "#btop"}


def main() -> int:
    with sync_playwright() as p:
        app = mpk.App(p)
        pg = app.pg
        for s, (want, nav) in enumerate((("VOLANTE-MINI", "MINI"), ("VOLANTE-SAMP", "SAMP"),
                                         ("VOLANTE-POLI", "POLI"), ("VOLANTE-BASS", "BASS"))):
            pg.evaluate(f"() => volante.setScreen({s})")
            pg.wait_for_timeout(200)
            top = TOP[s]
            title = pg.inner_text(f"{top} .brand b, {top} .pbrand b").replace("\n", "")
            check(f"testata {want}", title == want, title)
            btns = pg.evaluate(f"""() => [...document.querySelectorAll('{top} .scrseg button')]
                .map((b) => [b.textContent, Math.round(b.getBoundingClientRect().width)])""")
            names = [b[0] for b in btns]
            check(f"{want}: pulsanti MINI SAMP POLI BASS", names == ["MINI", "SAMP", "POLI", "BASS"], str(names))
            after = pg.evaluate(f"""() => {{ const s = document.querySelector('{top} .scrseg');
                const a = s.nextElementSibling, b = a && a.nextElementSibling;
                return [a && a.textContent, !!b && b.classList.contains('pnbtn')] }}""")
            check(f"{want}: LIVE staccato, poi il post-it", after == ["LIVE", True], str(after))
            check(f"{want}: pulsanti larghi uguali", len({b[1] for b in btns}) == 1, str(btns))
            on = pg.inner_text(f"{top} .scrseg button.on")
            check(f"{want}: acceso {nav}", on == nav, on)

        # MINI: ◀ ▶ e menu dei suoni
        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(200)
        # il suono attuale: quello acceso nei SUONI del pannello
        cur = lambda: pg.evaluate("() => +document.querySelector('#mSlots .on').dataset.pi")  # noqa: E731
        c0 = cur()
        pg.click("#sNext")
        check("MINI: ▶ passa al suono dopo", cur() == c0 + 1, f"{c0} → {cur()}")
        pg.click("#sPrev")
        pg.click("#sPrev")
        check("MINI: ◀ torna indietro", cur() == c0 - 1, f"{c0} → {cur()}")
        pg.click("#sDisp")
        pg.wait_for_timeout(150)
        check("MINI: clic sul display apre il menu dei suoni", pg.is_visible(".progdd.show"))
        banks = pg.evaluate("() => document.querySelectorAll('.progdd .pdbk button').length")
        items = pg.evaluate("() => document.querySelectorAll('.progdd .pdit').length")
        check("MINI: 5 banchi da 8 suoni", banks == 5 and items == 8, f"{banks} banchi, {items} suoni")
        pg.click(".progdd .pdbk button[data-b='4']")
        pg.click(".progdd .pdit[data-i='35']")
        pg.wait_for_timeout(150)
        check("MINI: scelto il banco 5, suono 4", cur() == 35, str(cur()))
        check("MINI: il menu si chiude", not pg.is_visible(".progdd.show"))
        pg.focus("#sDisp")
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(150)
        check("MINI: il display si apre anche con Invio", pg.is_visible(".progdd.show"))
        check("nessun errore JavaScript", not app.errors, "; ".join(app.errors))
        app.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
