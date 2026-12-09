"""Test for the DRUM ECHO engine (src/modules/effects/echo/drum-echo/engine.js) with an OfflineAudioContext.

Sends a hit into the drum and measures where the repeats arrive, how much they decay and how much
SWELL makes them grow. First run: npm run prototype:drum-echo (the test uses the built page).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent / "prototype/index.html"
OFF = {"h1": False, "h2": False, "h3": False, "h4": False}
JS = r"""async (cfg) => {
  const sr = 48000, ac = new OfflineAudioContext(2, sr * 3, sr);
  const tam = DrumEcho.createDrumEcho(ac, {wobble:0, width:0, drive:0, tone:.5, ...cfg});
  const N = sr*.015, b = ac.createBuffer(1, N, sr); for (let i=0;i<N;i++) b.getChannelData(0)[i] = .3*Math.sin(i/N*Math.PI)**2*Math.sin(2*Math.PI*750*i/sr); // 15 ms burst at 750 Hz
  const s = ac.createBufferSource(); s.buffer = b; s.connect(tam.input); tam.output.connect(ac.destination); s.start(0);
  const out = (await ac.startRendering()).getChannelData(0);
  // peaks and energy per 10 ms window
  const win = sr/100, peaks = [], energy = [];
  for (let w = 0; w < out.length / win; w++) { let m = 0, e = 0; for (let i = w*win; i < (w+1)*win && i < out.length; i++) { m = Math.max(m, Math.abs(out[i])); e += out[i]*out[i]; } peaks.push(m); energy.push(e); }
  return {peaks, energy, heads: tam.headTimes(), json: tam.toJSON()};
}"""
SAVE = r"""() => {
  const ac = new OfflineAudioContext(2, 4800, 48000), D = DrumEcho.DEFAULTS;
  const a = DrumEcho.createDrumEcho(ac, {speed: .2, h4: true, swell: .7, nonExistent: 3});
  const j = a.toJSON();
  const b = DrumEcho.createDrumEcho(ac); b.setAll(j);
  const c = DrumEcho.createDrumEcho(ac, j); c.setAll({repeat: .9});   // missing keys go back to their initial values
  const k = c.toJSON();
  return {
    same: JSON.stringify(b.toJSON()) === JSON.stringify(j),
    values: j.speed === .2 && j.h4 === true && j.swell === .7 && j.h1 === D.h1 && !("nonExistent" in j),
    missing: k.repeat === .9 && k.speed === D.speed && k.h4 === D.h4 && k.swell === D.swell,
  };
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
        # each head alone: the first repeat arrives at kT, and nothing is heard before
        # (if the gains started at 1, all the heads would sound at once)
        for k in (1, 2, 3, 4):
            r = pg.evaluate(JS, {**OFF, f"h{k}": True, "speed": .5, "repeat": .1})
            expected = r["heads"][k - 1] * 1000
            pk = r["peaks"]
            t = first_repeat(pk, max(pk) * .5)
            before = max(pk[:int(expected / 10) - 2]) if expected > 30 else 0
            ok(t is not None and abs(t - expected) <= 12 and before < max(pk) * .05,
               f"head {k}: first repeat at {t} ms, expected {expected:.0f} ms, nothing before")
        r = pg.evaluate(JS, {"speed": .5})
        h = r["heads"]
        ok(all(abs(h[i] / h[0] - (i + 1)) < 1e-9 for i in range(4)) and 0.074 < h[0] < 0.301,
           f"heads at T, 2T, 3T, 4T (T = {h[0] * 1000:.0f} ms)")
        # repeats: at a quarter of the travel they must drop fast, at half less, above 85% they stay
        def loops(cfg, measure="peaks"):
            r = pg.evaluate(JS, {**OFF, "h1": True, "speed": .8, **cfg})
            pk = r[measure]; T = r["heads"][0] * 100   # repeats at T, 2T, ...: 10 ms windows
            if measure == "energy": return [sum(pk[int(n * T) - 1:int(n * T) + 3]) for n in range(1, 9)]
            return [max(pk[int(n * T) - 1:int(n * T) + 3]) for n in range(1, 9)]
        def drop(rep):
            g = loops({"repeat": rep})
            return g[1] / g[0]
        q, m, f = drop(.25), drop(.5), drop(.95)
        ok(q < .25, f"REPEATS at 25%: each loop drops to {q:.2f}")
        ok(.3 <= m < .6, f"REPEATS at 50%: each loop drops to {m:.2f}")
        ok(f > .9, f"REPEATS at 95%: each loop stays at {f:.2f}")
        # swell: repeats from the third on must be stronger than with swell at zero
        without, with_ = loops({"repeat": .4, "swell": 0}), loops({"repeat": .4, "swell": .8})
        a, z = sum(with_[2:8]), sum(without[2:8])
        ok(a > z * 1.5, f"SWELL at 80%: repeats 3–8 are {a / z:.1f} times those without swell")
        # with all four heads on and swell at maximum, the fourth repeat beats the first
        # (the tail blooms) and the tail lasts much longer than without swell
        # (with more heads, repeats from different paths overlap, and Chrome sometimes delays a path
        # of the loop by 128 samples: that is why the burst is at 750 Hz, which is exactly two periods
        # in 128 samples, and here the energy of each repeat is measured)
        all_heads = {"h1": True, "h2": True, "h3": True, "h4": True, "repeat": .3}
        e0, e1 = loops({**all_heads, "swell": 0}, "energy"), loops({**all_heads, "swell": 1}, "energy")
        ok(e1[3] > e1[0] * 1.3 and e1[3] > e0[3] * 1.2,
           f"SWELL at maximum with four heads: the fourth repeat has {e1[3] / e1[0]:.2f} times the energy of the first (without swell {e0[3] / e0[0]:.2f})")
        ok(e1[7] > e0[7] * 10, f"SWELL at maximum: at the eighth repeat the tail has {e1[7] / e0[7]:.0f} times the energy of the one without swell")
        pk = pg.evaluate(JS, {**all_heads, "speed": .8, "swell": 1})["peaks"]
        mid, end = max(pk[120:150]), max(pk[-30:])   # 1.2–1.5 s and 2.7–3 s
        ok(end < mid * .8 and end < max(pk) * .6,
           f"SWELL at maximum: then the tail dies out on its own (at 3 s it is {end / mid:.2f} of the one at 1.5 s)")
        s = pg.evaluate(SAVE)
        ok(s["values"] and s["same"], "toJSON / setAll: saved parameters come back the same")
        ok(s["missing"], "setAll: missing keys go back to their initial values")
        b.close()
    print("\nAll good." if not errors else f"\n{len(errors)} checks failed.")
    sys.exit(1 if errors else 0)

if __name__ == "__main__":
    main()
