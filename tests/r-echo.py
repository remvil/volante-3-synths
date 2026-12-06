"""Prova del motore R-ECHO (src/moduli/audio/r-echo.js) con un OfflineAudioContext.

Manda un impulso nell'eco e misura dove arrivano le ripetizioni e quanto calano.
Prima: npm run prototipo:r-echo (la prova usa la pagina costruita).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGINA = pathlib.Path(__file__).resolve().parent.parent / "prototipi/r-echo/index.html"
JS = r"""async (cfg) => {
  const sr = 48000, ac = new OfflineAudioContext(2, sr * 3, sr);
  const eco = REcho.createREcho(ac, {wow:0, wear:0, hiss:0, spring:0, width:0, drive:0, bass:.5, treble:.5, ...cfg});
  const N = sr*.015, b = ac.createBuffer(1, N, sr); for (let i=0;i<N;i++) b.getChannelData(0)[i] = .3*Math.sin(i/N*Math.PI)**2*Math.sin(2*Math.PI*800*i/sr); // colpo di 15 ms a 800 Hz
  const s = ac.createBufferSource(); s.buffer = b; s.connect(eco.input); eco.output.connect(ac.destination); s.start(0);
  const out = (await ac.startRendering()).getChannelData(0);
  // picchi per finestre di 10 ms
  const win = sr/100, peaks = [];
  for (let w = 0; w < out.length / win; w++) { let m = 0; for (let i = w*win; i < (w+1)*win && i < out.length; i++) m = Math.max(m, Math.abs(out[i])); peaks.push(m); }
  return {peaks, heads: eco.headTimes(), json: eco.toJSON()};
}"""

def prima_ripetizione(peaks, soglia):
    for i, v in enumerate(peaks):
        if v > soglia: return i * 10
    return None

def main():
    errori = []
    def ok(cond, msg):
        print(("OK   " if cond else "NO   ") + msg)
        if not cond: errori.append(msg)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto(PAGINA.as_uri())
        for modo, testina in ((1, 0), (2, 1), (3, 2)):
            r = pg.evaluate(JS, {"mode": modo, "rate": .5, "repeat": .1})
            atteso = r["heads"][testina] * 1000
            t = prima_ripetizione(r["peaks"], max(r["peaks"]) * .5)
            ok(t is not None and abs(t - atteso) <= 12, f"modo {modo}: prima ripetizione a {t} ms, attesa {atteso:.0f} ms")
        # ripetizioni: a un quarto della corsa devono calare in fretta, a metà meno, oltre l'85% restano
        def calo(rep):
            r = pg.evaluate(JS, {"mode": 1, "rate": .8, "repeat": rep, "sat": 0})
            pk = r["peaks"]; T = r["heads"][0] * 100   # ripetizioni a T, 2T: finestre di 10 ms
            giro = lambda n: max(pk[int(n * T) - 1:int(n * T) + 3])
            return giro(2) / giro(1)
        q, m, f = calo(.25), calo(.5), calo(.95)
        ok(q < .25, f"RIPETIZIONI al 25%: ogni giro scende a {q:.2f}")
        ok(.3 <= m < .6, f"RIPETIZIONI al 50%: ogni giro scende a {m:.2f}")
        ok(f > .9, f"RIPETIZIONI al 95%: ogni giro resta a {f:.2f}")
        r = pg.evaluate(JS, {"mode": 12, "spring": .8})
        ok(max(r["peaks"][1:]) > .001 and max(r["peaks"][40:80]) > 0, "modo 12: si sente solo la molla")
        r = pg.evaluate(JS, {"mode": 1, "ratio": "old", "rate": .5})
        ok(abs(r["heads"][2] / r["heads"][0] - 2.74) < 1e-6 and r["json"]["ratio"] == "old", "distanze d'epoca e salvataggio dei parametri")
        b.close()
    print("\nTutto a posto." if not errori else f"\n{len(errori)} prove non passate.")
    sys.exit(1 if errori else 0)

if __name__ == "__main__":
    main()
