"""Test of the interface languages (src/i18n/).

Checks that every language has the same keys as Italian, that choosing English translates the
interface, that the texts appearing later are translated too, and that going back to Italian
restores the original texts.

Usage (from the repository folder):
    python tests/i18n.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke  # noqa: E402

PAGE = (pathlib.Path(__file__).resolve().parent.parent / "app" / "index.html").as_uri()
RESULTS = []


def check(name, ok, detail=""):
    RESULTS.append(bool(ok))
    print(("OK: " if ok else "NO: ") + name + (f" ({detail})" if detail and not ok else ""))


def main() -> int:
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = br.new_context()
        ctx.add_init_script(smoke.FAKE_MIDI_JS)
        pg = ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(PAGE)
        pg.wait_for_timeout(600)

        for code in pg.evaluate("() => Object.keys(volante.i18n.LANGUAGES)"):
            c = pg.evaluate(f"() => volante.i18n.checkLanguage('{code}')")
            check(f"language '{code}' has the same keys as Italian", not c["missing"] and not c["extra"],
                  f"missing {c['missing'][:5]}, extra {c['extra'][:5]}")
        names = pg.evaluate("() => [...document.querySelectorAll('#start .lang button')].map(b => b.textContent)")
        check("one button per language under POWER ON", names == pg.evaluate(
            "() => Object.values(volante.i18n.LANGUAGES).map(L => L.name)"), str(names))

        pg.click("#start .lang button[data-l=en]")
        pg.wait_for_timeout(200)
        check("POWER ON in English", "POWER ON" in pg.inner_text("#start"))
        pg.click("#start button")
        pg.wait_for_timeout(1000)
        check("BASSO button becomes BASS", pg.evaluate(
            "() => [...document.querySelectorAll('header .navseg button')].some(b => b.textContent === 'BASS')"))
        pg.evaluate("() => volante.toast('Annullato')")
        pg.wait_for_timeout(200)
        check("a message appearing later is translated too", pg.evaluate(
            "() => document.body.innerText.includes('Cancelled')"))
        pg.evaluate("() => volante.setScreen(2)")
        pg.wait_for_timeout(300)
        check("Poli 8 subtitle in English", pg.evaluate(
            "() => document.body.innerText.includes('POLYPHONIC · 8 VOICES')"))
        check("text with variable parts (PROGRAM · …)", pg.evaluate(
            "() => document.body.innerText.includes('PROGRAM · ')"))
        check("effect texts follow the language", pg.evaluate(
            "() => volante.i18n.t('effects.rEcho.springOnly') === 'spring only'"))

        pg.evaluate("() => { localStorage.setItem('v3lang', 'it'); }")
        pg.reload()
        pg.wait_for_timeout(600)
        pg.click("#start button")
        pg.wait_for_timeout(1000)
        check("back to Italian after reload", pg.evaluate(
            "() => [...document.querySelectorAll('header .navseg button')].some(b => b.textContent === 'BASSO')"))
        check("no JavaScript errors", not errors, "; ".join(errors))
        br.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
