"""Test for the R-ECHO engine (src/modules/effects/echo/r-echo/engine.js) with an OfflineAudioContext.

Sends an impulse into the echo and measures where the repeats arrive and how much they decay.
First run: npm run prototype:r-echo (the test uses the built page).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent / "prototype/index.html"
JS = r"""async (cfg) => {
  const sr = 48000, ac = new OfflineAudioContext(2, sr * 3, sr);
  const eco = REcho.createREcho(ac, {wow:0, wear:0, hiss:0, spring:0, width:0, drive:0, bass:.5, treble:.5, ...cfg});
  const N = sr*.015, b = ac.createBuffer(1, N, sr); for (let i=0;i<N;i++) b.getChannelData(0)[i] = .3*Math.sin(i/N*Math.PI)**2*Math.sin(2*Math.PI*800*i/sr); // 15 ms burst at 800 Hz
  const s = ac.createBufferSource(); s.buffer = b; s.connect(eco.input); eco.output.connect(ac.destination); s.start(0);
  const out = (await ac.startRendering()).getChannelData(0);
  // peaks per 10 ms window
  const win = sr/100, peaks = [];
  for (let w = 0; w < out.length / win; w++) { let m = 0; for (let i = w*win; i < (w+1)*win && i < out.length; i++) m = Math.max(m, Math.abs(out[i])); peaks.push(m); }
  return {peaks, heads: eco.headTimes(), json: eco.toJSON()};
}"""

def first_repeat(peaks, threshold):
    for i, v in enumerate(peaks):
        if v > threshold: return i * 10
    return None

def main():
    errors = []
    def ok(cond, msg):
        print(("OK   " if cond else "NO   ") + msg)
        if not cond: errors.append(msg)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto(PAGE.as_uri())
        for mode, head in ((1, 0), (2, 1), (3, 2)):
            r = pg.evaluate(JS, {"mode": mode, "rate": .5, "repeat": .1})
            expected = r["heads"][head] * 1000
            t = first_repeat(r["peaks"], max(r["peaks"]) * .5)
            ok(t is not None and abs(t - expected) <= 12, f"mode {mode}: first repeat at {t} ms, expected {expected:.0f} ms")
        # repeats: at a quarter of the travel they must drop fast, at half less, above 85% they stay
        def drop(rep):
            r = pg.evaluate(JS, {"mode": 1, "rate": .8, "repeat": rep, "sat": 0})
            pk = r["peaks"]; T = r["heads"][0] * 100   # repeats at T, 2T: 10 ms windows
            loop = lambda n: max(pk[int(n * T) - 1:int(n * T) + 3])
            return loop(2) / loop(1)
        q, m, f = drop(.25), drop(.5), drop(.95)
        ok(q < .25, f"REPEATS at 25%: each loop drops to {q:.2f}")
        ok(.3 <= m < .6, f"REPEATS at 50%: each loop drops to {m:.2f}")
        ok(f > .9, f"REPEATS at 95%: each loop stays at {f:.2f}")
        r = pg.evaluate(JS, {"mode": 12, "spring": .8})
        ok(max(r["peaks"][1:]) > .001 and max(r["peaks"][40:80]) > 0, "mode 12: only the spring is heard")
        r = pg.evaluate(JS, {"mode": 1, "ratio": "old", "rate": .5})
        ok(abs(r["heads"][2] / r["heads"][0] - 2.74) < 1e-6 and r["json"]["ratio"] == "old", "vintage spacing and parameter saving")
        b.close()
    print("\nAll good." if not errors else f"\n{len(errors)} checks failed.")
    sys.exit(1 if errors else 0)

if __name__ == "__main__":
    main()
