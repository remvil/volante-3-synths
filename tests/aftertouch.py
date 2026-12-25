"""Test dell'aftertouch: registro MIDI (src/modules/midi/aftertouch-log.js) e TOUCH
(src/modules/midi/aftertouch.js, src/modules/ui/touch-strip.js).

Usa i valori mandati da una SL MkIII 49 vera con quattro zone attive: ogni valore arriva quattro
volte, sui canali 1–4. Nel registro ci deve essere una riga sola per pressione.

Uso (dalla cartella del repository):
    python tests/aftertouch.py
"""
import os
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import mpk  # noqa: E402

RESULTS = []

# valore di un parametro che arriva davvero al motore del Poli 8 (ultimo messaggio al worklet)
SPY_JS = """() => {
  const send = MessagePort.prototype.postMessage;
  MessagePort.prototype.postMessage = function (m, ...a) { if (m && m.t === 'p') window.__poly = m.p; return send.call(this, m, ...a); };
}"""


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


def touch(p):
    app = mpk.App(p)
    pg = app.pg
    pg.evaluate(SPY_JS)
    ev = pg.evaluate

    def visible(sel):
        # quello della schermata davanti: le altre restano nella pagina, coperte
        over = """(e) => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2,
            h = document.elementFromPoint(x, y); return r.width > 0 && !!h && (e === h || e.contains(h)); }"""
        return [e for e in pg.query_selector_all(sel) if e.evaluate(over)][0]

    def press(v, wait=600):
        for ch in range(4):
            app.midi([0xD0 | ch, v], port="sl")
        pg.wait_for_timeout(wait)

    def learn():
        visible(".midib").click()
        pg.wait_for_timeout(150)

    def link(kid):
        learn()
        visible(".slx [data-touch]").click()
        visible(f'.knob[data-kid="{kid}"] .kwrap').click()
        learn()

    saved = lambda: ev("() => JSON.stringify(volante.currentScreen === 2 ? volante.polyParams : volante.synthParams)")  # noqa: E731

    ev("() => volante.setScreen(2)")
    app.midi([0x90, 60, 100], port="sl")
    pg.wait_for_timeout(500)
    ev("() => volante.loadPolyProgram(0)")
    pg.wait_for_timeout(300)
    before = saved()
    press(127)
    check("TOUCH libero: premere non cambia niente", saved() == before and
          ev("() => __poly.cut === volante.polyParams.cut"))
    press(0)

    # LEARN: TOUCH, poi un controllo
    learn()
    visible(".slx [data-touch]").click()
    check("in LEARN la striscia TOUCH aspetta un controllo", pg.query_selector("[data-touch].tgarmed") is not None)
    visible('.knob[data-kid="pvoice:Velocity:0"] .kwrap').click()
    check("un controllo che non si sente sulla nota tenuta viene rifiutato", "touch" not in saved())
    visible('.knob[data-kid="pvcf:Taglio:0"] .kwrap').click()
    learn()
    check("TOUCH collegato al Taglio", ev("() => volante.polyParams.touch") == {"id": "pvcf:Taglio:0", "amount": 0.25},
          str(ev("() => volante.polyParams.touch")))
    check("la striscia dice a cosa è collegata e la manopola mostra l'arco",
          "TAGLIO +25%" in visible(".slx [data-touch]").get_attribute("title") and pg.query_selector(".tarc") is not None)

    base = ev("() => volante.polyParams.cut")
    before = saved()
    press(25)
    check("sotto la soglia non succede niente", ev("() => __poly.cut") == base)
    press(127)
    up = ev("() => __poly.cut")
    want = min(16000, 30 * (16000 / 30) ** (ev("() => Math.log(volante.polyParams.cut / 30) / Math.log(16000 / 30)") + 0.25))
    check("premuto a fondo il filtro si apre della quantità scelta", abs(up / want - 1) < 0.02, f"{up} {want}")
    check("il programma non cambia mentre premi", saved() == before)
    press(80)
    mid = ev("() => __poly.cut")
    check("una pressione media apre a metà", base < mid < up, f"{base} {mid} {up}")
    press(0)
    check("al rilascio torna da dove era partito", ev("() => __poly.cut") == base and saved() == before)

    # la quantità, anche al contrario, dal pannellino
    visible(".slx [data-touch]").click()
    ev("() => { const r = document.querySelector('.touchpop input'); r.value = -30; r.oninput(); }")
    press(127)
    check("quantità negativa: il filtro si chiude", ev("() => __poly.cut") < base)
    press(0)
    if os.environ.get("SHOTS"):
        pg.screenshot(path=os.environ["SHOTS"] + "/touch-panel.png")
    pg.keyboard.press("Escape")
    check("ESC chiude il pannellino", pg.query_selector(".touchpop") is None)

    # ogni suono ha il suo collegamento
    ev("() => volante.loadPolyProgram(1)")
    pg.wait_for_timeout(300)
    check("un altro programma ha TOUCH libero", "touch" not in saved() and
          "has" not in visible(".slx [data-touch]").get_attribute("class").split())

    # MINI: collegato, suonato, salvato e ricaricato
    ev("() => volante.setScreen(0)")
    pg.wait_for_timeout(300)
    link("filt:Taglio:0")
    before = saved()
    press(127, 200)
    app.midi([0x90, 60, 100], port="sl")
    pg.wait_for_timeout(2200)  # passa anche il salvataggio automatico, ogni 2 secondi
    check("MINI: con la pressione tenuta i parametri salvati non cambiano",
          saved() == before and ev("() => JSON.stringify(JSON.parse(localStorage.v3state).P)") == before)
    if os.environ.get("SHOTS"):
        pg.screenshot(path=os.environ["SHOTS"] + "/touch-mini.png")
    ev("() => volante.setScreen(2)")
    pg.wait_for_timeout(600)
    ev("() => volante.setScreen(0)")
    check("cambiando schermata la pressione si lascia andare",
          float(ev("() => getComputedStyle(document.querySelector('#mlive ~ .flbox [data-touch]')).getPropertyValue('--level') || 0")) == 0)
    pg.click("#mSave")
    pg.click("#sNext")
    pg.wait_for_timeout(200)
    check("MINI: il suono dopo ha TOUCH libero", "touch" not in saved())
    pg.click("#sPrev")
    pg.wait_for_timeout(300)
    check("MINI: tornando al suono salvato il collegamento c'è",
          ev("() => volante.synthParams.touch") == {"id": "filt:Taglio:0", "amount": 0.25})
    visible(".slx [data-touch]").click()
    pg.click(".touchpop .tp-free")
    check("LIBERA toglie il collegamento", "touch" not in saved())
    check("nessun errore JavaScript", not app.errors, "; ".join(app.errors))
    app.br.close()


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

        app.br.close()
        touch(p)

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
