"""Test of the interface languages (src/i18n/).

Checks that every language has the same keys (and the same {1}, {2}… in the texts with variable
parts) as Italian, that choosing English reloads the page in English, and that going back to
Italian works. Then it takes the same tour of the app in Italian and in English
(screens, drumpad EDIT and FX, LEARN, ?, the FX jack menu, the EFFETTI window, BACKUP, SALVA IN,
the LIVE page) and reports every visible text that stays the same in both languages, unless it is
listed in tests/i18n-uguali.txt (names and abbreviations that are right as they are). At the end of
the tour the knob ids must be the same in both languages: they are saved in the MIDI links.

Usage (from the repository folder):
    python tests/i18n.py
"""
import json
import pathlib
import re
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke  # noqa: E402

HERE = pathlib.Path(__file__).resolve().parent
PAGE = (HERE.parent / "app" / "index.html").as_uri()
SAME_OK = HERE / "i18n-uguali.txt"
RESULTS = []

# visible texts (and title, aria-label, placeholder of visible elements); an element counts as
# visible if it is the one under its own center, so texts behind a window or off screen do not count
VISIBLE_TEXTS = """() => { const out = new Set();
  const seen = (el) => {
    if (!el || !el.checkVisibility || !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    for (const r of el.getClientRects()) {
      if (r.width < 1 || r.height < 1 || r.right < 0 || r.left > innerWidth || r.bottom < 0 || r.top > innerHeight) continue;
      const x = Math.min(Math.max(r.left + r.width / 2, 0), innerWidth - 1),
        y = Math.min(Math.max(r.top + Math.min(r.height / 2, 8), 0), innerHeight - 1);
      const h = document.elementFromPoint(x, y);
      if (h && (h === el || el.contains(h) || h.contains(el))) return true;
    }
    return false;
  };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    const p = n.parentElement, t = n.nodeValue.trim();
    if (t && /[A-Za-zÀ-ü]{2}/.test(t) && p && !/SCRIPT|STYLE/.test(p.tagName) && seen(p)) out.add(t);
  }
  document.querySelectorAll('[title],[aria-label],[placeholder]').forEach((el) => {
    if (!seen(el)) return;
    ['title', 'aria-label', 'placeholder'].forEach((a) => {
      const v = el.getAttribute(a);
      if (v && /[A-Za-zÀ-ü]{2}/.test(v)) out.add('@' + a + ': ' + v.trim());
    });
  });
  return [...out]; }"""


def tour(p, lang):
    """The same tour of the app in one language: {place: [visible texts]}."""
    br = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 1440, "height": 900})
    ctx.add_init_script(smoke.FAKE_MIDI_JS)
    ctx.add_init_script(f"localStorage.setItem('v3lang', {json.dumps(lang)})")
    pg = ctx.new_page()
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(PAGE)
    pg.wait_for_timeout(700)
    out = {}

    def grab(name):
        out[name] = pg.evaluate(VISIBLE_TEXTS)

    def click(sel):
        loc = pg.locator(sel).filter(visible=True).first
        if loc.count():
            loc.click()
            pg.wait_for_timeout(350)
            return True
        out.setdefault("(non trovati)", []).append(sel)
        return False

    def screen(s):
        pg.evaluate(f"() => volante.setScreen({s})")
        pg.wait_for_timeout(350)

    grab("avvio")
    pg.click("#start > button")
    pg.wait_for_timeout(900)
    for s in range(4):
        screen(s)
        grab(f"schermata {s}")
    screen(1)
    if click("#pEdit"):
        grab("drumpad EDIT")
        click("#pDone")
    if click("#pFx"):
        grab("drumpad FX")
        pg.keyboard.press("Escape")
    screen(0)
    if click("#midiS"):
        grab("LEARN")
        click("#midiS")
    if click(".kbhelp"):
        grab("? tastiere")
        pg.keyboard.press("Escape")
        pg.wait_for_timeout(250)
    if click(".fxjack > button"):
        grab("menu della presa FX")
        pg.mouse.click(5, 895)
    for t in ("strip", "recho", "drum"):
        pg.evaluate(f"() => volante.vFx.open('{t}')")
        pg.wait_for_timeout(300)
        grab(f"finestra EFFETTI {t}")
    click("#fxClose")
    if click("#mSaveIn"):
        grab("SALVA IN")
        click("#mSaveIn")
    if click(".lvnav"):
        grab("pagina LIVE")
        if click(".sladdnote"):
            grab("LIVE, post-it")
        if click(".slpiece.add"):
            grab("LIVE, modifica del pezzo")
            click(".slpick")
            grab("LIVE, scelta del programma")
            click(".slrow .btn >> nth=0")
        if click(".slbackup"):
            grab("BACKUP")
            if click("#bkMenu .row button"):
                grab("BACKUP, esporta")
                click("#bkOv [data-a=x]")
    out["(errori)"] = errors
    out["(ids)"] = pg.evaluate("""() => [...new Set([...Object.keys(volante.knobRegistry),
      ...[...document.querySelectorAll('[data-kid]')].map((e) => e.dataset.kid)])].sort()""")
    br.close()
    return out


def same_ok():
    """Texts allowed to stay the same, from tests/i18n-uguali.txt: (exact set, regex list)."""
    exact, rx = set(), []
    for line in SAME_OK.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        if line.startswith("re:"):
            rx.append(re.compile(line[3:]))
        else:
            exact.add(line)
    return exact, rx


# numbers and units of measure: the same in every language
NUMBERS = re.compile(r"^[\d\s.,:;%+\-−±/·×()]*(ms|s|Hz|kHz|dB|ct|st|bpm|oct)?[\d\s.,%·±]*$", re.I)


def untranslated(it, en):
    """Visible texts that are the same in Italian and English and not allowed in i18n-uguali.txt."""
    exact, rx = same_ok()
    found = {}
    for place, texts in en.items():
        if place.startswith("("):
            continue
        for t in set(texts) & set(it.get(place, [])):
            bare = re.sub(r"^@(title|aria-label|placeholder): ", "", t)
            if NUMBERS.match(bare):
                continue
            if t in exact or bare in exact or any(r.match(bare) for r in rx):
                continue
            found.setdefault(t, place)
    return found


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
            bad = pg.evaluate(f"() => volante.i18n.checkPlaceholders('{code}')")
            check(f"language '{code}' has the same {{1}}, {{2}}… as Italian", not bad, ", ".join(bad[:5]))
        names = pg.evaluate("() => [...document.querySelectorAll('#start .lang button')].map(b => b.textContent)")
        check("one button per language under POWER ON", names == pg.evaluate(
            "() => Object.values(volante.i18n.LANGUAGES).map(L => L.code.toUpperCase())"), str(names))

        with pg.expect_navigation():
            pg.click("#start .lang button[data-l=en]")
        pg.wait_for_timeout(600)
        check("choosing English reloads the page in English", "POWER ON" in pg.inner_text("#start"))
        check("the EN button is lit", pg.evaluate(
            "() => document.querySelector('#start .lang button[data-l=en]').classList.contains('on')"))
        pg.click("#start button")
        pg.wait_for_timeout(1000)
        # the instrument names (MINI, SAMP, POLI, BASS) are the same in every language: the
        # subtitle of the header is what changes
        check("header subtitle in English", pg.evaluate(
            "() => document.querySelector('.brand small').textContent.startsWith('MONOPHONIC SYNTHESIZER')"))
        check("text with variable parts from t()", pg.evaluate(
            "() => volante.i18n.t('fmt.programSaved', '1·2', 'X') === 'Program 1·2 saved: X'"))
        check("factory names shown in English (MOTORE, OTTONI 5)", pg.evaluate(
            "() => volante.i18n.tName('MOTORE') === 'MOTOR' && volante.i18n.tName('OTTONI 5') === 'BRASS 5'"
            " && volante.i18n.tName('MIO SUONO') === 'MIO SUONO'"))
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
            "() => document.querySelector('.brand small').textContent.startsWith('SINTETIZZATORE MONOFONICO')"))
        check("no JavaScript errors", not errors, "; ".join(errors))
        br.close()

        # the same tour in Italian and in English: nothing must stay in Italian
        it, en = tour(p, "it"), tour(p, "en")
        missing = sorted(set(it.get("(non trovati)", [])) | set(en.get("(non trovati)", [])))
        check("the tour reaches every place", not missing, ", ".join(missing))
        check("no JavaScript errors during the tour", not it["(errori)"] and not en["(errori)"],
              "; ".join(it["(errori)"] + en["(errori)"]))
        diff = sorted(set(it["(ids)"]) ^ set(en["(ids)"]))
        check(f"the same knob ids in Italian and in English ({len(it['(ids)'])})", it["(ids)"] and not diff,
              ", ".join(diff[:8]))
        left = untranslated(it, en)
        check(f"no Italian text left in English ({sum(len(v) for k, v in en.items() if not k.startswith('('))} texts seen)",
              not left, "\n    " + "\n    ".join(f"[{p_}] {t}" for t, p_ in sorted(left.items(), key=lambda x: x[1])))
        seen = {t for k, v in en.items() if not k.startswith("(") for t in v}
        for want in ("Attack A", "LFO rate", "Level 1", "EXPORT BACKUP", "MINI · sound, sequencer, banks",
                     "@title: Drag onto another sound to swap them · Alt to copy", "OTHER"):
            check(f"English text on the page: {want}", want in seen)

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
