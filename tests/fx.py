"""Test of the effects inside Volante (R-ECHO, drum echo, ENSEMBLE), with simulated keyboards.

Checks the FX jack and dropdown and window, that the sends and the ensemble go into the instrument's program,
that a program without them resets them, that the shared echo settings are saved, and that the
echoes are really heard after a note.

Usage (from the repository folder):
    python tests/fx.py
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import smoke  # noqa: E402

PAGE = (pathlib.Path(__file__).resolve().parent.parent / "app" / "index.html").as_uri()
RESULTS = []

# plays a synth note with the given sends and returns the average level of the tail after the note
TAIL = """async (cfg) => {
  volante.synthParams = volante.volanteFx.withStrip(volante.synthParams, 'send1', cfg.s1);
  volante.synthParams = volante.volanteFx.withStrip(volante.synthParams, 'send2', cfg.s2);
  volante.synthParams.dMix = 0; volante.applyGlobals();
  volante.fxRack.rEcho.setAll(Object.assign({}, volante.vFx.shared().rEcho, {mode: 1, repeat: .5, rate: .3, spring: 0, bypass: false}));
  await new Promise(r => setTimeout(r, 300));
  volante.keyOn(60); await new Promise(r => setTimeout(r, 120)); volante.keyOff(60);
  const buf = new Float32Array(volante.analyser.fftSize); let tail = 0, n = 0;
  await new Promise(r => setTimeout(r, 700));
  const t0 = performance.now();
  while (performance.now() - t0 < 600) {
    volante.analyser.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x;
    tail += Math.sqrt(s / buf.length); n++; await new Promise(r => setTimeout(r, 20));
  }
  return tail / n;
}"""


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
        pg.click("#start button")
        pg.wait_for_timeout(1500)

        check("FX jack in the four screens, between REC and MASTER", pg.evaluate("() => [...document.querySelectorAll('.fxjack')].filter(j => j.previousElementSibling.classList.contains('recb') && j.nextElementSibling.classList.contains('mfad')).length") >= 4)
        check("effects rack created with the audio", pg.evaluate("() => !!volante.fxRack && !!volante.fxRack.rEcho && !!volante.fxRack.drum"))
        pg.evaluate("() => volante.vFx.open()")
        pg.wait_for_timeout(200)
        check("EFFETTI window opens on the Synth strip", pg.evaluate(
            "() => document.getElementById('fxWin').classList.contains('show') && document.querySelector('#fxWin .fxtab[data-t=strip]').textContent === 'SYNTH' && !!document.querySelector('#fxWin .fx-ens')"))
        check("R-ECHO dashboard as designed (tape, VU, mode dial, sliders)", pg.evaluate(
            "() => { const r = document.querySelector('#fxWin .fx-recho'); return !!r && !!r.querySelector('[data-r=tape] [data-h=\"3\"]') && !!r.querySelector('.fx-ndl') && r.querySelectorAll('.fx-dial .fx-n').length === 12 && r.querySelectorAll('.fx-sl').length === 8; }"))
        check("TAMBURO and ENSEMBLE dashboards", pg.evaluate(
            "() => !!document.querySelector('#fxWin .fx-drum .rot') && document.querySelectorAll('#fxWin .fx-drum .fx-hbtns .fx-b').length === 4 && !!document.querySelector('#fxWin .fx-ens [data-r=lines] .tr2')"))
        check("effect knobs registered for MIDI Learn", pg.evaluate(
            "() => ['fxStrip:ECO 1 · R-ECHO:0','fxStrip:PROFONDITÀ:0','fxREcho:RIPETIZIONI:0','fxREcho:MODO:0','fxREcho:DRIVE:0','fxDrum:SWELL:0'].every(k => volante.knobRegistry[k])"))

        # Synth: send saved in the params (and so in the program)
        r = pg.evaluate("""() => { const k = volante.knobRegistry['fxStrip:ECO 1 · R-ECHO:0']; k.o.set(0.7); k.o.after && k.o.after();
          return volante.synthParams.fx.send1; }""")
        check("ECO 1 of the Synth goes into its params", r == 0.7, str(r))

        # Poli 8: ensemble on, then another program resets it
        pg.evaluate("() => volante.setScreen(2)")
        pg.wait_for_timeout(1200)
        check("on Poli 8 the instrument tab is POLI 8", pg.evaluate(
            "() => document.querySelector('#fxWin .fxtab[data-t=strip]').textContent === 'POLI 8'"))
        r = pg.evaluate("""() => { document.querySelector('#fxWin .fx-ens [data-m="II"]').click();
          return volante.polyParams.fx; }""")
        check("mode II turns the ensemble on, in mode II", r and r["ens"] and r["ensP"]["mode"] == "II", str(r))
        r = pg.evaluate("""async () => {
          const i = volante.polyState.cur, copy = Object.assign({}, volante.polyParams);
          volante.polyState.user[i] = { n: 'PROVA FX', p: copy };
          volante.loadPolyProgram(i + 1); await new Promise(r => setTimeout(r, 150));
          const other = volante.polyParams.fx || null;
          volante.loadPolyProgram(i); await new Promise(r => setTimeout(r, 150));
          return { other, back: volante.polyParams.fx, wet: volante.fxRack.strip('poly').ensemble.params.mode };
        }""")
        check("a program without effects has sends at zero and ensemble off", r["other"] is None, str(r["other"]))
        check("going back to the saved program brings the ensemble back", r["back"] and r["back"]["ens"] and r["wet"] == "II", str(r))

        # shared R-ECHO settings: engine and v3fx
        r = pg.evaluate("""async () => { const k = volante.knobRegistry['fxREcho:RIPETIZIONI:0']; k.o.set(0.6); k.o.after && k.o.after();
          await new Promise(r => setTimeout(r, 500));
          return { engine: volante.fxRack.rEcho.params.repeat, saved: JSON.parse(localStorage.getItem('v3fx')).rEcho.repeat }; }""")
        check("R-ECHO setting reaches the engine and is saved", r["engine"] == 0.6 and r["saved"] == 0.6, str(r))
        check("effects in the backup choice", pg.evaluate(
            "() => document.documentElement.innerHTML.includes('Effetti · R-ECHO e TAMBURO')"))

        # the echoes are heard
        pg.evaluate("() => volante.setScreen(0)")
        pg.wait_for_timeout(600)
        a = pg.evaluate(TAIL, {"s1": 0, "s2": 0})
        b = pg.evaluate(TAIL, {"s1": 1, "s2": 0})
        c = pg.evaluate(TAIL, {"s1": 0, "s2": 1})
        check("ECO 1: R-ECHO tail after the note", b > a * 1.8, f"without {a:.4f}, with {b:.4f}")
        check("ECO 2: drum echo tail after the note", c > a * 1.8, f"without {a:.4f}, with {c:.4f}")
        # silence at rest: with nothing playing, the effects must not add any hiss
        pg.evaluate("() => { volante.fxRack.rEcho.set('hiss', 1); volante.fxRack.rEcho.set('wear', 1); volante.fxRack.drum.set('level', 1); }")
        pg.wait_for_timeout(3000)
        rest = pg.evaluate("""async () => { const buf = new Float32Array(volante.analyser.fftSize); let m = 0; const t0 = performance.now();
          while (performance.now() - t0 < 800) { volante.analyser.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x;
            m = Math.max(m, Math.sqrt(s / buf.length)); await new Promise(r => setTimeout(r, 20)); } return m; }""")
        check("silence at rest: no hiss from the effects when nothing plays", rest < 1e-5, f"{rest:.1e}")
        check("no JavaScript errors", not errors, "; ".join(errors))
        br.close()

    ok = all(RESULTS)
    print(f"{'TUTTO OK' if ok else 'CI SONO PROBLEMI'}: {sum(RESULTS)} controlli su {len(RESULTS)} passati")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
