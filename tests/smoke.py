"""Test di fumo: apre app/index.html in Chrome e controlla che la pagina
si carichi senza errori JavaScript e che gli elementi principali esistano.

Uso (dalla cartella del repository):
    pip install playwright && python -m playwright install chromium
    python tests/smoke.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGE = (ROOT / "app" / "index.html").as_uri()

# Elementi che devono esistere dopo il caricamento (id presi dall'app).
REQUIRED_IDS = ["kbd", "tabs", "dock", "play", "bpmV", "mono", "tap", "lock", "scope"]


def main() -> int:
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        page = browser.new_page()
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("console", lambda m: errors.append(f"console.error: {m.text}") if m.type == "error" else None)
        page.goto(PAGE)
        page.wait_for_timeout(1500)
        missing = [i for i in REQUIRED_IDS if page.query_selector(f"#{i}") is None]
        browser.close()

    ok = not errors and not missing
    for e in errors:
        print(e)
    if missing:
        print("elementi mancanti:", ", ".join(missing))
    print("OK: pagina caricata senza errori" if ok else "FALLITO")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
