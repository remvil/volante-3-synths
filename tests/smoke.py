"""Test di fumo per Volante 3.

Apre app/index.html in Chrome (senza finestra), preme ACCENDI, suona qualche
nota dalla tastiera del computer, avvia e ferma il sequencer, passa da uno
strumento all'altro e batte qualche pad. Fallisce se compare un errore
JavaScript o se manca un elemento principale.

Con --confronta ALTRO.html esegue gli stessi passi anche su un'altra versione
(per esempio quella di main) e controlla che i dati salvati nel browser
(localStorage) siano identici: serve a verificare che un refactor non cambi
il formato dei suoni e delle impostazioni salvate.

Uso (dalla cartella del repository):
    pip install playwright && python -m playwright install chromium
    python tests/smoke.py
    python tests/smoke.py --confronta /percorso/vecchio/index.html
"""
import json
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED_IDS = ["kbd", "tabs", "dock", "play", "bpmV", "mono", "tap", "lock", "scope",
                "padScreen", "polyScreen", "bassScreen"]


def run(html_path: pathlib.Path):
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.add_init_script("Math.random = () => 0.42;")
        page.on("pageerror", lambda e: errors.append(f"errore: {e}"))
        page.on("console", lambda m: errors.append(f"console.error: {m.text}") if m.type == "error" else None)
        page.goto(html_path.resolve().as_uri())
        page.wait_for_timeout(800)
        missing = [i for i in REQUIRED_IDS if page.query_selector(f"#{i}") is None]

        def click(sel):
            el = page.query_selector(sel)
            if el is None or not el.is_visible():
                errors.append(f"non trovato o nascosto: {sel}")
                return
            el.click()
            page.wait_for_timeout(250)

        click("#start button")
        for k in "asdfg":                       # note dalla tastiera del computer
            page.keyboard.down(k); page.wait_for_timeout(120); page.keyboard.up(k)
        click('button[data-v="seq"]')           # modo sequencer
        click("#play"); page.wait_for_timeout(1200); click("#play")
        click('button[data-v="keys"]')
        click("#hToPad")                        # drumpad
        for i in range(3):
            pad = page.query_selector_all("#padScreen .pad")
            if len(pad) > i:
                pad[i].click(); page.wait_for_timeout(150)
        click("#padToPoly")                     # Poli 8
        for k in "asd":
            page.keyboard.down(k)
        page.wait_for_timeout(400)
        for k in "asd":
            page.keyboard.up(k)
        click("#yToBass")                       # basso
        page.keyboard.down("a"); page.wait_for_timeout(200); page.keyboard.up("a")
        click("#bToPad")
        page.wait_for_timeout(2500)             # salvataggio automatico ogni 2 s
        storage = page.evaluate(
            "() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))")
        browser.close()
    return errors, missing, storage


def main() -> int:
    args = sys.argv[1:]
    errors, missing, storage = run(ROOT / "app" / "index.html")
    ok = not errors and not missing
    for e in errors:
        print(e)
    if missing:
        print("elementi mancanti:", ", ".join(missing))
    if "--confronta" in args:
        other = pathlib.Path(args[args.index("--confronta") + 1])
        e2, _, storage2 = run(other)
        if e2:
            print(f"(errori anche nella versione di confronto: {len(e2)})")
        diff = sorted(k for k in set(storage) | set(storage2) if storage.get(k) != storage2.get(k))
        if diff:
            ok = False
            print("dati salvati diversi per:", ", ".join(diff))
            for k in diff:
                print(f"  {k}:\n    nuovo:  {str(storage.get(k))[:200]}\n    altro:  {str(storage2.get(k))[:200]}")
        else:
            print(f"dati salvati identici ({len(storage)} chiavi)")
    print("OK" if ok else "FALLITO")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
