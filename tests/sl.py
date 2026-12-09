"""Test del display della Novation SL MkIII (49SL), con tastiere simulate.

Controlla che il display si accenda da solo: subito se la SL è collegata quando
premi ACCENDI, oppure appena la colleghi dopo. Senza SL non deve succedere niente.

Uso (dalla cartella del repository):
    python tests/sl.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke  # noqa: E402

PAGE = (pathlib.Path(__file__).resolve().parent.parent / "app" / "index.html").as_uri()
RESULTS = []

# toglie la SL dalle porte simulate prima dell'avvio, e prepara una funzione per ricollegarla
WITHOUT_SL = """(() => {
  navigator.requestMIDIAccess().then((a) => {
    const out = a.outputs.get('slout');
    a.outputs.delete('slout');
    window.__plugSl = () => { a.outputs.set('slout', out); if (a.onstatechange) a.onstatechange({ port: out }); };
  });
})();"""


def check(name, ok, detail=""):
    RESULTS.append(ok)
    print(f"{'OK' if ok else 'FALLITO'}: {name}" + (f"  ({detail})" if detail and not ok else ""))


def start(p, with_sl):
    br = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context()
    ctx.add_init_script(smoke.FAKE_MIDI_JS)
    if not with_sl:
        ctx.add_init_script(WITHOUT_SL)
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(PAGE)
    pg.wait_for_timeout(600)
    pg.click("#start button")
    pg.wait_for_timeout(800)
    return br, pg, errors


def sent_texts(pg):
    """Testi leggibili dei messaggi mandati alla SL."""
    out = []
    for m in pg.evaluate("() => window.__midiOut.slice()"):
        b = [int(x) for x in m.split(" ")[-1].split(",")]
        out.append("".join(chr(c) if 32 <= c < 127 else "." for c in b))
    return out


def main() -> int:
    with sync_playwright() as p:
        # 1. SL collegata prima di ACCENDI
        br, pg, errors = start(p, with_sl=True)
        check("nessun pulsante DISPLAY SL nella pagina", pg.query_selector("#slBtn, #slBtnY, .slb") is None)
        check("display acceso da solo dopo ACCENDI", pg.evaluate("() => volante.slDisplayOn && volante.slMk3Active"))
        check("sul display compare VOLANTE MINI", any("VOLANTE.MINI" in t for t in sent_texts(pg)))
        n0 = len(sent_texts(pg))
        pg.wait_for_timeout(4500)
        check("il display si riscrive da solo quando la SL è ferma (per quando premi InControl)",
              len(sent_texts(pg)) > n0)
        n_poly = len(sent_texts(pg))
        pg.evaluate("() => volante.setScreen(2)")
        pg.wait_for_timeout(300)
        after = sent_texts(pg)[n_poly:]
        check("cambiando strumento il display mostra VOLANTE POLI", any("VOLANTE.POLI" in t for t in after))
        check("lo schermo centrale mostra POLI e il banco", any("POLI" in t and "BANCO 1-" in t for t in after))
        n1 = len(sent_texts(pg))
        pg.evaluate("() => volante.loadPolyProgram(9)")
        pg.wait_for_timeout(300)
        nuovi = sent_texts(pg)[n1:]
        nome = pg.evaluate("() => volante.toSlAscii(volante.polyProgramName(9)).toUpperCase().slice(0, 4)")
        check("cambiando programma lo schermo centrale si aggiorna (BANCO 2-2 e il nome)",
              any("BANCO 2-2" in t and nome in t for t in nuovi), nome)
        check("nessun errore JavaScript (SL collegata)", not errors, "; ".join(errors))
        br.close()

        # 2. nessuna SL all'avvio, collegata dopo
        br, pg, errors = start(p, with_sl=False)
        check("senza SL il display resta spento", not pg.evaluate("() => volante.slDisplayOn"))
        check("senza SL non parte nessun messaggio", sent_texts(pg) == [])
        pg.evaluate("() => window.__plugSl()")
        pg.wait_for_timeout(800)
        check("collegando la SL dopo, il display si accende da solo",
              pg.evaluate("() => volante.slDisplayOn && volante.slMk3Active") and any("VOLANTE" in t for t in sent_texts(pg)))
        check("nessun errore JavaScript (SL collegata dopo)", not errors, "; ".join(errors))
        br.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
