"""Test automatico di Volante.

Apre app/index.html in Chrome (senza finestra) e fa quello che farebbe una
persona: preme ACCENDI, suona note dalla tastiera del computer, avvia e ferma
il sequencer, gira manopole e cambia forme d'onda nel Synth, apre EDIT del
drumpad e cambia un pad, gira manopole del Poli 8 e del basso, batte i pad.
Simula anche due tastiere MIDI (MPK Mini e SL MkIII): note, manopole, pitch
bend, un collegamento con LEARN e il display della SL.
Fallisce se compare un errore JavaScript o se manca un elemento principale.

Esporta anche la pagina LIVE (le scalette, v3setlist) con BACKUP, la cambia e la
reimporta con IMPORTA: deve tornare identica.

Con --confronta ALTRO.html fa anche:
  1. gli stessi passi sull'altra versione (per esempio quella di main), e
     controlla che i dati salvati siano identici: localStorage e IndexedDB
     (dove stanno i campioni dei pad), e che i messaggi mandati alla SL
     siano gli stessi;
  2. il caricamento incrociato: i dati salvati dall'altra versione vengono
     aperti con questa, e viceversa; dopo il caricamento e un nuovo
     salvataggio non deve cambiare niente. Così si sa che suoni e
     impostazioni passano da una versione all'altra senza perdite.

Uso (dalla cartella del repository):
    pip install playwright && python -m playwright install chromium
    python tests/smoke.py
    python tests/smoke.py --confronta /percorso/di/main/app/index.html
    python tests/smoke.py --lingua en --confronta ...   (gli stessi passi in inglese)
"""
import json
import math
import pathlib
import struct
import sys
import tempfile

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
REQUIRED_IDS = ["kbd", "tabs", "dock", "play", "bpmV", "mono", "tap", "lock", "scope",
                "padScreen", "polyScreen", "bassScreen"]

def make_wav(path: pathlib.Path):
    """Un campione di prova: mezzo secondo di La a 440 Hz, 16 bit mono."""
    rate, n = 22050, 11025
    frames = b"".join(struct.pack("<h", int(12000 * math.sin(2 * math.pi * 440 * i / rate))) for i in range(n))
    header = struct.pack("<4sI4s4sIHHIIHH4sI", b"RIFF", 36 + len(frames), b"WAVE", b"fmt ", 16, 1, 1,
                         rate, rate * 2, 2, 16, b"data", len(frames))
    path.write_bytes(header + frames)


# Legge tutto quello che l'app ha salvato: localStorage e il database dei campioni.
DUMP_JS = """async () => {
  const flush = window.volante ? volante.flushSaves : window.flushSaves;
  if (typeof flush === 'function') flush();
  const ls = Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]));
  const idb = await new Promise(res => {
    const r = indexedDB.open('volante3', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('s');
    r.onerror = () => res({});
    r.onsuccess = () => {
      const db = r.result, out = {};
      const st = db.transaction('s', 'readonly').objectStore('s');
      const c = st.openCursor();
      c.onsuccess = async () => {
        const cur = c.result;
        if (!cur) { db.close(); return res(out); }
        const v = cur.value;
        let desc = typeof v;
        if (v instanceof Blob) desc = 'blob:' + v.size + ':' + v.type;
        else if (v instanceof ArrayBuffer) desc = 'buf:' + v.byteLength;
        else if (v && typeof v === 'object') desc = JSON.stringify(v).slice(0, 2000);
        out[String(cur.key)] = desc;
        cur.continue();
      };
    };
  });
  return { ls, idb };
}"""

# Tastiere MIDI simulate: una MPK Mini e una Novation SL MkIII. Quello che l'app
# manda alle uscite (per esempio i messaggi per il display della SL) finisce in
# window.__midiOut; window.__midiSend(porta, [byte...]) simula un controllo mosso.
FAKE_MIDI_JS = """(() => {
  const log = [];
  window.__midiOut = log;
  const port = (id, name, type) => ({
    id, name, type, manufacturer: 'test', version: '1', state: 'connected', connection: 'open',
    onmidimessage: null, onstatechange: null,
    addEventListener() {}, removeEventListener() {},
    open() { return Promise.resolve(this); }, close() { return Promise.resolve(this); },
    send(d) { log.push(name + ' ' + Array.from(d).join(',')); }, clear() {},
  });
  const ins = new Map([['mpk', port('mpk', 'MPK mini 3', 'input')],
                       ['sl', port('sl', 'Novation SL MkIII SL MkIII MIDI', 'input')]]);
  const outs = new Map([['slout', port('slout', 'Novation SL MkIII SL MkIII InControl', 'output')]]);
  const access = { inputs: ins, outputs: outs, sysexEnabled: true, onstatechange: null,
                   addEventListener() {}, removeEventListener() {} };
  Object.defineProperty(navigator, 'requestMIDIAccess', { value: () => Promise.resolve(access), configurable: true });
  window.__midiSend = (id, bytes) => {
    const p = ins.get(id);
    const ev = { data: new Uint8Array(bytes), currentTarget: p, target: p, timeStamp: performance.now() };
    if (p.onmidimessage) p.onmidimessage(ev);
  };
  // stacca (plugged=false) o ricollega una porta finta
  window.__midiPlug = (id, plugged) => { ins.get(id).state = plugged ? 'connected' : 'disconnected'; };
})();"""


# Prima del caricamento: rimette nel browser i dati salvati da un'altra versione.
PRELOAD_JS = """(data) => {
  if (sessionStorage.getItem('__preloaded')) return;
  sessionStorage.setItem('__preloaded', '1');
  localStorage.clear();
  for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
}"""


LANG = None  # --lingua en: la lingua scelta prima del caricamento (v3lang)


def run(html_path: pathlib.Path, actions=True, preload=None):
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        ctx = browser.new_context(viewport={"width": 1440, "height": 900})
        ctx.add_init_script("Math.random = () => 0.42;")
        ctx.add_init_script(FAKE_MIDI_JS)
        if LANG:
            ctx.add_init_script(f"localStorage.getItem('v3lang') || localStorage.setItem('v3lang', {json.dumps(LANG)});")
        if preload is not None:
            ctx.add_init_script(f"({PRELOAD_JS})({json.dumps(preload)});")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"errore: {e}"))
        page.on("console", lambda m: errors.append(f"console.error: {m.text}") if m.type == "error" else None)
        page.goto(html_path.resolve().as_uri())
        page.wait_for_timeout(800)
        missing = [i for i in REQUIRED_IDS if page.query_selector(f"#{i}") is None]

        def click(sel, required=True):
            el = page.query_selector(sel)
            if el is None or not el.is_visible():
                if required:
                    errors.append(f"non trovato o nascosto: {sel}")
                return False
            el.click()
            page.wait_for_timeout(250)
            return True

        def turn_knobs(scope, count, dy):
            """Gira le prime manopole visibili di una schermata trascinandole in su o in giù."""
            knobs = [k for k in page.query_selector_all(f"{scope} .knob") if k.is_visible()][:count]
            if not knobs:
                errors.append(f"nessuna manopola visibile in {scope}")
            for k in knobs:
                box = k.bounding_box()
                x, y = box["x"] + box["width"] / 2, box["y"] + min(25, box["height"] / 2)
                page.mouse.move(x, y)
                page.mouse.down()
                page.mouse.move(x, y + dy, steps=4)
                page.mouse.up()
                page.wait_for_timeout(60)

        def play(keys, hold=120):
            for k in keys:
                page.keyboard.down(k)
                page.wait_for_timeout(hold)
                page.keyboard.up(k)

        click("#start button")
        if actions:
            # Synth
            play("asdfg")
            fader = next((f for f in page.query_selector_all(".mfad .mtrack") if f.is_visible()), None)
            if fader:  # volume master all'80% circa
                box = fader.bounding_box()
                page.mouse.click(box["x"] + box["width"] * 0.67, box["y"] + box["height"] / 2)
            else:
                errors.append("fader MASTER non trovato")
            turn_knobs("body", 6, -30)
            for b in page.query_selector_all('.seg button[data-v="square"]')[:1]:
                if b.is_visible():
                    b.click()
            click('button[data-v="seq"]')
            click("#play")
            page.wait_for_timeout(1200)
            click("#play")
            click('button[data-v="keys"]')
            # Drumpad
            click("#hToPad")
            pads = page.query_selector_all("#padScreen .pad")
            for i in range(min(3, len(pads))):
                pads[i].click()
                page.wait_for_timeout(150)
            if click("#pEdit", required=False):
                turn_knobs("#padScreen", 4, -25)
                # carica un campione sul pad selezionato (finisce in IndexedDB)
                wav = pathlib.Path(tempfile.gettempdir()) / "volante-test-la440.wav"
                make_wav(wav)
                page.set_input_files('input[type=file][accept^="audio"]', str(wav))
                page.wait_for_timeout(1000)
                click("#pDone", required=False)
            # Poli 8
            click("#padToPoly")
            for k in "asd":
                page.keyboard.down(k)
            page.wait_for_timeout(400)
            for k in "asd":
                page.keyboard.up(k)
            turn_knobs("#polyScreen", 5, -30)
            # Basso
            click("#yToBass")
            play("a", 200)
            turn_knobs("#bassScreen", 4, 25)
            click("#bToPad")
            # MIDI: note, manopole, pitch bend, LEARN e display SL
            click("#toSynth")

            def midi(port, *msgs):
                for m in msgs:
                    page.evaluate("([p, m]) => window.__midiSend(p, m)", [port, m])
                    page.wait_for_timeout(60)

            midi("mpk", [0x90, 60, 100], [0x90, 64, 90], [0x80, 60, 0], [0x80, 64, 0])
            midi("mpk", [0xB0, 21, 90], [0xB0, 22, 30], [0xB0, 1, 64], [0xE0, 0, 96], [0xE0, 0, 64])
            if click("#midiS", required=False):          # LEARN acceso
                knob = next((k for k in page.query_selector_all("body .knob") if k.is_visible()), None)
                if knob:
                    knob.click()
                    page.wait_for_timeout(200)
                midi("mpk", [0xB0, 30, 64], [0xB0, 30, 70])
                page.wait_for_timeout(300)
                for b in page.query_selector_all("button[data-y]"):  # CONFERMA, se chiede di sostituire
                    if b.is_visible():
                        b.click()
                click("#midiS", required=False)           # LEARN spento
            midi("mpk", [0xB0, 30, 100])
            page.wait_for_timeout(800)                     # il display della SL si accende da solo
            midi("sl", [0xB0, 21, 70], [0x90, 48, 100], [0x80, 48, 0])
            click("#hToPoly")
            midi("mpk", [0x90, 60, 100], [0x90, 67, 100])
            page.wait_for_timeout(300)
            midi("mpk", [0x80, 60, 0], [0x80, 67, 0], [0xB0, 21, 40])
            click("#yToBass")
            midi("mpk", [0x90, 40, 100], [0x80, 40, 0], [0xB0, 21, 50])
            click("#bToPad")
            midi("mpk", [0x99, 36, 100], [0x89, 36, 0])
            page.wait_for_timeout(500)
        page.wait_for_timeout(2500)  # i salvataggi automatici aspettano qualche istante
        data = page.evaluate(DUMP_JS)
        data["midi"] = page.evaluate("window.__midiOut ? window.__midiOut.slice() : []")
        browser.close()
    return errors, missing, data


# Una scaletta con un pezzo bloccato, un post-it attaccato e uno spostato sugli strumenti.
SETLIST = {
    "v": 1, "cur": 1, "column": True, "seq": 7, "hidden": {"2:3": True},
    "sets": [
        {"id": 1, "name": "CONCERTO 1", "lock": False, "notes": [],
         "pieces": [{"id": 3, "name": "FUGA", "ref": {"inst": 2, "i": 0, "n": "?", "fp": 1}}]},
        {"id": 2, "name": "TOUR", "lock": True,
         "pieces": [{"id": 4, "name": "SOLO", "ref": {"inst": 0, "i": 1, "n": "?", "fp": 2}}],
         "notes": [{"id": 5, "text": "attacco piano", "color": "blue", "on": [4],
                    "pos": {"x": 0.1, "y": 0.2, "w": 0.2, "h": 0.15}}]},
    ],
}


def setlist_backup(html_path: pathlib.Path):
    """v3setlist esce con BACKUP › ESPORTA (gruppo LIVE) e torna uguale con IMPORTA, dopo un cambio."""
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        ctx.add_init_script(f"({PRELOAD_JS})({json.dumps({'v3setlist': json.dumps(SETLIST)})});")
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"errore: {e}"))
        page.goto(html_path.resolve().as_uri())
        page.wait_for_timeout(800)
        page.click("#start button")
        page.wait_for_timeout(500)
        read = "() => localStorage.getItem('v3setlist')"
        live_group = page.evaluate("() => volante.i18n.t('check.groupLive')")

        def open_live():
            page.click("header .lvnav")
            page.wait_for_timeout(300)

        def choose_live_and_confirm():
            page.wait_for_selector("#bkOv")
            page.click('#bkOv [data-a="none"]')
            page.locator("#bkOv label", has_text=live_group).locator("input").check()
            page.click('#bkOv [data-a="ok"]')

        open_live()
        saved = page.evaluate(read)
        page.click(".slbackup")
        page.locator("#bkMenu .btn").nth(0).click()  # ESPORTA
        with page.expect_download() as dl:
            choose_live_and_confirm()
        exported = json.loads(pathlib.Path(dl.value.path()).read_text())["data"]
        if exported.get("v3setlist") != saved:
            errors.append(f"il backup non contiene la scaletta salvata: {str(exported.get('v3setlist'))[:120]}")
        if any(k not in ("v3setlist", "v3live", "v3lock", "v3lvShow") for k in exported):
            errors.append(f"il gruppo LIVE esporta altre chiavi: {sorted(exported)}")

        page.click(".sltab >> nth=0")  # la prima scaletta non è bloccata
        page.locator(".slbar .btn", has_text="+").click()  # una scaletta in più: i dati cambiano
        page.wait_for_timeout(200)
        if page.evaluate(read) == saved:
            errors.append("la scaletta non è cambiata prima dell'importazione")
        backup = pathlib.Path(tempfile.gettempdir()) / "volante-test-setlist.json"
        backup.write_text(json.dumps({"app": "volante3", "format": 1, "data": exported}))
        page.click(".slbackup")
        with page.expect_file_chooser() as fc:
            page.locator("#bkMenu .btn").nth(1).click()  # IMPORTA
        fc.value.set_files(str(backup))
        with page.expect_navigation():  # dopo l'importazione l'app si ricarica
            choose_live_and_confirm()
        page.wait_for_timeout(800)
        if page.evaluate(read) != saved:
            errors.append(f"dopo l'importazione la scaletta è diversa: {str(page.evaluate(read))[:120]}")
        page.click("#start button")
        page.wait_for_timeout(500)
        open_live()
        tabs = page.locator(".sltab").all_inner_texts()
        if tabs != ["CONCERTO 1", "TOUR"]:
            errors.append(f"le scalette reimportate nella pagina LIVE: {tabs}")
        browser.close()
    return errors


# Differenze volute rispetto alla V2.8.0 (main): non contano come errori.
IGNORED_KEYS = {
    "v3sl": "pulsante DISPLAY SL tolto: il display della SL MkIII si accende da solo",
}


def compare(a, b, label_a, label_b):
    """Righe che descrivono le differenze tra due raccolte di dati salvati."""
    out = []
    # Messaggi alla SL: questa versione riscrive il display ogni pochi secondi e lo accende
    # da sola, quindi ne manda di più. Ogni messaggio diverso mandato dall'altra versione
    # deve però comparire anche qui.
    ma, mb = a.get("midi"), b.get("midi")
    if ma is not None and mb is not None:
        missing = sorted(set(mb) - set(ma))
        if missing:
            out.append(f"  {len(missing)} messaggi alla tastiera mandati da «{label_b}» e non da «{label_a}»")
            out.append(f"    per esempio: {missing[0][:150]}")
    for part in ("ls", "idb"):
        da, db = a[part], b[part]
        for k in sorted(set(da) | set(db)):
            if part == "ls" and k in IGNORED_KEYS:
                continue
            if da.get(k) != db.get(k):
                out.append(f"  {part}:{k}\n    {label_a}: {str(da.get(k))[:160]}\n    {label_b}: {str(db.get(k))[:160]}")
    return out


def report(title, errors):
    for e in errors:
        print(f"  {e}")
    print(f"{'OK' if not errors else 'FALLITO'}: {title}")
    return not errors


def main() -> int:
    global LANG
    args = sys.argv[1:]
    if "--lingua" in args:
        LANG = args[args.index("--lingua") + 1]
    here = ROOT / "app" / "index.html"
    errors, missing, data = run(here)
    if missing:
        errors.append("elementi mancanti: " + ", ".join(missing))
    if not data["midi"]:
        errors.append("nessun messaggio alla SL MkIII: il display non si è acceso da solo")
    ok = report(f"uso dell'app ({len(data['ls'])} voci in localStorage, {len(data['idb'])} in IndexedDB, "
                f"{len(data['midi'])} messaggi MIDI in uscita)", errors)
    try:
        e4 = setlist_backup(here)
    except Exception as e:  # a missing button or group stops the steps: it is a failure, not a crash
        e4 = [f"interrotto: {str(e).splitlines()[0]}"]
    ok &= report("le scalette (v3setlist) escono con BACKUP e tornano uguali con IMPORTA", e4)

    if "--confronta" in args:
        other = pathlib.Path(args[args.index("--confronta") + 1])
        e2, _, data2 = run(other)
        if e2:
            print(f"  (la versione di confronto ha {len(e2)} errori)")
        ok &= report("stessi dati salvati dopo gli stessi passi", compare(data, data2, "questa", "altra"))

        # Dati dell'altra versione aperti con questa, e viceversa.
        for src_label, src_data, path, dst_label in (("altra", data2, here, "questa"), ("questa", data, other, "altra")):
            e3, _, back = run(path, actions=False, preload=src_data["ls"])
            diff = compare({"ls": src_data["ls"], "idb": {}}, {"ls": back["ls"], "idb": {}}, src_label, "riaperti")
            ok &= report(f"dati salvati con «{src_label}» aperti con «{dst_label}» senza perdite", e3 + diff)

    print("TUTTO OK" if ok else "CI SONO PROBLEMI")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
