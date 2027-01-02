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
    check(page.locator("#phoneDemo .pdInst.open .pdPage.on .knob").count() == 6, "six knobs on the first page")
    check(page.locator("#phoneDemo .pdInst.open .kbd .w").count() == 14, "two octaves")
    outside = page.evaluate(
        """() => [...document.querySelectorAll('#phoneDemo button, #phoneDemo .kwrap, #phoneDemo .kbd')]
        .filter(e => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 }).length"""
    )
    check(outside == 0, "nothing is cut off")
    name = page.inner_text("#phoneDemo .pdInst.open .pdName")
    page.click("#phoneDemo .pdInst.open .pdNext")
    check(page.inner_text("#phoneDemo .pdInst.open .pdName") != name, "next sound changes the name")
    value = "#phoneDemo .pdInst.open .pdPage.on .knob:first-child .kv"
    before = page.inner_text(value)
    box = page.locator("#phoneDemo .pdInst.open .pdPage.on .knob:first-child .kwrap").bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x, y - 50, steps=5)
    page.mouse.up()
    check(page.inner_text(value) != before, "the knob changes the cutoff")
    key = page.locator("#phoneDemo .pdInst.open .kbd .w").first.bounding_box()
    page.mouse.move(key["x"] + 10, key["y"] + key["height"] - 10)
    page.mouse.down()
    check(page.locator("#phoneDemo .pdInst.open .kbd .down").count() == 1, "a pressed key lights up")
    page.mouse.up()
    check(page.locator("#phoneDemo .pdInst.open .kbd .down").count() == 0, "and turns off on release")
    page.click("#phoneDemo .pdInst.open .pdHold")
    check("on" in page.get_attribute("#hold", "class"), "HOLD drives the HOLD of the app")
    page.click("#phoneDemo .pdInst.open .pdHold")

    def swipe(dx):
        r = page.locator("#phoneDemo .pdInst.open .pdPage.on .kwrap").first.bounding_box()
        x, y = r["x"] + r["width"] / 2, r["y"] + r["height"] / 2
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + dx, y + 4, steps=8)
        page.mouse.up()

    tab = "#phoneDemo .pdInst.open .pdTabs button.on"
    page.wait_for_timeout(400)  # not a double tap on the knob just turned
    first = page.inner_text(value)
    swipe(-150)
    check(page.inner_text(tab) == "OSC 1", "swipe left: next page")
    swipe(150)
    check(page.inner_text(tab) == "LIVE", "swipe right: previous page")
    check(page.inner_text(value) == first, "a swipe does not turn the knob")
    tabs = page.locator("#phoneDemo .pdInst.open .pdTabs button")
    check(tabs.count() == 6, "six pages")
    for i in range(6):
        tabs.nth(i).click()
        cut = page.evaluate(
            """() => [...document.querySelectorAll('#phoneDemo .pdInst.open .pdPage.on button, #phoneDemo .pdInst.open .pdPage.on .knob')]
            .filter(e => { const r = e.getBoundingClientRect(), s = e.closest('.pdPage').getBoundingClientRect();
              return r.right > s.right + 1 || r.left < s.left - 1 || r.bottom > s.bottom + 1 || r.top < s.top - 1 }).length"""
        )
        check(cut == 0, "page %d fits" % (i + 1))
        page.screenshot(path="/tmp/ph/page%d.png" % i)
    tabs.nth(1).click()
    page.click("#phoneDemo .pdInst.open .pdPage.on .pdWaves button[data-v=square]")
    check(page.evaluate("() => document.querySelector('#oscs .oscrow button[data-v=square]').classList.contains('on')"),
          "the wave of OSC 1 is changed in the app")
    page.click("#phoneDemo .pdInst.open .pdPage.on .pdSwitch")
    check(page.evaluate("() => !document.querySelector('.rocker').classList.contains('on')"), "OSC 1 is turned off")
    page.click("#phoneDemo .pdInst.open .pdPage.on .pdSwitch")
    tabs.nth(0).click()
    page.click("#phoneDemo .pdInst.open .pdGo:not(.on)")
    page.wait_for_timeout(900)
    check(page.locator("#phoneDemo .pdPOLI").is_visible(), "POLI: its demo view is shown")
    check(tabs.count() == 7, "POLI: seven pages")
    for i in range(7):
        tabs.nth(i).click()
        cut = page.evaluate(
            """() => [...document.querySelectorAll('#phoneDemo .pdInst.open .pdPage.on button, #phoneDemo .pdInst.open .pdPage.on .knob')]
            .filter(e => { const r = e.getBoundingClientRect(), s = e.closest('.pdPage').getBoundingClientRect();
              return r.right > s.right + 1 || r.left < s.left - 1 || r.bottom > s.bottom + 1 || r.top < s.top - 1 }).length"""
        )
        check(cut == 0, "POLI page %d fits" % (i + 1))
        page.screenshot(path="/tmp/ph/poly%d.png" % i)
    name = page.inner_text("#phoneDemo .pdInst.open .pdName")
    page.click("#phoneDemo .pdInst.open .pdNext")
    check(page.inner_text("#phoneDemo .pdInst.open .pdName") != name, "POLI: next program")
    key = page.locator("#phoneDemo .pdInst.open .kbd .w").first.bounding_box()
    page.mouse.move(key["x"] + 10, key["y"] + key["height"] - 10)
    page.mouse.down()
    check(page.locator("#phoneDemo .pdInst.open .kbd .down").count() == 1, "POLI: a pressed key lights up")
    page.mouse.up()
    tabs.nth(1).click()
    saw = "#phoneDemo .pdInst.open .pdPage.on .pdSwitch >> nth=0"
    was = "on" in page.get_attribute(saw, "class")
    page.click(saw)
    check(("on" in page.get_attribute(saw, "class")) != was, "POLI: a switch of OSC A changes")
    page.click("#phoneDemo .pdInst.open .pdGo:not(.on)")
    page.click("#phoneDemo .pdInst.open .pdFull")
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
