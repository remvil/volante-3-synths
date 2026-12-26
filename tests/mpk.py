import os
"""Test delle associazioni MIDI della MPK Mini, con una MPK Mini 3 simulata.

Impostazioni di fabbrica della MPK Mini 3: manopole CC 70–77 sul canale 1,
pad sulle note 36–43 del canale 10. Le manopole 7 e 8 mandano CC 76 e 77, che
sulla 49SL sono i tasti di cambio strumento: qui si controlla che sulla MPK
restino manopole normali.

Uso (dalla cartella del repository):
    python tests/mpk.py
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "app" / "index.html").resolve().as_uri()
SNAP = "() => Object.fromEntries(Object.entries(volante.knobRegistry).map(([k, v]) => { try { return [k, +v.o.get()]; } catch (e) { return [k, null]; } }))"
RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


class App:
    def __init__(self, p, storage=None):
        self.br = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = self.br.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script(smoke.FAKE_MIDI_JS)
        if storage:
            ctx.add_init_script(f"({smoke.PRELOAD_JS})({json.dumps(storage)});")
        self.pg = ctx.new_page()
        self.errors = []
        self.pg.on("pageerror", lambda e: self.errors.append(str(e)))
        self.pg.goto(PAGE)
        self.pg.wait_for_timeout(700)
        self.pg.click("#start button")
        self.pg.wait_for_timeout(400)

    def midi(self, *msgs, port="mpk"):
        for m in msgs:
            self.pg.evaluate("([p, m]) => __midiSend(p, m)", [port, m])
            self.pg.wait_for_timeout(50)

    def screen(self):
        return self.pg.evaluate("() => volante.currentScreen")

    def moved_by(self, cc, port="mpk"):
        """Parametri che cambiano girando la manopola che manda questo CC."""
        self.midi([0xB0, cc, 15], port=port)
        b = self.pg.evaluate(SNAP)
        self.midi([0xB0, cc, 100], port=port)
        a = self.pg.evaluate(SNAP)
        return sorted(k for k in a if k in b and a[k] != b[k] and not k.startswith("mlive:"))

    def learn(self, kid, cc):
        """LEARN diretto: tocca il controllo del pannello e muovi la manopola della MPK."""
        self.pg.click("#midiS")
        self.pg.wait_for_timeout(150)
        el = self.pg.query_selector(f'[data-kid="{kid}"] > *')
        box = el.bounding_box()
        self.pg.mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        self.pg.wait_for_timeout(150)
        self.midi([0xB0, cc, 90])
        self.pg.wait_for_timeout(200)
        self.pg.click("#midiS")
        self.pg.wait_for_timeout(150)

    def close(self):
        self.br.close()


def main() -> int:
    with sync_playwright() as p:
        # 1. MPK nuova: le manopole 7 e 8 (CC 76 e 77) non cambiano strumento
        app = App(p)
        app.midi([0xB0, 77, 64], [0xB0, 76, 64], [0xB0, 78, 64])
        check("manopole 7 e 8 della MPK non cambiano schermata", app.screen() == 0, f"schermata {app.screen()}")

        # 2. LEARN diretto su tutte e 8 le manopole
        kids = ["filt:Taglio:0", "filt:Enfasi:0", "filt:Drive:0", "aenv:Attacco:0",
                "aenv:Decad.:0", "aenv:Sostegno:0", "aenv:Rilascio:0", "lfo:Velocità:0"]
        for i, kid in enumerate(kids):
            app.learn(kid, 70 + i)
            moved = app.moved_by(70 + i)
            check(f"LEARN manopola {i + 1} (CC {70 + i}) → {kid}", moved == [kid] and app.screen() == 0,
                  f"muove {moved}, schermata {app.screen()}")
        mpk = app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3mpk'))")
        check("la fila della MPK conosce tutte e 8 le manopole",
              [k and k["cc"] for k in mpk["knobs"]] == list(range(70, 78)), str(mpk["knobs"]))

        # 3. la 49SL cambia ancora strumento con CC 76–79 e suona i pad con CC 51
        for cc, want in ((77, 1), (78, 2), (79, 3), (76, 0)):
            app.midi([0xB0, cc, 127], port="sl")
            check(f"49SL CC {cc} porta alla schermata {want}", app.screen() == want, f"schermata {app.screen()}")
        app.pg.evaluate("() => { volante.setScreen(1); volante.selectedPad = 7; }")
        app.midi([0xB0, 51, 127], [0xB0, 51, 0], port="sl")
        check("49SL CC 51 suona il pad 1", app.pg.evaluate("() => volante.selectedPad") == 0)
        app.pg.evaluate("() => { volante.selectedPad = 7; }")
        app.midi([0xB0, 51, 127], [0xB0, 51, 0])
        check("MPK CC 51 non suona il pad 1 se non è mappato", app.pg.evaluate("() => volante.selectedPad") == 7)
        check("nessun errore JavaScript (parte 1)", not app.errors, "; ".join(app.errors))
        app.close()

        # 4. fila a forma di MPK con posti liberi: nessun parametro nascosto
        app = App(p, {
            "v3mpk": json.dumps({"knobs": [{"ch": 1, "cc": 70 + i} for i in range(3)] + [None] * 5, "pads": []}),
            "v3route": json.dumps({"G": "MPK"}),
        })
        for i in range(3):
            moved = app.moved_by(70 + i)
            check(f"posto libero {i + 1} della fila MPK non muove niente", moved == [], f"muove {moved}")
        app.learn("filt:Taglio:0", 71)
        check("dopo il LEARN il posto 2 muove solo il Taglio", app.moved_by(71) == ["filt:Taglio:0"])
        check("nessun errore JavaScript (parte 2)", not app.errors, "; ".join(app.errors))
        app.close()

        # 5. pad della MPK dal giro guidato: anche in modalità CC con numero 51
        app = App(p, {"v3mpk": json.dumps({"knobs": [], "pads": [{"t": "c", "ch": 1, "cc": 51},
                                                                  {"t": "n", "ch": 10, "note": 37}]})})
        app.pg.evaluate("() => { volante.setScreen(1); volante.selectedPad = 7; }")
        app.midi([0xB0, 51, 127], [0xB0, 51, 0])
        check("pad 1 della MPK (CC 51) suona il pad 1 del drumpad", app.pg.evaluate("() => volante.selectedPad") == 0)
        app.pg.evaluate("() => { volante.selectedPad = 7; }")
        app.midi([0x99, 37, 100], [0x89, 37, 0])
        check("pad 2 della MPK (nota 37) suona il pad 2 del drumpad", app.pg.evaluate("() => volante.selectedPad") == 1)
        check("nessun errore JavaScript (parte 3)", not app.errors, "; ".join(app.errors))
        app.close()

        # 6. joystick lasciato andare un po' fuori centro: la nota torna intonata
        app = App(p)
        wheel = "([k]) => volante.knobRegistry[k].o.get()"
        for scr, kid in ((0, "perf:Ruota pitch:0"), (2, "pvoice:Ruota pitch:0"), (3, "bknobs:Ruota pitch:0")):
            app.pg.evaluate(f"() => volante.setScreen({scr})")
            app.midi([0xE0, 0, 127])
            top = app.pg.evaluate(wheel, [kid])
            app.midi([0xE0, 0, 0])
            bottom = app.pg.evaluate(wheel, [kid])
            check(f"joystick in fondo porta {kid} a ±1", top == 1 and bottom == -1, f"{top}, {bottom}")
            for lsb, msb in ((0, 65), (0, 66), (0, 63), (0, 62), (127, 63)):
                app.midi([0xE0, 0, 127], [0xE0, lsb, msb])
                v = app.pg.evaluate(wheel, [kid])
                check(f"{kid}: joystick a riposo su {msb * 128 + lsb} → 0", v == 0, str(v))
            app.midi([0xE0, 0, 72])
            v = app.pg.evaluate(wheel, [kid])
            check(f"{kid}: piccola spinta oltre il centro si sente ancora", 0.05 < v < 0.1, str(v))
        check("nessun errore JavaScript (parte 4)", not app.errors, "; ".join(app.errors))
        app.close()

        # 7. programma della MPK cambiato: la fila conosce CC 1–8, le manopole ora mandano 20, 21, 22…
        #    In LEARN si trascina un controllo su un posto e si gira la manopola: il posto la impara.
        app = App(p, {
            "v3mpk": json.dumps({"knobs": [{"ch": 1, "cc": 1 + i} for i in range(8)], "pads": []}),
            "v3route": json.dumps({"G": "MPK"}),
            "v3wh": json.dumps({"mod": "pvcf:Taglio:0"}),
        })

        def drag_to_slot(kid, slot, cc):
            app.pg.click("#midiS")
            app.pg.wait_for_timeout(150)
            a = app.pg.evaluate("""([kid, n]) => {
                const box = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
                const k = [...document.querySelectorAll('[data-kid="' + kid + '"]')].find((e) => !e.closest('.flbox'));
                return [box(k.firstElementChild || k), box(document.querySelector('#mlive + .flbox .flc[data-n="' + n + '"]'))];
            }""", [kid, f"k{slot}"])
            app.pg.mouse.move(*a[0])
            app.pg.mouse.down()
            app.pg.mouse.move(a[0][0] + 20, a[0][1] + 20, steps=3)
            app.pg.mouse.move(*a[1], steps=5)
            app.pg.mouse.up()
            app.pg.wait_for_timeout(150)
            app.midi([0xB0, cc, 60], [0xB0, cc, 70])
            app.pg.click("#midiS")
            app.pg.wait_for_timeout(150)

        def row():
            return [k and k["cc"] for k in app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3mpk'))")["knobs"]]

        drag_to_slot("filt:Taglio:0", 0, 20)
        drag_to_slot("filt:Enfasi:0", 1, 21)
        check("i posti 1 e 2 imparano i CC 20 e 21", row()[:3] == [20, 21, 3], str(row()))
        moved = app.moved_by(20)
        check("CC 20 muove il Taglio", moved == ["filt:Taglio:0"], f"muove {moved}")
        moved = app.moved_by(21)
        check("CC 21 muove l'Enfasi (e non il Taglio)", moved == ["filt:Enfasi:0"], f"muove {moved}")
        moved = app.moved_by(23)
        check("una manopola che la fila non conosce (CC 23) non muove niente", moved == [], f"muove {moved}")
        # la manopola di un altro posto: i due posti si scambiano, ognuno con il suo collegamento
        drag_to_slot("filt:Drive:0", 0, 21)
        check("trascinando sul posto 1 e girando la manopola del posto 2 i posti si scambiano",
              row()[:2] == [21, 20], str(row()))
        moved = app.moved_by(21), app.moved_by(20)
        check("dopo lo scambio CC 21 → Drive, CC 20 → Enfasi",
              moved == (["filt:Drive:0"], ["filt:Enfasi:0"]), f"muovono {moved}")
        # RESET MIDI del Poli 8 libera anche la MOD collegata al Taglio del Poli 8
        app.pg.evaluate("() => { volante.setScreen(2); document.querySelector('#yMidiReset').click(); }")
        check("RESET MIDI chiede cosa azzerare", app.pg.is_visible(".rstask")
              and app.pg.inner_text(".rstask [data-r=one]") == "SOLO POLI")
        app.pg.click(".rstask [data-r=one]")
        wh = app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3wh'))")
        check("RESET MIDI del Poli 8 libera la MOD collegata al Poli 8", "mod" not in wh, str(wh))
        app.pg.evaluate("() => volante.setScreen(0)")
        moved = app.moved_by(1)
        check("dopo il RESET la MOD (CC 1) non muove più il Taglio del Poli 8", "pvcf:Taglio:0" not in moved,
              f"muove {moved}")
        check("nessun errore JavaScript (parte 5)", not app.errors, "; ".join(app.errors))
        app.close()

        # 8. RESET TOTALE: tutti gli strumenti, la pagina LIVE, la MPK, PITCH e MOD; il fader 8 resta il master
        app = App(p, {
            "v3mpk": json.dumps({"knobs": [{"ch": 1, "cc": 20 + i} for i in range(8)], "pads": []}),
            "v3midi": json.dumps({"0|1:20": "filt:Taglio:0", "2|1:21": "pvcf:Taglio:0",
                                  "KMPK|1:22": "live:0", "G|1:30": "mix:Master:0"}),
            "v3wh": json.dumps({"mod": "pvcf:Taglio:0", "pitch": "pvoice:Ruota pitch:0"}),
        })
        links = "() => Object.keys(JSON.parse(localStorage.getItem('v3midi') || '{}')).length"
        n0 = app.pg.evaluate(links)
        app.pg.evaluate("() => document.querySelector('#midiReset').click()")
        app.pg.click(".rstask [data-r=no]")
        check("ANNULLA non azzera niente", n0 == 4 and app.pg.evaluate(links) == 4, f"{n0} → {app.pg.evaluate(links)}")
        app.pg.evaluate("() => document.querySelector('#midiReset').click()")
        app.pg.click(".rstask [data-r=all]")
        app.pg.wait_for_timeout(200)
        ls = app.pg.evaluate("() => ({ midi: JSON.parse(localStorage.getItem('v3midi')), wh: JSON.parse(localStorage.getItem('v3wh')),"
                             " mpk: localStorage.getItem('v3mpk') })")
        check("TUTTO azzera i collegamenti di tutti gli strumenti e della pagina LIVE", ls["midi"] == {}, str(ls["midi"]))
        check("TUTTO libera PITCH e MOD", ls["wh"] == {}, str(ls["wh"]))
        check("TUTTO fa dimenticare le manopole della MPK", ls["mpk"] is None, str(ls["mpk"]))
        moved = app.moved_by(20)
        check("dopo TUTTO la manopola della MPK non muove più niente", moved == [], f"muove {moved}")
        moved = app.moved_by(48, port="sl")
        check("dopo TUTTO il fader 8 della 49SL è ancora il master", moved == ["mix:Master:0"], f"muove {moved}")
        check("nessun errore JavaScript (parte 6)", not app.errors, "; ".join(app.errors))
        app.close()

        # 9. senza tastiera: LEARN sposta solo i controlli sulla fila, il CC salvato resta
        app = App(p, {
            "v3mpk": json.dumps({"knobs": [{"ch": 1, "cc": 20 + i} for i in range(8)], "pads": []}),
            "v3route": json.dumps({"G": "MPK"}),
            "v3midi": json.dumps({"0|1:20": "filt:Taglio:0"}),
        })
        app.pg.evaluate("() => { __midiPlug('mpk', false); __midiPlug('sl', false); }")
        app.pg.click("#midiS")
        app.pg.wait_for_timeout(150)
        check("senza tastiera il pulsante MIDI entra in LEARN",
              app.pg.evaluate("() => document.body.classList.contains('learn')"))
        a = app.pg.evaluate("""() => {
            const box = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
            const k = [...document.querySelectorAll('[data-kid="filt:Enfasi:0"]')].find((e) => !e.closest('.flbox'));
            return [box(k.firstElementChild || k), box(document.querySelector('#mlive + .flbox .flc[data-n="k0"]'))];
        }""")
        app.pg.mouse.move(*a[0])
        app.pg.mouse.down()
        app.pg.mouse.move(a[0][0] + 20, a[0][1] + 20, steps=3)
        app.pg.mouse.move(*a[1], steps=5)
        app.pg.mouse.up()
        app.pg.wait_for_timeout(150)
        midi = app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3midi'))")
        check("senza tastiera il posto 1 cambia controllo e tiene il CC 20",
              midi.get("0|1:20") == "filt:Enfasi:0", str(midi))
        # toccare un controllo per imparare un CC non lo arma: non arriverebbe niente
        app.pg.mouse.click(*a[0])
        app.pg.wait_for_timeout(150)
        check("senza tastiera un controllo toccato non resta in attesa di un CC",
              app.pg.evaluate("() => !document.querySelector('.armed')"))
        app.pg.click("#midiS")
        app.pg.evaluate("() => { __midiPlug('mpk', true); __midiPlug('sl', true); }")
        moved = app.moved_by(20)
        check("ricollegata la MPK, la manopola 1 (CC 20) muove l'Enfasi", moved == ["filt:Enfasi:0"], f"muove {moved}")
        check("nessun errore JavaScript (parte 7)", not app.errors, "; ".join(app.errors))
        app.close()

        # 10. senza tastiera, fila a forma di 49SL: fader, interruttori sui tasti, ruote, pad
        app = App(p, {
            "v3route": json.dumps({"G": "SL"}),
            "v3slt": json.dumps({"b": ["c1:60"], "p": []}),
        })
        app.pg.evaluate("() => { __midiPlug('mpk', false); __midiPlug('sl', false); }")
        app.pg.click("#midiS")
        app.pg.wait_for_timeout(150)
        ls = lambda k: app.pg.evaluate(f"() => JSON.parse(localStorage.getItem('{k}') || '{{}}')")

        def drag(src_js, dst_sel):
            a = app.pg.evaluate("""([src, dst]) => {
                const box = (el) => { const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
                const s = (new Function('return ' + src))();
                return [box(s), box(document.querySelector('#mlive + .flbox ' + dst))];
            }""", [src_js, dst_sel])
            app.pg.mouse.move(*a[0])
            app.pg.mouse.down()
            app.pg.mouse.move(a[0][0] + 20, a[0][1] + 20, steps=3)
            app.pg.mouse.move(*a[1], steps=5)
            app.pg.mouse.up()
            app.pg.wait_for_timeout(200)

        knob = "(k => { const e = [...document.querySelectorAll('[data-kid=\"' + k + '\"]')].find((x) => !x.closest('.flbox')); return e.firstElementChild || e; })"
        drag(knob + "('filt:Enfasi:0')", '.flc[data-n="f0"]')
        midi = ls("v3midi")
        check("senza tastiera un controllo va sul fader 1 della fila (CC 41)",
              any(k.endswith(":41") and v == "filt:Enfasi:0" for k, v in midi.items()), str(midi))

        drag(knob + "('filt:Taglio:0')", '[data-w="mod"]')
        check("senza tastiera la ruota MOD si collega subito al Taglio", ls("v3wh").get("mod") == "filt:Taglio:0",
              str(ls("v3wh")))

        switch = "[...document.querySelectorAll('button.tgk')].find((b) => !b.closest('.live') && b.offsetParent)"
        drag(switch, '[data-t="b0"]')
        tg = ls("v3tg")
        check("senza tastiera un interruttore va sul tasto 1 e prende il tasto già salvato (CC 60)",
              list(tg.keys()) == ["0|c1:60"], str(tg))
        drag(switch.replace(".find(", ".filter(").replace("b.offsetParent)", "b.offsetParent)[1]"), '[data-t="b1"]')
        check("senza tastiera un tasto mai imparato non si collega", list(ls("v3tg").keys()) == ["0|c1:60"],
              str(ls("v3tg")))
        check("…e un messaggio dice di collegare un dispositivo MIDI",
              "dispositivo midi" in app.pg.inner_text("#toast").lower(), app.pg.inner_text("#toast"))

        app.pg.click("#midiS")
        app.pg.evaluate("() => volante.setScreen(1)")
        app.pg.wait_for_timeout(200)
        app.pg.evaluate("() => document.querySelector('#pMidiN').click()")
        app.pg.wait_for_timeout(150)
        check("senza tastiera COLLEGA NOTA del pad avvisa invece di aspettare",
              "dispositivo midi" in app.pg.inner_text("#toast").lower(), app.pg.inner_text("#toast"))
        check("nessun errore JavaScript (parte 8)", not app.errors, "; ".join(app.errors))
        app.close()

        # 11. pagina LIVE: un posto il cui controllo ora non c'è resta salvato (prima veniva cancellato)
        slots = [{"id": "filt:Taglio:0", "type": "k"}, {"id": "xx:Sparito:0", "type": "k"}] + [None] * 14
        app = App(p, {"v3live": json.dumps({"cur": 0, "panels": [{"name": "CONCERTO 1", "n": 8, "slots": slots}]})})
        app.pg.evaluate("() => document.querySelector('.lvnav').click()")
        app.pg.wait_for_timeout(300)
        saved = app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3live')).panels[0].slots.slice(0, 2)")
        check("pagina LIVE aperta: il posto con un controllo assente resta nei dati",
              saved == slots[:2], str(saved))
        check("…e conta solo i posti che funzionano (1 su 8)",
              app.pg.inner_text("#lvCount").startswith("1"), app.pg.inner_text("#lvCount"))
        check("nessun errore JavaScript (parte 9)", not app.errors, "; ".join(app.errors))
        app.close()

        # 12. Poli 8: classici nei banchi 1–5, suoni propri dal banco 6, conversione dei dati vecchi
        fuga = {"n": "FUGA", "p": {"cut": 650, "ar": 3}}
        mine = {"n": "MIO 6-1", "p": {}}
        coro = {"n": "CORO", "p": {}}
        app = App(p, {"v3poly": json.dumps({"cur": 9, "user": {"9": fuga, "40": mine, "13": coro}})})
        app.pg.evaluate("() => volante.setScreen(2)")
        user = app.pg.evaluate("() => volante.polyState.user")
        check("dati vecchi: il 6·1 resta dov'è, i suoni sopra la fabbrica vanno nei posti liberi dal 6·2",
              [user.get(k, {}).get("n") for k in ("40", "41", "42")] == ["MIO 6-1", "FUGA", "CORO"]
              and not any(int(k) < 40 for k in user), str(user.keys()))
        check("…il programma corrente segue il suo suono (FUGA al 6·2)",
              app.pg.evaluate("() => volante.polyState.cur") == 41)
        saved = app.pg.evaluate("() => JSON.parse(localStorage.getItem('v3poly'))")
        check("…e la conversione è salvata subito, una volta sola (layout 2)", saved.get("layout") == 2, str(saved.get("layout")))
        again = app.pg.evaluate("(s) => volante.migratePolyLayout(s)", saved)
        check("…riconvertire dati già convertiti non cambia niente", again == saved)
        many = app.pg.evaluate("() => volante.migratePolyLayout({cur: 0, user: Object.fromEntries([...Array(20).keys()].map((k) => [k, {n: 'S' + k, p: {}}]))})")
        check("20 suoni vecchi finiscono tutti dal banco 6 in poi, senza perderne",
              sorted(int(k) for k in many["user"]) == list(range(40, 60)), str(sorted(many["user"])))
        names = app.pg.evaluate("() => [0, 7, 37, 38, 39].map((i) => volante.polyProgramName(i))")
        check("banchi 1–5: i classici, con i posti 5·7 e 5·8 vuoti",
              names == ["BRASS", "PERCUSSIVE ORGAN", "RESONANCE BELLS", "—", "—"], str(names))
        check("7 banchi: 5 classici e 2 propri", app.pg.evaluate("() => volante.polyBankCount") == 7)
        names = app.pg.evaluate("() => [43, 47, 55].map((i) => volante.polyProgramName(i))")
        check("i posti propri senza suono si chiamano «—»", names == ["—", "—", "—"], str(names))
        app.midi([0xC2, 50, 0], port="sl")
        app.pg.wait_for_timeout(100)
        check("Program Change 50 porta al programma 7·3", app.pg.evaluate("() => volante.polyState.cur") == 50,
              str(app.pg.evaluate("() => volante.polyState.cur")))
        app.pg.evaluate("() => volante.polyOps.swap(41, 50)")
        user = app.pg.evaluate("() => volante.polyState.user")
        check("scambiando FUGA con un posto vuoto: FUGA va al 7·3 e il 6·2 resta vuoto",
              user.get("50", {}).get("n") == "FUGA" and "41" not in user
              and app.pg.evaluate("() => volante.polyProgramName(41)") == "—", str(user.keys()))
        app.pg.evaluate("() => volante.polyOps.copy(52, 50)")
        check("copiando un posto vuoto sul 7·3 il posto torna vuoto",
              "50" not in app.pg.evaluate("() => volante.polyState.user"))
        app.pg.evaluate("() => volante.loadPolyProgram(0)")
        check("un classico si carica con i suoi parametri (BRASS: B un'ottava sopra, sega su A)",
              app.pg.evaluate("() => [volante.polyParams.bFreq, volante.polyParams.aSaw]") == [12, 1])
        app.pg.evaluate("() => volante.loadPolyProgram(56)")
        check("dopo il 7·8 si torna all'1·1", app.pg.evaluate("() => volante.polyState.cur") == 0)
        check("nessun errore JavaScript (parte 10)", not app.errors, "; ".join(app.errors))
        app.close()

        # 14. GESTIONE BANCHI: classici bloccati, banchi propri da aggiungere, spostare, rinominare, eliminare
        user = {"40": {"n": "UNO", "p": {}}, "41": {"n": "DUE", "p": {}}, "48": {"n": "TRE", "p": {}}}
        app = App(p, {"v3poly": json.dumps({"cur": 41, "user": user, "layout": 2})})
        pg = app.pg
        pg.evaluate("() => volante.setScreen(2)")
        pg.evaluate("() => volante.openBankManager('poly')")
        pg.wait_for_timeout(150)
        check("la finestra mostra 7 banchi, 5 con il lucchetto",
              pg.locator(".bmRow").count() == 7 and pg.locator(".bmRow .bmLock").count() == 5)

        def center(sel):
            b = pg.locator(sel).bounding_box()
            return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2

        def drag(a, b):
            x, y = center(a)
            pg.mouse.move(x, y)
            pg.mouse.down()
            pg.mouse.move(x + 20, y + 5, steps=3)
            x2, y2 = center(b)
            pg.mouse.move(x2, y2, steps=8)
            pg.mouse.up()
            pg.wait_for_timeout(150)

        drag('.bmChip[data-pi="40"]', '.bmChip[data-pi="1"]')
        check("un suono tuo non si lascia su un classico",
              pg.evaluate("() => [volante.polyProgramName(40), volante.polyProgramName(1)]") == ["UNO", "LOW STRINGS"])
        drag('.bmChip[data-pi="0"]', '.bmChip[data-pi="42"]')
        check("un classico trascinato su un posto tuo si copia (il classico resta)",
              pg.evaluate("() => [volante.polyProgramName(0), volante.polyProgramName(42)]") == ["BRASS", "BRASS"])
        drag('.bmChip[data-pi="40"]', '.bmChip[data-pi="43"]')
        check("tra posti tuoi i suoni si scambiano",
              pg.evaluate("() => [volante.polyProgramName(40), volante.polyProgramName(43)]") == ["—", "UNO"])
        pg.click(".bmAdd")
        pg.wait_for_timeout(100)
        pg.keyboard.type("live")
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(100)
        check("+ NUOVO BANCO aggiunge il banco 8 e si rinomina subito",
              pg.evaluate("() => [volante.polyBankCount, volante.polyBankOps.name(7)]") == [8, "LIVE"])
        drag('.bmRow[data-bank="7"] .bmGrip', '.bmRow[data-bank="5"]')
        check("trascinando ⋮⋮ il banco LIVE va al posto 6 e i suoi suoni con lui",
              pg.evaluate("() => [volante.polyBankOps.name(5), volante.polyProgramName(51), volante.polyProgramName(56), volante.polyState.cur]")
              == ["LIVE", "UNO", "TRE", 49], str(pg.evaluate("() => [volante.polyBankOps.name(5), volante.polyProgramName(51), volante.polyProgramName(56), volante.polyState.cur]")))
        pg.click('.bmRow[data-bank="5"] [data-a="delete"]')
        check("✕ al primo clic chiede conferma e non elimina", pg.evaluate("() => volante.polyBankCount") == 8)
        pg.click('.bmRow[data-bank="5"] [data-a="delete"]')
        pg.wait_for_timeout(100)
        check("al secondo clic il banco va via e quelli dopo risalgono",
              pg.evaluate("() => [volante.polyBankCount, volante.polyProgramName(43), volante.polyState.cur]") == [7, "UNO", 41])
        saved = pg.evaluate("() => (volante.flushSaves && volante.flushSaves(), JSON.parse(localStorage.getItem('v3poly')))")
        pg.keyboard.press("Escape")
        check("Esc chiude la finestra", not pg.locator("#bankMgr").evaluate("(e) => e.classList.contains('show')"))
        pg.evaluate("() => volante.loadPolyProgram(3)")
        pg.fill("#yName", "PROVA")
        pg.click("#ySave")
        pg.wait_for_timeout(100)
        check("SALVA su un classico va nel primo posto libero dei banchi tuoi (6·1)",
              pg.evaluate("() => [volante.polyState.cur, volante.polyProgramName(40), volante.polyProgramName(3)]")
              == [40, "PROVA", "PERCUSSIVE E. PIANO"])
        pg.evaluate("() => volante.loadPolyProgram(0)")
        pg.click("#ySaveTo")
        pg.click('.yp5p .yprog >> nth=2')
        check("SALVA IN… su un classico non salva e resta in attesa di un posto tuo",
              pg.evaluate("() => volante.polyProgramName(2)") == "MUTED CLAV"
              and pg.locator("#ySaveTo").evaluate("(e) => e.classList.contains('on')"))
        good = {"app": "volante3", "format": 1, "bank": {"instrument": "poly8", "name": "X", "programs": [{"n": "A", "p": {}}, None, 5]}}
        check("un file di banco si legge (posti non validi diventano vuoti)",
              pg.evaluate("(d) => volante.readBankFile(d, 'poly8')", good) == {"instrument": "poly8", "name": "X", "programs": [{"n": "A", "p": {}}, None, None]})
        check("un file di un altro strumento non si legge come banco del Poli 8",
              pg.evaluate("(d) => volante.readBankFile(d, 'mini')", good) is None)
        pg.evaluate("() => volante.setScreen(0)")
        pg.click("#sDisp")
        pg.click(".pdall")
        pg.wait_for_timeout(150)
        check("«TUTTI I PROGRAMMI» del MINI apre la gestione banchi",
              pg.locator("#bankMgr.show .bmTabs button.on").inner_text() == "MINI")
        pg.keyboard.press("Escape")
        pg.evaluate("() => volante.setScreen(2)")
        pg.click("#ylcd")
        pg.click(".pdall")
        pg.wait_for_timeout(150)
        check("«TUTTI I PROGRAMMI» del Poli 8 apre la gestione banchi",
              pg.locator("#bankMgr.show .bmTabs button.on").inner_text() == "POLI 8")
        pg.keyboard.press("Escape")
        check("nessun pulsante ≡ rimasto", pg.locator(".bmOpen").count() == 0)
        pg.evaluate("() => volante.openBankManager('mono')")
        pg.wait_for_timeout(100)
        check("scheda MINI: 5 banchi, si possono aggiungere, SALVA E CARICA visibile",
              pg.locator(".bmRow").count() == 5 and pg.locator(".bmDel").count() == 0
              and pg.locator(".bmAdd").is_visible() and pg.locator(".bmImp").is_visible())
        pg.click(".bmAdd")
        pg.keyboard.type("stranger")
        pg.keyboard.press("Enter")
        pg.wait_for_timeout(100)
        check("+ NUOVO BANCO sul MINI aggiunge il banco 6 con il suo nome",
              pg.evaluate("() => [volante.monoBank.ops.count(), volante.monoBank.ops.bankName(5)]") == [6, "STRANGER"])
        pg.keyboard.press("Escape")
        app.midi([0xC0, 0, 0], port="sl")
        pg.evaluate("() => volante.monoBank.load(47)")
        check("il suono 6·8 si carica", pg.evaluate("() => volante.monoBank.get().cur") == 47)
        pg.reload()
        pg.wait_for_timeout(700)
        check("il banco 6 del MINI resta dopo la riapertura",
              pg.evaluate("() => [volante.monoBank.ops.count(), volante.monoBank.ops.bankName(5)]") == [6, "STRANGER"])
        check("nessun errore JavaScript (parte 12)", not app.errors, "; ".join(app.errors))
        app.close()

        # 15. SALVA E CARICA: un file con 1 banco del Poli 8 e 2 del MINI, posti proposti, trascinamento, export
        import tempfile as _tf
        tmpd = _tf.mkdtemp()
        def sounds(prefix, n):
            return [{"n": f"{prefix}{k}", "p": {"vol": 0.5}} for k in range(n)]
        mixed = os.path.join(tmpd, "colonna.json")
        with open(mixed, "w", encoding="utf-8") as fh:
            json.dump({"app": "volante3", "format": 2, "banks": [
                {"instrument": "poly8", "name": "COLONNA", "programs": sounds("P", 5)},
                {"instrument": "mini", "name": "STRANGER", "programs": sounds("A", 3)},
                {"instrument": "mini", "name": "POLIZIESCO", "programs": sounds("B", 8)}]}, fh)
        one = os.path.join(tmpd, "uno.json")
        with open(one, "w", encoding="utf-8") as fh:
            json.dump({"app": "volante3", "format": 1, "bank": {"instrument": "mini", "name": "X", "programs": sounds("SOLO", 1)}}, fh)
        app = App(p, {"v3poly": json.dumps({"cur": 0, "user": {}, "layout": 2})})
        pg = app.pg

        def open_import(*paths):
            pg.evaluate("() => volante.openTransferWizard()")
            pg.click('.twCard[data-op="import"]')
            pg.click('[data-a="next"]')
            with pg.expect_file_chooser() as fc:
                pg.click('[data-a="pick"]')
            fc.value.set_files(list(paths))
            pg.wait_for_timeout(200)
            pg.click('[data-a="next"]')
            pg.wait_for_timeout(150)

        def drag(a, b):
            pg.locator(b).scroll_into_view_if_needed()
            s, d = pg.locator(a).bounding_box(), pg.locator(b).bounding_box()
            pg.mouse.move(s["x"] + 20, s["y"] + 10)
            pg.mouse.down()
            pg.mouse.move(s["x"] + 45, s["y"] + 20, steps=3)
            pg.mouse.move(d["x"] + d["width"] / 2, d["y"] + d["height"] / 2, steps=8)
            pg.mouse.up()
            pg.wait_for_timeout(200)

        before = pg.evaluate("() => volante.monoBank.get().slots.map((s) => s.n)")
        open_import(mixed)
        check("il file con più strumenti mostra 3 gruppi e 16 suoni",
              pg.locator(".twGroup").count() == 3 and pg.locator(".twItem").count() == 16)
        check("i posti proposti non sostituiscono niente",
              pg.locator(".twSum").inner_text().startswith("16 di 16") and "· 0 " in pg.locator(".twSum").inner_text(),
              pg.locator(".twSum").inner_text())
        check("la striscia dei suoni scorre in orizzontale",
              pg.evaluate("() => { const t = document.querySelector('.twTray'); return t.scrollWidth > t.clientWidth; }"))
        drag('.twItem[data-item="5"]', '.twSlot[data-inst="mini"][data-slot="2"]')
        check("un suono trascinato va nel posto scelto",
              "1·3" in pg.inner_text('.twItem[data-item="5"]'), pg.inner_text('.twItem[data-item="5"]'))
        pg.click('.twItem[data-item="6"]')
        pg.click('.twSlot[data-inst="mini"][data-slot="9"]')
        check("anche clic sul suono e clic sul posto", "2·2" in pg.inner_text('.twItem[data-item="6"]'))
        drag('.twItem[data-item="0"]', '.twSlot[data-inst="mini"][data-slot="0"]')
        check("un suono del Poli 8 non entra nel MINI", "6·1" in pg.inner_text('.twItem[data-item="0"]'))
        pg.click('[data-skip="7"]')
        check("✕ toglie un suono dall'importazione", pg.locator(".twSum").inner_text().startswith("15 di 16"),
              pg.locator(".twSum").inner_text())
        pg.click('[data-a="go"]')
        pg.wait_for_timeout(200)
        got = pg.evaluate("() => [volante.polyProgramName(40), volante.polyProgramName(44), volante.polyBankOps.name(5)]")
        check("il banco del Poli 8 entra nel primo banco tuo vuoto con il suo nome", got == ["P0", "P4", "COLONNA"], str(got))
        got = pg.evaluate("() => [volante.monoBank.ops.name(2), volante.monoBank.ops.name(9), volante.monoBank.ops.count()]")
        check("i suoni spostati a mano sono al loro posto", got[:2] == ["A0", "A1"], str(got))
        got = pg.evaluate("() => { const o = volante.monoBank.ops, k = o.count() - 1; return [o.bankName(k), o.name(k * 8), o.name(k * 8 + 7)]; }")
        check("il banco intero del MINI è un banco nuovo", got == ["POLIZIESCO", "B0", "B7"], str(got))
        after = pg.evaluate("() => volante.monoBank.get().slots.map((s) => s.n)")
        check("gli altri suoni di fabbrica non cambiano",
              [i for i in range(40) if before[i] != after[i]] == [2, 9])
        open_import(one)
        n = pg.evaluate("() => volante.monoBank.ops.count()")
        drag('.twGh[data-group="0"]', '.twNew[data-inst="mini"]')
        pg.click('[data-a="go"]')
        check("trascinando su + NUOVO BANCO si crea il banco",
              pg.evaluate("() => volante.monoBank.ops.count()") == n + 1)
        pg.evaluate("() => volante.openTransferWizard()")
        pg.click('.twCard[data-op="export"]')
        pg.click('[data-a="next"]')
        pg.click('.twCb[data-inst="poly8"][data-bk="5"]')
        pg.click('.twCb[data-inst="mini"][data-bk="0"]')
        pg.click('[data-a="next"]')
        with pg.expect_download() as dl:
            pg.click('[data-a="go"]')
        data = json.loads(pathlib.Path(dl.value.path()).read_text())
        check("esportando i due strumenti il file ha un banco per ciascuno",
              data["format"] == 2 and [b["instrument"] for b in data["banks"]] == ["poly8", "mini"],
              str(data.get("format")))
        # the unchanged classics of a saved file are not imported again (#30)
        classic = pg.evaluate("() => volante.polyBankOps.programs(0)")
        changed = dict(classic[1], n="RITOCCATO")
        classics_file = os.path.join(tmpd, "classics.json")
        for name in ("CLASSICS 1", "CLASSICI 1"):
            with open(classics_file, "w", encoding="utf-8") as fh:
                json.dump({"app": "volante3", "format": 2, "banks": [
                    {"instrument": "poly8", "name": name, "programs": classic},
                    {"instrument": "poly8", "name": "MIEI", "programs": [changed] + [None] * 7}]}, fh)
            open_import(classics_file)
            names = pg.locator(".twItem b").all_inner_texts()
            check(f"i classici di {name} non vengono ricaricati, i suoni propri sì", names == ["RITOCCATO"], str(names))
            pg.click(".twX")
        backup = os.path.join(tmpd, "backup.json")
        pg.evaluate("() => volante.flushSaves()")
        factory = pg.evaluate("() => volante.monoBank.get().slots.slice(32, 40)")
        factory[1] = {"n": "MIO MINI", "p": {"vol": 0.4}, "s": None}
        keys = {"v3poly": json.dumps({"cur": 0, "user": {"9": {"n": "VECCHIO", "p": {"cut": 99}}}}),
                "v3monoBanks": json.dumps({"cur": 0, "slots": [{"n": "—", "p": {}, "s": None}] * 32 + factory})}
        for shape, content in (("nuovo", {"app": "volante3", "format": 1, "data": keys}), ("vecchio", keys)):
            with open(backup, "w", encoding="utf-8") as fh:
                json.dump(content, fh)
            open_import(backup)
            names = pg.locator(".twItem b").all_inner_texts()
            check(f"da un backup ({shape}) arrivano solo i suoni propri",
                  "VECCHIO" in names and "MIO MINI" in names and "Sirena" not in names and "Sparo" not in names, str(names))
            pg.click(".twX")
        check("nessun errore JavaScript (parte 15)", not app.errors, "; ".join(app.errors))
        app.close()

        # 13. i file di factory/: con i dati degli strumenti a null tutto riparte da fabbrica
        import pathlib as _pl
        reset = json.loads((_pl.Path(__file__).parent.parent / "factory/tutti-gli-strumenti-fabbrica.json").read_text())
        app = App(p, reset["data"])
        for sc in (0, 1, 2, 3):
            app.pg.evaluate(f"() => volante.setScreen({sc})")
            app.pg.wait_for_timeout(150)
        check("reset di fabbrica: il Poli 8 riparte senza suoni salvati",
              app.pg.evaluate("() => Object.keys(volante.polyState.user).length") == 0)
        check("nessun errore JavaScript con tutti i dati a null (parte 11)", not app.errors, "; ".join(app.errors))
        app.close()

    # ---------- a saved VOX choice (button removed) is read as the other keyboard ----------
    with sync_playwright() as p:
        app = App(p)
        app.pg.evaluate("() => localStorage.setItem('v3route', JSON.stringify({G: 'VOX'}))")
        app.pg.reload()
        app.pg.wait_for_timeout(700)
        app.pg.click("#start button")
        app.pg.wait_for_timeout(400)
        chosen = app.pg.evaluate("() => document.querySelector('.kbdrow .seg button.on')?.dataset.p")
        check("la vecchia scelta VOX diventa ALTRA", chosen == "ALTRA", str(chosen))
        app.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
