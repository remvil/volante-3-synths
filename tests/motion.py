"""Test di MOTION TRACKING: gesti e manopole (src/modules/motion/), con mani finte al posto
della telecamera.

Uso (dalla cartella del repository):
    python tests/motion.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import mpk  # noqa: E402
import setlist  # noqa: E402

RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


# mano aperta con il palmo verso la telecamera, in altezze dell'immagine, dal polso
OPEN = [(0, 0), (.06, -.02), (.11, -.07), (.14, -.11), (.17, -.15),
        (.05, -.17), (.07, -.24), (.08, -.28), (.09, -.32),
        (.01, -.18), (.015, -.26), (.02, -.31), (.02, -.35),
        (-.03, -.17), (-.035, -.24), (-.04, -.29), (-.04, -.33),
        (-.065, -.14), (-.08, -.2), (-.09, -.23), (-.1, -.26)]


def hand(x, y, pose="open"):
    """Una mano con il polso in (x, y)."""
    pts = list(OPEN)
    if pose in ("index", "middle"):  # la punta del dito tocca il pollice
        pts[4] = (.1, -.22)
        pts[8 if pose == "index" else 12] = (.105, -.225)
    if pose == "middle near index":  # l'indice è ancora più vicino al pollice del medio
        pts[4], pts[8], pts[12] = (.1, -.22), (.115, -.24), (.105, -.25)
    if pose == "middle bent":  # il medio si piega molto per arrivare al pollice
        pts[4], pts[8], pts[12] = (.07, -.16), (.1, -.2), (.065, -.165)
    if pose == "loose fist":  # mano chiusa ma rilassata, misurata su una mano vera
        pts[4] = (.05, -.2)
        pts[8], pts[12], pts[16], pts[20] = (.06, -.17), (.02, -.19), (-.03, -.19), (-.07, -.16)
    if pose == "middle, index up":  # l'indice dritto, le altre dita piegate verso il pollice
        pts[4], pts[12] = (.05, -.2), (.04, -.21)
        pts[16], pts[20] = (-.02, -.215), (-.06, -.2)
    if pose == "index, others closed":
        pts[4], pts[8] = (.1, -.22), (.105, -.225)
        for tip in (12, 16, 20):
            pts[tip] = (pts[tip - 3][0], pts[tip - 3][1] + .06)
    if pose in ("one", "two"):  # il pollice sta sul medio o sull'anulare chiuso
        pts[4] = (.02, -.13)
        for tip in (12, 16, 20) if pose == "one" else (16, 20):
            pts[tip] = (pts[tip - 3][0], pts[tip - 3][1] + .05)
    if pose == "fist":
        pts[4] = (.03, -.13)
        for tip in (8, 12, 16, 20):
            pts[tip] = (pts[tip - 3][0], pts[tip - 3][1] + .06)
    return [{"x": x + a * 9 / 16, "y": y + b, "z": 0} for a, b in pts]


def main() -> int:
    with sync_playwright() as p:
        app = mpk.App(p)
        pg = app.pg

        def frames(*hands_list):
            """Un fotogramma ogni 40 ms, come la telecamera."""
            for hands in hands_list:
                pg.evaluate("h => volante.onHandsFrame(h)", hands)
                pg.wait_for_timeout(40)

        def move(x, y0, y1, pose, steps=8):
            frames(*[[hand(x, y0 + (y1 - y0) * i / steps, pose)] for i in range(steps + 1)])
            frames(*[[hand(x, y1, pose)]] * 6)

        def value(kid):
            return pg.evaluate("k => volante.knobRegistry[k].toN(volante.knobRegistry[k].o.get())", kid)

        def put(kid, n):
            pg.evaluate("""([k, n]) => { const r = volante.knobRegistry[k];
                r.o.set(r.fromN(n)); r.render(); r.o.after && r.o.after(); }""", [kid, n])

        check("c'è un pulsante accanto a ogni DASHBOARD LIVE",
              pg.evaluate("() => [...document.querySelectorAll('.lvtog')]"
                          ".every(b => b.previousElementSibling.matches('.motion-toggle'))"))

        screens = (("MINI", 0, "filt:Taglio:0", "echo:R-ECHO:0"), ("SAMP", 1, "fxF:Taglio:0", "fxE:Mix:0"),
                   ("POLI", 2, "pvcf:Taglio:0", "pvoice:Eco R-ECHO:0"),
                   ("BASS", 3, "bknobs:Taglio:0", "fxStrip:ECO 1 · R-ECHO:0"))
        for name, screen, cutoff, echo in screens:
            pg.evaluate("s => volante.setScreen(s)", screen)
            pg.wait_for_timeout(500)
            for pose, kid, other in (("index", cutoff, echo), ("middle", echo, cutoff)):
                put(kid, .3)
                start, still = value(kid), value(other)
                frames(*[[hand(.5, .7)]] * 3, *[[hand(.5, .7, pose)]] * 4)
                check(f"{name}: unendo le dita {kid} non salta", abs(value(kid) - start) < .02, str(value(kid)))
                move(.5, .7, .52, pose)
                up = value(kid)
                check(f"{name}: la mano su alza {kid}", abs(up - start - .4) < .05, f"{start} → {up}")
                check(f"{name}: {other} resta fermo", value(other) == still)
                move(.5, .52, .61, pose)
                check(f"{name}: la mano giù lo abbassa", value(kid) < up - .1, str(value(kid)))
                frames(*[[hand(.5, .61)]] * 3)
                kept = value(kid)
                move(.5, .61, .45, "open")
                check(f"{name}: aprendo le dita resta dov'è", value(kid) == kept)
                frames([])
                pg.wait_for_timeout(300)
                frames([])

        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(500)
        kid = "filt:Taglio:0"
        put(kid, .5)
        before = value(kid)
        move(.5, 1.1, .99, "index")
        check("sotto la linea i gesti non valgono", value(kid) == before)
        move(.5, .99, 1.1, "open")
        move(.5, .7, .5, "fist")
        check("il pugno non muove niente", value(kid) == before)
        move(.5, .5, .7, "open")
        still = value("echo:R-ECHO:0")
        move(.5, .7, .5, "loose fist")
        check("la mano chiusa rilassata non muove niente",
              value(kid) == before and value("echo:R-ECHO:0") == still)
        move(.5, .5, .7, "open")
        frames(*[[hand(.3, .7, "index"), hand(.7, .7, "middle")]] * 3)
        put("echo:R-ECHO:0", 0)
        frames([], [])
        pg.wait_for_timeout(300)
        frames([], *[[hand(.3, .7, "index"), hand(.7, .7, "middle")]] * 3,
               *[[hand(.3, .6, "index"), hand(.7, .6, "middle")]] * 12)
        check("due mani muovono taglio ed eco insieme",
              value(kid) > before + .1 and value("echo:R-ECHO:0") > .1,
              f"{value(kid)} {value('echo:R-ECHO:0')}")
        echo = "echo:R-ECHO:0"
        frames([])
        pg.wait_for_timeout(300)
        frames([])
        for pose, mine, other in (("middle near index", echo, kid), ("middle bent", echo, kid),
                                  ("middle, index up", echo, kid), ("index, others closed", kid, echo)):
            put(kid, .4)
            put(echo, .4)
            still = value(other)
            frames(*[[hand(.5, .7)]] * 3)
            move(.5, .7, .55, pose)
            check(f"«{pose}» muove solo {mine}", value(mine) > .55 and value(other) == still,
                  f"{value(mine)} {value(other)}")
            frames(*[[hand(.5, .55)]] * 3)
        # il pollice tocca per un attimo l'indice mentre va verso il medio
        put(kid, .4)
        put(echo, .4)
        still = value(kid)
        frames(*[[hand(.5, .7)]] * 3, [hand(.5, .7, "index")])
        move(.5, .7, .55, "middle")
        check("sfiorando l'indice prima del medio si muove l'eco", value(echo) > .5 and value(kid) == still,
              f"{value(echo)} {value(kid)}")
        # programmi e scaletta
        def clear():
            frames([])
            pg.wait_for_timeout(1300)
            frames([])

        def hold(pose, n=18, y=.6):
            frames(*[[hand(.5, y, pose)]] * n)

        def slide(x0, x1, rest=8, steps=5, y=.6):
            frames(*[[hand(x0, y)]] * rest)
            frames(*[[hand(x0 + (x1 - x0) * i / steps, y)] for i in range(1, steps + 1)])

        knobs = lambda: (value(kid), value(echo))  # noqa: E731
        for name, screen in (("MINI", 0), ("SAMP", 1), ("POLI", 2), ("BASS", 3)):
            pg.evaluate("s => volante.setScreen(s)", screen)
            pg.wait_for_timeout(400)
            shown = lambda: pg.evaluate("s => volante.currentProgram(s)", screen)  # noqa: E731, B023
            if screen in (1, 3):  # parte dal secondo, per poter tornare indietro
                clear()
                hold("one")
            clear()
            first = shown()
            hold("one")
            second = shown()
            check(f"{name}: indice alzato = programma dopo", second == first + 1, f"{first} → {second}")
            hold("one", 40)
            check(f"{name}: tenendolo alzato non ne passa altri", shown() == second, str(shown()))
            clear()
            hold("two")
            check(f"{name}: indice e medio alzati = programma prima", shown() == first, str(shown()))
        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(400)
        clear()
        shown = lambda: pg.evaluate("() => volante.currentProgram(0)")  # noqa: E731
        first, still = shown(), knobs()
        hold("one", 7)
        clear()
        check("indice alzato per poco: niente", shown() == first)
        frames(*[[hand(.5, .6, "index, others closed")]] * 5, *[[hand(.5, .6, "one")]] * 15)
        check("aprendo il pizzico non cambia programma", shown() == first)
        clear()
        hold("middle, index up")
        check("medio e pollice uniti con l'indice alzato: non cambia programma", shown() == first)
        clear()
        hold("one", 20, 1.1)
        check("sotto la linea l'indice alzato non vale", shown() == first)
        check("con l'indice alzato le manopole restano ferme", knobs() == still, f"{still} {knobs()}")

        # tre pezzi in scaletta, dalla pagina LIVE
        setlist.live(pg)
        for piece, inst in (("Uno", 2), ("Due", 0), ("Tre", 3)):
            setlist.new_piece(pg, piece, inst)
        name = lambda: pg.inner_text(".slann-name") if pg.query_selector(".slann") else ""  # noqa: E731
        check("la pagina LIVE è aperta", pg.evaluate("() => document.body.classList.contains('liveOn')"))
        clear()
        frames(*[[hand(.2 + .1 * i, .6)] for i in range(7)])
        check("una mano che passa senza fermarsi non fa niente", name() == "", name())
        clear()
        slide(.7, .35)
        check("LIVE: mano aperta verso sinistra = pezzo dopo", "DUE" in name(), name())
        frames(*[[hand(.35, .6)]] * 2)
        slide(.35, .7, rest=2)
        check("la mano che torna indietro non conta", "DUE" in name(), name())
        pg.wait_for_timeout(2300)
        check("dopo 2 secondi si apre lo strumento del pezzo", app.screen() == 0 and name() == "")
        clear()
        slide(.35, .7)
        check("mano aperta verso destra = pezzo prima", "UNO" in name(), name())
        pg.wait_for_timeout(2300)
        clear()

        # l'immagine: si sposta, si ridimensiona, cambia opacità e ricorda tutto
        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(700)
        pg.evaluate("() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}); }")
        pg.click(".motion-toggle")
        box = lambda: pg.query_selector(".motion").bounding_box()  # noqa: E731

        def drag(sel, dx, dy):
            b = pg.query_selector(sel).bounding_box()
            x, y = b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
            pg.mouse.move(x, y)
            pg.mouse.down()
            pg.mouse.move(x + dx / 2, y + dy / 2)
            pg.mouse.move(x + dx, y + dy)
            pg.mouse.up()

        first = box()
        under = pg.evaluate("([x, y]) => document.elementFromPoint(x, y).closest('.motion') === null",
                            [first["x"] + first["width"] / 2, first["y"] + first["height"] / 2])
        check("i clic passano attraverso l'immagine", under)
        drag(".motion-grip", -200, -150)
        b = box()
        check("la maniglia sposta l'immagine",
              abs(b["x"] - first["x"] + 200) < 2 and abs(b["y"] - first["y"] + 150) < 2, str(b))
        drag(".motion-corner", -160, -90)
        check("l'angolo la rimpicciolisce", abs(box()["width"] - b["width"] + 160) < 2, str(box()))
        drag(".motion-grip", 3000, 3000)
        b, size = box(), pg.viewport_size
        check("l'immagine non esce dalla finestra",
              b["x"] + b["width"] <= size["width"] + 1 and b["y"] + b["height"] <= size["height"] + 1, str(b))
        pg.evaluate("""() => { const s = document.querySelector('.motion-opacity'); s.value = 70;
            s.dispatchEvent(new Event('input')); s.dispatchEvent(new Event('change')); }""")
        check("il cursore cambia l'opacità",
              pg.evaluate("() => getComputedStyle(document.querySelector('.motion video')).opacity") == "0.7")
        saved = pg.evaluate("() => JSON.parse(localStorage.getItem('v3motion'))")
        check("posto, grandezza e opacità sono salvati",
              saved["opacity"] == .7 and saved["place"] is not None, str(saved))
        pg.dblclick(".motion-grip")
        check("doppio clic: torna al suo posto", abs(box()["x"] - first["x"]) < 2, str(box()))
        pg.click(".motion-close")
        check("la ✕ chiude l'immagine", pg.query_selector(".motion") is None)
        check("nessun errore JavaScript", not app.errors, "; ".join(app.errors))
        app.close()
    bad = RESULTS.count(False)
    print(f"{'CI SONO PROBLEMI' if bad else 'TUTTO OK'}: {len(RESULTS) - bad} controlli su {len(RESULTS)} passati")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
