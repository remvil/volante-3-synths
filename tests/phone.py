"""Phone demo view: shown only on a small touch screen held sideways, and drives the full app."""

import pathlib
import sys

from playwright.sync_api import sync_playwright

APP = (pathlib.Path(__file__).parent.parent / "app" / "index.html").as_uri()
failed = []


def check(ok, what):
    print(("ok    " if ok else "ERRORE ") + what)
    if not ok:
        failed.append(what)


with sync_playwright() as p:
    browser = p.chromium.launch()

    phone = browser.new_context(viewport={"width": 915, "height": 412}, is_mobile=True, has_touch=True)
    page = phone.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(APP)
    page.click("#start button")
    page.wait_for_timeout(600)
    view = page.locator("#phoneDemo")
    check(view.is_visible(), "phone sideways: the demo view is shown")
    check(page.locator("#phoneDemo .knob").count() == 6, "six knobs")
    check(page.locator("#phoneDemo .kbd .w").count() == 14, "two octaves")
    outside = page.evaluate(
        """() => [...document.querySelectorAll('#phoneDemo button, #phoneDemo .kwrap, #phoneDemo .kbd')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }).length"""
    )
    check(outside == 0, "nothing is cut off")
    name = page.inner_text("#phoneDemo .pdName")
    page.click("#phoneDemo .pdNext")
    check(page.inner_text("#phoneDemo .pdName") != name, "next sound changes the name")
    value = "#phoneDemo .knob:first-child .kv"
    before = page.inner_text(value)
    box = page.locator("#phoneDemo .knob:first-child .kwrap").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, y - 50, steps=5)
    page.mouse.up()
    check(page.inner_text(value) != before, "the knob changes the cutoff")
    key = page.locator("#phoneDemo .kbd .w").first.bounding_box()
    page.mouse.move(key["x"] + 10, key["y"] + key["height"] - 10)
    page.mouse.down()
    check(page.locator("#phoneDemo .kbd .down").count() == 1, "a pressed key lights up")
    page.mouse.up()
    check(page.locator("#phoneDemo .kbd .down").count() == 0, "and turns off on release")
    page.click("#phoneDemo .pdHold")
    check("on" in page.get_attribute("#hold", "class"), "HOLD drives the HOLD of the app")
    page.click("#phoneDemo .pdHold")
    page.screenshot(path="/tmp/ph/demo.png")
    page.click("#phoneDemo .pdFull")
    check(not view.is_visible(), "the full app can be opened")
    page.click("#phoneDemoBack")
    check(view.is_visible(), "and the demo view comes back")
    page.set_viewport_size({"width": 412, "height": 915})
    page.wait_for_timeout(300)
    check(not view.is_visible(), "upright: no demo view")
    check(not errors, "no page errors " + str(errors))

    desk = browser.new_page(viewport={"width": 1400, "height": 900})
    desk.goto(APP)
    check(not desk.locator("#phoneDemo").is_visible(), "computer: no demo view")
    browser.close()

sys.exit(1 if failed else 0)
