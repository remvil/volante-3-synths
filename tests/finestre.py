"""Test dei pannelli che si staccano dalla finestra principale (src/modules/ui/detach.js).

Registro MIDI, ONDA ed EFFETTI: si aprono dentro la finestra principale; il tasto in alto a destra,
accanto alla ✕ che chiude, li sposta in una finestra loro; lo stesso tasto (o chiudere quella
finestra) li rimette al loro posto.

Uso (dalla cartella del repository):
    python tests/finestre.py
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
        visible_in = lambda page: page.evaluate(  # noqa: E731
            "() => { const b = document.getElementById('midiLog'); return !!b && b.style.display !== 'none'; }")

        # 1. all'inizio il registro si apre dentro la finestra principale
        pg.evaluate("() => volante.vMidiLog ? volante.vMidiLog.open() : null")
        if not visible_in(pg):
            pg.click(".brand small")
        pg.wait_for_timeout(150)
        check("il registro si apre nella finestra principale", visible_in(pg))
        btn = pg.query_selector("#midiLog .lg-h .vdetach")
        check("in alto a destra: il tasto per staccarlo e poi la ✕ che chiude",
              btn is not None and pg.evaluate(
                  "(b) => b.nextElementSibling && b.nextElementSibling.id === 'lgX'"
                  " && b.nextElementSibling === b.parentNode.lastElementChild"
                  " && b.nextElementSibling.title === 'Chiudi'", btn))
        check("il tasto spiega cosa fa", btn is not None and btn.get_attribute("title") == "Stacca in una finestra")

        # 2. staccato: il registro passa in una finestra sua e continua a ricevere
        with pg.context.expect_page() as info:
            btn.click()
        win = info.value
        win.wait_for_load_state()
        pg.wait_for_timeout(200)
        check("si apre una finestra con il registro", win.query_selector("#midiLog") is not None)
        check("nella finestra principale non c'è più", pg.query_selector("#midiLog") is None)
        check("la finestra ha il titolo del registro", win.title() == "Registro MIDI · Volante", win.title())
        box = win.evaluate("() => { const r = document.getElementById('midiLog').getBoundingClientRect();"
                           " return [r.width, r.height, innerWidth, innerHeight]; }")
        check("il registro riempie la finestra", abs(box[0] - box[2]) < 2 and abs(box[1] - box[3]) < 2, str(box))
        app.midi([0xB0, 21, 77])
        pg.wait_for_timeout(150)
        rows = win.inner_text("#midiLog .lg-rows")
        check("i messaggi MIDI arrivano nel registro staccato", "CC 21 = 77" in rows, rows[:200])
        pg.evaluate("() => { window.__keys = []; addEventListener('keydown', (e) => __keys.push(e.key)); }")
        win.keyboard.press("z")
        check("i tasti premuti nella finestra staccata arrivano alla pagina principale",
              pg.evaluate("() => __keys") == ["z"], str(pg.evaluate("() => __keys")))
        win.click("#lgClr")
        check("CANCELLA funziona nella finestra staccata", "CC 21" not in win.inner_text("#midiLog .lg-rows"))

        # 3. lo stesso tasto lo rimette nella finestra principale, aperto
        win.click("#midiLog .vdetach")
        pg.wait_for_timeout(300)
        check("il tasto lo rimette nella finestra principale", visible_in(pg))
        check("e la finestra staccata si chiude", win.is_closed())
        saved = pg.evaluate("() => JSON.parse(localStorage.getItem('v3detach') || '{}')")
        check("dimensione e posizione della finestra restano salvate",
              "midilog" in saved and saved["midilog"]["w"] > 0, str(saved))

        # 4. chiudere la finestra staccata = chiudere il registro
        with pg.context.expect_page() as info:
            pg.click("#midiLog .vdetach")
        win = info.value
        win.wait_for_load_state()
        win.close()
        pg.wait_for_timeout(300)
        check("chiusa la finestra, il registro torna nella pagina principale chiuso",
              pg.query_selector("#midiLog") is not None and not visible_in(pg))

        # 5. CHIUDI dentro la finestra staccata: chiude finestra e registro
        pg.evaluate("() => document.querySelector('.brand small').click()")
        pg.wait_for_timeout(150)
        with pg.context.expect_page() as info:
            pg.click("#midiLog .vdetach")
        win = info.value
        win.wait_for_load_state()
        win.click("#lgX")
        pg.wait_for_timeout(300)
        check("CHIUDI nella finestra staccata chiude la finestra", win.is_closed())
        check("e il registro resta chiuso nella pagina principale", not visible_in(pg))
        check("il registro si riapre nella finestra principale",
              pg.evaluate("() => { document.querySelector('.brand small').click();"
                          " return document.getElementById('midiLog').style.display; }") == "flex")

        # 6. ONDA: si stacca, disegna nella sua finestra e si allarga con la finestra
        pg.click("#lgWave")
        pg.wait_for_timeout(200)
        check("ONDA si apre nella finestra principale", pg.evaluate(
            "() => document.getElementById('waveBox').style.display") == "block")
        with pg.context.expect_page() as info:
            pg.click("#waveBox .vdetach")
        win = info.value
        win.wait_for_load_state()
        win.set_viewport_size({"width": 900, "height": 500})
        pg.wait_for_timeout(400)
        cv = win.evaluate("() => { const c = document.querySelector('#waveBox canvas');"
                          " return [c.width / devicePixelRatio, c.height / devicePixelRatio]; }")
        check("l'onda staccata si allarga con la finestra", cv[0] > 850 and cv[1] > 400, str(cv))
        win.click("#wvX")
        pg.wait_for_timeout(300)
        check("la ✕ dell'onda staccata chiude finestra e onda", win.is_closed() and pg.evaluate(
            "() => document.getElementById('waveBox').style.display") == "none")

        # 7. EFFETTI: si stacca, le manopole funzionano e i misuratori si muovono anche lì
        pg.evaluate("() => volante.vFx.open('recho')")
        pg.wait_for_timeout(200)
        check("EFFETTI ha il tasto per staccarlo e la ✕ in alto a destra", pg.evaluate(
            "() => { const c = document.getElementById('fxClose');"
            " return c === c.parentNode.lastElementChild && c.previousElementSibling.classList.contains('vdetach'); }"))
        with pg.context.expect_page() as info:
            pg.click("#fxWin .vdetach")
        win = info.value
        win.wait_for_load_state()
        win.set_viewport_size({"width": 1280, "height": 820})
        pg.wait_for_timeout(300)
        check("EFFETTI si apre in una finestra sua", win.query_selector("#fxWin.show") is not None
              and pg.query_selector("#fxWin") is None)
        before = pg.evaluate("() => volante.vFx.shared().rEcho")
        kn = win.query_selector("#fxWin .fxp.show .fx-kn")
        bb = kn.bounding_box()
        win.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] + bb["height"] / 2)
        win.mouse.down()
        win.mouse.move(bb["x"] + bb["width"] / 2, bb["y"] - 60, steps=6)
        win.mouse.up()
        after = pg.evaluate("() => volante.vFx.shared().rEcho")
        check("una manopola di R-ECHO girata nella finestra staccata cambia l'effetto", after != before)
        frames = win.evaluate("() => new Promise((r) => { let n = 0; const f = () => (++n < 10 ? requestAnimationFrame(f) : r(n));"
                              " requestAnimationFrame(f); })")
        check("la finestra staccata disegna", frames == 10)
        # Esc chiude la finestra mentre il tasto è ancora premuto: lo mando dalla pagina
        win.evaluate("() => setTimeout(() => dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })), 0)")
        pg.wait_for_timeout(300)
        check("Esc nella finestra staccata chiude EFFETTI e la finestra",
              win.is_closed() and pg.query_selector("#fxWin.show") is None and pg.query_selector("#fxWin") is not None)
        pg.evaluate("() => volante.vFx.open('drum')")
        pg.wait_for_timeout(200)
        check("EFFETTI si riapre nella finestra principale", pg.query_selector("#fxWin.show") is not None)
        check("nessun errore JavaScript", not app.errors, "; ".join(app.errors))
        app.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
