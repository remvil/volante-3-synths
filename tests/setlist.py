#!/usr/bin/env python3
"""Pagina LIVE a scalette: pezzi, ordine, blocco, post-it sugli strumenti, trascinamento e salvataggio.

Con SHOTS=<cartella> salva anche delle foto delle schermate.
"""
import os
import sys

from playwright.sync_api import sync_playwright

import mpk
import sl
from mpk import check

SHOTS = os.environ.get("SHOTS")
# il LIVE e il post-it della testata di ogni strumento
HEAD = ("header", "#padScreen", "#polyScreen", "#bassScreen")
LIVE = tuple(f"{h} .lvnav" for h in HEAD)
POSTIT = tuple(f"{h} .pnbtn" for h in HEAD)
DATA = "() => JSON.parse(localStorage.getItem('v3setlist'))"


def shot(pg, name):
    if SHOTS:
        pg.screenshot(path=f"{SHOTS}/{name}.png")


def centre(pg, sel):
    b = pg.locator(sel).first.bounding_box()
    return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2


def drag(pg, src, dst, at=None):
    x, y = at or centre(pg, src)
    pg.mouse.move(x, y)
    pg.mouse.down()
    pg.mouse.move(x + 12, y + 12, steps=3)
    pg.mouse.move(*centre(pg, dst), steps=8)
    pg.mouse.up()
    pg.wait_for_timeout(250)


def live(pg, screen=2):
    pg.evaluate(f"() => volante.setScreen({screen})")
    pg.wait_for_timeout(700)
    pg.click(LIVE[screen])
    pg.wait_for_timeout(200)


def new_piece(pg, name, inst, program=None):
    pg.click(".slpiece.add")
    pg.fill(".slname", name)
    pg.locator(".slwin .inst .btn").nth(inst).click()
    if program:
        pg.click(".slpick")
        pg.fill(".slsearch", program)
        pg.locator(".slit").first.click()
    pg.locator(".slrow .btn.on").click()
    pg.wait_for_timeout(150)


def names(pg):
    return pg.locator(".slpiece:not(.add) .sln").all_inner_texts()


def find_program(pg):
    """findProgram, the pure function that lets a piece follow its program: [ref, names, fingerprints, expected]."""
    cases = {
        "stesso posto e nome": [{"i": 1, "n": "B", "fp": 20}, ["A", "B", "C"], [10, 20, 30], 1],
        "spostato": [{"i": 0, "n": "B", "fp": 20}, ["X", "Y", "B"], [1, 2, 20], 2],
        "rinominato": [{"i": 1, "n": "VECCHIO", "fp": 20}, ["A", "NUOVO", "C"], [10, 20, 30], 1],
        "rinominato e spostato": [{"i": 0, "n": "VECCHIO", "fp": 20}, ["A", "C", "NUOVO"], [10, 30, 20], 2],
        "sparito": [{"i": 1, "n": "B", "fp": 20}, ["A", "", "C"], [10, 0, 30], -1],
        "nome doppio: quello con lo stesso suono": [{"i": 0, "n": "PAD", "fp": 30}, ["X", "PAD", "PAD"], [1, 20, 30], 2],
        "nome doppio, suono cambiato: il primo": [{"i": 0, "n": "PAD", "fp": 99}, ["X", "PAD", "PAD"], [1, 20, 30], 1],
    }
    for name, (ref, names, fps, want) in cases.items():
        got = pg.evaluate("([r, n, f]) => volante.findProgram(r, n, (i) => f[i])", [ref, names, fps])
        check(f"findProgram: {name}", got == want, f"{got} invece di {want}")


def main() -> int:
    with sync_playwright() as p:
        app = mpk.App(p)
        pg = app.pg
        find_program(pg)
        live(pg)
        check("LIVE: i 16 posti non si vedono", not pg.is_visible(".lvbody") and not pg.is_visible(".lvsub"))
        check("LIVE: c'è la prima scaletta", pg.locator(".sltab").all_inner_texts() == ["CONCERTO 1"])
        check("LIVE: BACKUP nella pagina", pg.is_visible(".slbackup"))
        check("il display dice quanti pezzi", "0 PEZZI" in pg.inner_text("#lvB"), pg.inner_text("#lvB"))
        # one writer for the display: the view that is shown, also after the slots' redraw (250 ms)
        pg.click(".slmapping")
        pg.wait_for_timeout(600)
        check("MAPPING: si vedono i 16 posti", pg.is_visible(".lvbody") and not pg.is_visible(".slpage"))
        lcd = pg.inner_text("#lvA") + " | " + pg.inner_text("#lvB")
        check("MAPPING: il display è quello dei posti", lcd.startswith("CONCERTO 1 | 0/8"), lcd)
        pg.click(".slback")
        pg.wait_for_timeout(600)
        lcd = pg.inner_text("#lvB")
        check("di nuovo la scaletta, anche nel display", pg.is_visible(".slpage") and "0 PEZZI" in lcd, lcd)
        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(700)
        lcd = pg.inner_text("#lvB")
        check("il display segue lo strumento che suona", "MINI" in lcd, lcd)
        pg.evaluate("() => volante.setScreen(2)")  # the LIVE page stays open
        pg.wait_for_timeout(700)
        pg.click(".slbackup")
        check("BACKUP: apre ESPORTA e IMPORTA", pg.locator("#bkMenu .btn").count() == 3)
        pg.locator("#bkMenu .btn").nth(2).click()

        new_piece(pg, "Fuga", 2)
        new_piece(pg, "Solo", 0)
        new_piece(pg, "Basso", 3, "acido")
        check("tre pezzi in ordine", names(pg) == ["FUGA", "SOLO", "BASSO"], str(names(pg)))
        pg.click(".slpiece.add")
        pg.locator(".slrow .btn").first.click()
        check("ANNULLA non aggiunge il pezzo", len(names(pg)) == 3)

        # tasti veri: fill() scrive il valore senza passare dalla tastiera
        pg.locator(".slpiece").first.hover()
        pg.locator(".slpen").first.click()
        pg.locator(".slname").select_text()
        pg.keyboard.type("Fuga reprise")
        check("nel nome del pezzo si scrive", pg.input_value(".slname") == "Fuga reprise", pg.input_value(".slname"))
        pg.click(".slpick")
        pg.click(".slsearch")
        pg.keyboard.type("as")
        check("nella ricerca dei programmi si scrive", pg.input_value(".slsearch") == "as", pg.input_value(".slsearch"))
        pg.locator(".slrow .btn").first.click()

        drag(pg, ".slpiece >> nth=2", ".slpiece >> nth=0")
        check("trascinando cambia l'ordine", names(pg) == ["BASSO", "FUGA", "SOLO"], str(names(pg)))

        # post-it: su due pezzi di strumenti diversi
        pg.click(".sladdnote")
        pg.fill(".slnotes textarea", "prova delle note")
        pg.click(".slmain h4")
        pg.wait_for_timeout(400)
        drag(pg, ".slnotes .pnote", ".slpiece >> nth=1")
        drag(pg, ".slnotes .pnote", ".slpiece >> nth=2", at=None)
        d = pg.evaluate(DATA)
        check("il post-it sta su due pezzi", len(d["sets"][0]["notes"][0]["on"]) == 2, str(d["sets"][0]["notes"]))
        box = pg.locator(".slnotes .pnote").bounding_box()
        check("post-it quadrato", round(box["width"]) == round(box["height"]), str(box))
        pg.click(".pdots .blue")
        check("colore scelto coi pallini", pg.evaluate(DATA)["sets"][0]["notes"][0]["color"] == "blue")
        shot(pg, "live")
        # with the post-it column closed the icon stays, and the mouse on it shows the post-its
        pg.click(".slpostit")
        pg.wait_for_timeout(200)
        check("colonna chiusa: l'icona resta sui pezzi", pg.locator(".slpiece .slhas").count() == 2)
        pg.hover(".slpiece >> nth=1 >> .slhas")
        pg.wait_for_timeout(150)
        shot(pg, "peek")
        peek = pg.locator(".slpeek .pnote")
        check("col mouse sull'icona si leggono i post-it",
              peek.count() == 1 and peek.inner_text() == "prova delle note" and "blue" in peek.get_attribute("class"),
              str(peek.all_inner_texts()))
        sq = pg.locator(".slpiece >> nth=1").bounding_box()
        pk = pg.locator(".slpeek").bounding_box()
        check("dentro il quadratino, centrato, sopra l'icona",
              pk["x"] >= sq["x"] and pk["x"] + pk["width"] <= sq["x"] + sq["width"]
              and abs((pk["x"] + pk["width"] / 2) - (sq["x"] + sq["width"] / 2)) < 2
              and pk["y"] >= sq["y"] and pk["y"] + pk["height"] <= pg.locator(".slpiece >> nth=1 >> .slhas").bounding_box()["y"],
              f"{pk} in {sq}")
        pg.evaluate("() => { document.querySelector('.slpeek .ptext').textContent = 'una riga '.repeat(40); }")
        shot(pg, "peek-lungo")
        check("al massimo tre righe", pg.locator(".slpeek").bounding_box()["height"] < 70,
              str(pg.locator(".slpeek").bounding_box()["height"]))
        lines = pg.evaluate("() => [1, 2, 3, 5].map((n) => volante.peekLines(n))")
        check("le tre righe divise tra i post-it", lines == [[3], [2, 1], [1, 1, 1], [1, 1, 1]], str(lines))
        pg.mouse.move(5, 300)
        pg.wait_for_timeout(150)
        check("togliendo il mouse spariscono", pg.locator(".slpeek").count() == 0)
        pg.click(".slpostit")
        pg.wait_for_timeout(200)

        pg.click(".slpiece >> nth=1")
        pg.wait_for_timeout(500)
        check("clic sul pezzo apre lo strumento", app.screen() == 2 and not pg.is_visible("#liveScreen"))
        check("il post-it è sul POLI", pg.locator(".pnlayer .pnote").count() == 1)
        check("il pulsante post-it conta 1", pg.locator(POSTIT[2] + " b").inner_text() == "1")
        shot(pg, "poli")
        pg.click(POSTIT[2])
        pg.wait_for_timeout(200)
        check("il pulsante nasconde i post-it", pg.locator(".pnlayer .pnote").count() == 0)
        pg.click(POSTIT[2])
        pg.wait_for_timeout(200)
        pg.dblclick(".pnlayer .pnote")
        pg.wait_for_timeout(150)
        screen = app.screen()
        pg.fill(".pnlayer textarea", "")
        pg.type(".pnlayer textarea", "asdf 123")
        check("scrivendo nel post-it non si cambia schermata", app.screen() == screen)
        check("scrivendo nel post-it non suonano i tasti", pg.locator("#ykbd .down").count() == 0)
        pg.mouse.click(5, 300)
        pg.wait_for_timeout(300)
        check("testo modificato sullo strumento", pg.evaluate(DATA)["sets"][0]["notes"][0]["text"] == "asdf 123")
        pg.dblclick(".pnlayer .pnote")
        pg.wait_for_timeout(150)
        pg.mouse.click(200, 190)  # una manopola: non prende il fuoco
        pg.wait_for_timeout(300)
        check("toccando altrove si smette di scrivere", pg.locator(".pnlayer textarea").count() == 0)
        x, y = centre(pg, ".pnlayer .pgrip")
        w0 = pg.locator(".pnlayer .pnote").bounding_box()["width"]
        pg.mouse.move(x, y)
        pg.mouse.down()
        pg.mouse.move(x + 80, y - 20, steps=5)
        pg.mouse.up()
        w1 = pg.locator(".pnlayer .pnote").bounding_box()["width"]
        check("si ridimensiona dall'angolo", w1 > w0 + 50, f"{w0} → {w1}")

        # il post-it segue anche l'altro strumento
        pg.evaluate("() => { volante.setScreen(0); volante.monoBank.load(0); }")  # il suono di SOLO
        pg.wait_for_timeout(700)
        check("sul MINI c'è la stessa nota", pg.locator(".pnlayer .pnote").count() == 1)
        pg.click("#sNext")
        pg.wait_for_timeout(500)
        check("su un altro suono non c'è", pg.locator(".pnlayer .pnote").count() == 0)
        check("e il pulsante è spento", "off" in pg.locator(POSTIT[0]).get_attribute("class"))
        shot(pg, "mini")

        # programma trascinato su LIVE
        pg.evaluate("() => volante.setScreen(2)")
        pg.wait_for_timeout(800)
        drag(pg, '[data-pk=poly][data-pi="1"] >> visible=true', LIVE[2])
        check("trascinato su LIVE: pagina aperta", pg.is_visible("#liveScreen"))
        check("il pezzo va in fondo", len(names(pg)) == 4, str(names(pg)))
        pg.locator("#liveScreen .lvnavseg button").nth(3).click()
        pg.wait_for_timeout(700)
        drag(pg, "#bpresets .bp >> nth=4", LIVE[3])
        check("anche un preset del BASS", len(names(pg)) == 5, str(names(pg)))

        # scalette
        pg.locator(".slbar .btn", has_text="+").click()
        pg.locator(".sltab").first.click()
        drag(pg, ".slpiece >> nth=1", ".sltab >> nth=1")
        d = pg.evaluate(DATA)
        check("pezzo spostato sull'altra scaletta", len(d["sets"][1]["pieces"]) == 1 and len(d["sets"][0]["pieces"]) == 4)
        check("la nota lo segue e resta anche di qua", len(d["sets"][1]["notes"]) == 1 and len(d["sets"][0]["notes"]) == 1,
              str(d["sets"]))
        # rinomina: passando a un'altra scaletta il nome resta a quella giusta
        pg.locator(".slbar .btn", has_text="RINOMINA").click()
        pg.fill(".slrename", "prova <b>")
        pg.locator(".sltab").nth(0).click()
        pg.wait_for_timeout(400)
        check("cambiando scaletta la rinomina resta a quella giusta",
              [x["name"] for x in pg.evaluate(DATA)["sets"]] == ["PROVA <B>", "CONCERTO 2"], str(pg.evaluate(DATA)["sets"]))
        pg.locator(".sltab").nth(0).click()

        # post-it scritto: chiede prima di eliminarlo
        notes = pg.locator(".slnotes .pnote").count()
        pg.locator(".slnotes .pacts2 button").nth(1).click()
        pg.get_by_role("button", name="ANNULLA").click()
        check("ANNULLA non elimina il post-it", pg.locator(".slnotes .pnote").count() == notes)

        # un pezzo nuovo parte dal programma in uso
        pg.click(".slpiece.add")
        used = pg.inner_text(".slpick span >> nth=0")
        check("pezzo nuovo: proposto il programma in uso", used.upper() == pg.inner_text("#blB").upper(), used)
        pg.keyboard.press("Escape")
        check("ESC chiude la finestra del pezzo", pg.locator(".slmodal").count() == 0)

        # dal menu del display del SAMP a LIVE
        pg.locator("#liveScreen .lvnavseg button").nth(1).click()
        pg.wait_for_timeout(800)
        pg.click("#lcdBtn")
        drag(pg, ".progdd .pdit >> nth=0", LIVE[1])
        last = pg.evaluate(DATA)["sets"][-1]["pieces"][-1]
        check("anche un programma del SAMP, in fondo all'ultima scaletta", last["ref"]["inst"] == 1, str(last))
        pg.locator(".sltab").nth(0).click()

        pg.click(".sllock")
        before = names(pg)
        drag(pg, ".slpiece >> nth=2", ".slpiece >> nth=0")
        check("bloccata: l'ordine non cambia", names(pg) == before)
        check("bloccata: niente matita né nuovo pezzo", pg.locator(".slpen, .slpiece.add").count() == 0)
        check("bloccata: niente nuovo post-it", pg.is_disabled(".sladdnote"))
        shot(pg, "bloccata")
        # bloccata: il post-it sullo strumento si sposta, ma non si scrive e non si ridimensiona
        pg.locator(".slpiece").filter(has=pg.locator(".slhas")).first.click()
        pg.wait_for_timeout(800)
        note = pg.locator(".pnlayer .pnote").first
        nid = int(note.get_attribute("data-note"))
        saved_pos = lambda: next(n for s in pg.evaluate(DATA)["sets"] for n in s["notes"] if n["id"] == nid)["pos"]
        before_box = note.bounding_box()
        x, y = before_box["x"] + 40, before_box["y"] + 40
        pg.mouse.move(x, y)
        pg.mouse.down()
        pg.mouse.move(x - 90, y + 30, steps=6)
        pg.mouse.up()
        pg.wait_for_timeout(500)
        after_box = note.bounding_box()
        check("bloccata: il post-it si sposta", round(after_box["x"] - before_box["x"]) == -90 and saved_pos() is not None,
              str((before_box, after_box)))
        note.dblclick()
        check("bloccata: non si scrive e non si ridimensiona",
              pg.locator(".pnlayer textarea, .pnlayer .pgrip, .pnlayer .pacts2").count() == 0)
        live(pg, pg.evaluate("() => volante.currentScreen"))
        pg.click(".sllock")

        pg.locator(".slpen").first.click()
        pg.click(".slpick")
        shot(pg, "modifica")
        pg.locator(".slrow .btn").first.click()
        pg.click(".slpostit")
        check("POST-IT chiude la colonna", not pg.is_visible(".slnotes"))

        saved = pg.evaluate("() => localStorage.getItem('v3setlist')")
        check("nessun errore", not app.errors, str(app.errors))
        app.br.close()

        app = mpk.App(p, storage={"v3setlist": saved})
        live(app.pg)
        check("dopo il riavvio le scalette ci sono", app.pg.locator(".sltab").count() == 2)
        data = app.pg.evaluate(DATA)
        piece = next(x for x in data["sets"][0]["pieces"] if x["ref"]["inst"] == 0)
        app.pg.evaluate("() => volante.monoBank.get()")
        app.pg.evaluate("""(i) => { const b = volante.monoBank.get(); b.slots[i].n = 'NUOVO NOME'; }""", piece["ref"]["i"])
        app.pg.locator(".sltab").first.click()
        app.pg.wait_for_timeout(200)
        check("il pezzo segue il suono rinominato", "NUOVO NOME" in app.pg.locator(".slpiece .slp").all_inner_texts(),
              str(app.pg.locator(".slpiece .slp").all_inner_texts()))
        check("nessun errore dopo il riavvio", not app.errors, str(app.errors))
        app.br.close()
        # in inglese anche il dialogo di conferma è in inglese
        app = mpk.App(p, storage={"v3setlist": saved, "v3lang": "en"})
        live(app.pg)
        app.pg.locator(".sltab").first.click()
        app.pg.click(".slpostit")  # la colonna era stata chiusa
        app.pg.locator(".slnotes .pacts2 button").nth(1).click()
        label = app.pg.locator(".btn[data-y]").text_content()
        check("in inglese il tasto di conferma è CONFIRM", label == "CONFIRM", label)
        app.br.close()
        # i post-it seguono subito il programma caricato (agganci, nessun giro a tempo)
        for screen, name, prev, nxt in ((1, "SAMP", "#pPrev", "#pNext"), (3, "BASS", "#bPrev", "#bNext")):
            app = mpk.App(p)
            pg = app.pg
            live(pg, screen)
            pg.click(".slpiece.add")
            pg.click(".slname")
            pg.keyboard.press("Enter")
            pg.click(".sladdnote")
            pg.fill(".slnotes textarea", "nota")
            pg.click(".slmain h4")
            pg.wait_for_timeout(300)
            drag(pg, ".slnotes .pnote", ".slpiece >> nth=0")
            pg.locator(".slpiece").first.click()
            pg.wait_for_timeout(800)
            count = lambda: pg.locator(".pnlayer .pnote").count()
            seen = [count()]
            for button in (nxt, prev):
                pg.click(button)
                pg.wait_for_timeout(80)
                seen.append(count())
            check(f"{name}: il post-it segue il cambio di programma", seen == [1, 0, 1], str(seen))
            app.br.close()

        # previous and next piece, the dashboard of the LIVE page and their LEARN
        app = mpk.App(p)
        pg = app.pg
        live(pg)
        for piece_name, inst in (("Uno", 2), ("Due", 0), ("Tre", 3)):
            new_piece(pg, piece_name, inst)
        sent = len(sl.sent_texts(pg))
        pg.click(".slnext")
        pg.wait_for_timeout(200)
        check("avanti: il nome anche sul display centrale", any("DUE" in m for m in sl.sent_texts(pg)[sent:]))
        shown = pg.inner_text(".slann")
        check("avanti: scritta grande con numero e nome", "2" in shown and "DUE" in shown, shown)
        check("avanti: lo strumento non cambia subito", pg.is_visible(".slpage") and app.screen() == 2)
        pg.wait_for_timeout(2400)
        check("dopo 2 secondi si apre lo strumento del pezzo", app.screen() == 0 and pg.locator(".slann").count() == 0)
        live(pg, 0)
        pg.click(".slnext")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(2400)
        check("ESC annulla il passaggio", app.screen() == 0 and pg.is_visible(".slpage"))
        pg.click(".slprev")
        pg.wait_for_timeout(2400)
        check("indietro torna al primo pezzo", app.screen() == 2, str(app.screen()))
        live(pg)
        pg.locator(".slpiece").first.click()  # a locked list or not, the card opens at once
        pg.wait_for_timeout(700)
        live(pg)
        for screen, knobs in ((3, 7), (1, 8)):
            pg.evaluate(f"() => volante.setScreen({screen})")
            pg.wait_for_timeout(500)
            if not pg.locator(".sldash .live").count():
                pg.click(".sldashbtn")
            got = pg.locator(".sldash .knob").count()
            check(f"DASHBOARD LIVE: {knobs} manopole (schermata {screen})", got == knobs, str(got))
        pg.click(".sldashbtn")
        check("chiuso, le manopole tornano allo strumento", pg.locator("#bassScreen .knob").count() >= 7)
        pg.click("#midiL")
        pg.wait_for_timeout(200)
        pg.click(".slnext")
        app.midi([0x90, 30, 100], [0x80, 30, 0], port="sl")
        check("LEARN: un tasto che suona chiede conferma", pg.locator(".btn[data-y]").count() == 1)
        pg.click(".btn[data-y]")
        pg.click("#midiL")
        pg.locator('#liveScreen .lvnavseg button[data-s="2"]').click()
        pg.wait_for_timeout(500)
        app.midi([0x90, 30, 100], [0x80, 30, 0], port="sl")
        check("il tasto collegato va avanti anche da uno strumento", pg.locator(".slann").count() == 1)
        pg.wait_for_timeout(2400)
        check("e apre il secondo pezzo", app.screen() == 0, str(app.screen()))
        check("nessun errore nella pagina", not app.errors, str(app.errors))
        app.br.close()
        # a knob linked to another control: the display of the SL shows the new name at once
        app = mpk.App(p)
        sent = len(sl.sent_texts(app.pg))
        app.pg.click("#midiS")
        app.pg.wait_for_timeout(200)
        app.pg.locator('[data-kid="aenv:Attacco:0"] > *').first.click()
        app.midi([0xB0, 21, 90])
        app.pg.wait_for_timeout(200)
        if app.pg.locator(".btn[data-y]").count():  # knob 1 already drives the cutoff
            app.pg.click(".btn[data-y]")
        app.pg.wait_for_timeout(1500)
        texts = sl.sent_texts(app.pg)[sent:]
        check("display SL: dopo il LEARN il nome è quello nuovo", any("ATTACCO" in m.upper() for m in texts), str(texts[-3:]))
        app.br.close()

    failed = mpk.RESULTS.count(False)
    print("tutto ok" if not failed else f"{failed} controlli falliti")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
