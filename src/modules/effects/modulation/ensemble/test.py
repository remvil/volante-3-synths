"""Test for the ENSEMBLE engine (src/modules/effects/modulation/ensemble/engine.js) with an OfflineAudioContext.

Sends a fixed 440 Hz A into the ensemble and watches how it gets moved: the phase and the amplitude
of the A at the output (demodulated) must repeat with the period of the slow or the fast LFO.
First run: npm run prototype:ensemble (the test uses the built page).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGE = pathlib.Path(__file__).resolve().parent / "prototype/index.html"
JS = r"""async (cfg) => {
  const sr = 48000, dur = cfg.dur || 4, ac = new OfflineAudioContext(2, sr * dur, sr);
  const {dur: _d, freq = 440, amp = .5, ...par} = cfg;
  const ens = Ensemble.createEnsemble(ac, {noise: 0, ...par});
  if (amp > 0) { const o = ac.createOscillator(); o.frequency.value = freq; const g = ac.createGain(); g.gain.value = amp;
    o.connect(g); g.connect(ens.input); o.start(0); }
  ens.output.connect(ac.destination);
  const buf = await ac.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1);
  const rms = (x, a, b) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return Math.sqrt(s / (b - a)); };
  const peak = (x, a, b) => { let m = 0; for (let i = a; i < b; i++) m = Math.max(m, Math.abs(x[i])); return m; };
  const s0 = Math.floor(sr * .1);   // skip the first 100 ms
  let dLR = 0; for (let i = s0; i < L.length; i++) dLR = Math.max(dLR, Math.abs(L[i] - R[i]));
  // demodulated A of the left channel: one complex value every 5 ms, window of exact periods (11)
  const hop = sr * .005, win = Math.round(11 * sr / freq), z = [];
  for (let a = s0; a + win < L.length; a += hop) { let re = 0, im = 0;
    for (let i = a; i < a + win; i++) { const w = 2 * Math.PI * freq * i / sr; re += L[i] * Math.cos(w); im -= L[i] * Math.sin(w); }
    z.push([re / win, im / win]); }
  // mean difference between z(t) and z(t + lag): it returns close to zero after one LFO period
  const D = []; for (let k = 1; k < z.length / 2; k++) { let s = 0, n = z.length - k;
    for (let i = 0; i < n; i++) { const a = z[i + k][0] - z[i][0], b = z[i + k][1] - z[i][1]; s += a * a + b * b; } D.push(s / n); }
  const mx = Math.max(...D); let k0 = D.findIndex((v) => v > .5 * mx), per = null;
  if (k0 >= 0) { let best = Infinity; for (let k = k0; k < D.length; k++) { if (D[k] < best) { best = D[k]; per = (k + 1) * .005; } if (best < .1 * mx && D[k] > .5 * mx) break; }
    if (best > .2 * mx) per = null; }
  let zr = 0; for (const [a, b] of z) zr += a * a + b * b; zr = Math.sqrt(zr / z.length);
  return {rmsL: rms(L, s0, L.length), rmsR: rms(R, s0, R.length), first: peak(L, 0, Math.floor(sr * .004)),
          dLR, per, var: Math.sqrt(mx) / (zr || 1), hz: ens.lfoHz(), json: ens.toJSON()};
}"""

# engine only: saving and loading parameters, no audio
JS_JSON = r"""() => {
  const ac = new OfflineAudioContext(2, 4800, 48000), e = Ensemble.createEnsemble(ac, {mode: "II", depth: .3});
  const a = e.toJSON(); e.setAll({}); const b = e.toJSON(); e.setAll(a); const c = e.toJSON();
  e.set("mode", "IV"); const d = e.params.mode; e.set("depth", 7); const f = e.params.depth; e.set("unknownKey", 1);
  return {a, b, c, d, f, def: {...Ensemble.DEFAULTS}, keys: Object.keys(e.toJSON()).sort()};
}"""

def main():
    errors = []
    def ok(cond, msg):
        print(("OK   " if cond else "NO   ") + msg)
        if not cond: errors.append(msg)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto(PAGE.as_uri())
        r = pg.evaluate(JS, {"dur": 2})
        ok(r["rmsL"] > .05 and r["rmsR"] > .05, f"output is not silent: rms {r['rmsL']:.3f} / {r['rmsR']:.3f}")
        ok(r["first"] < 1e-4, f"effect only: nothing comes out in the first 4 ms (peak {r['first']:.1e})")
        ok(r["var"] > .2, f"the A is moved (variation {r['var']:.2f})")
        ok(r["dLR"] > .05, f"WIDTH 70%: left and right differ (maximum gap {r['dLR']:.3f})")
        r = pg.evaluate(JS, {"dur": 2, "width": 0})
        ok(r["dLR"] < 1e-4, f"WIDTH 0: left and right are equal (maximum gap {r['dLR']:.1e})")
        r = pg.evaluate(JS, {"dur": 2, "depth": 0})
        ok(r["var"] < .01, f"DEPTH 0: the A stays still (variation {r['var']:.3f})")
        # period of the movement in modes I and II
        pi = pg.evaluate(JS, {"dur": 6, "mode": "I"})
        pii = pg.evaluate(JS, {"dur": 2, "mode": "II"})
        ti, tii = 1 / pi["hz"]["slow"], 1 / pii["hz"]["fast"]
        ok(pi["per"] is not None and abs(pi["per"] - ti) < .06 * ti, f"mode I: period {pi['per']} s, expected {ti:.3f} s")
        ok(pii["per"] is not None and abs(pii["per"] - tii) < .1 * tii, f"mode II: period {pii['per']} s, expected {tii:.3f} s")
        ok(pi["per"] and pii["per"] and pi["per"] > 5 * pii["per"], "mode I is much slower than mode II")
        pv = pg.evaluate(JS, {"dur": 2, "mode": "II", "rate": 1})
        ok(pv["per"] is not None and pii["per"] and pv["per"] < .75 * pii["per"], f"SPEED at maximum: period from {pii['per']} to {pv['per']} s")
        r = pg.evaluate(JS, {"dur": 2, "mode": "I+II"})
        ok(r["var"] > .2, f"mode I+II: the A is moved (variation {r['var']:.2f})")
        # TONE: a 7 kHz tone passes much less with the dark setting
        dark = pg.evaluate(JS, {"dur": 1, "freq": 7000, "tone": 0, "depth": 0})
        bright = pg.evaluate(JS, {"dur": 1, "freq": 7000, "tone": 1, "depth": 0})
        ok(dark["rmsL"] < .25 * bright["rmsL"], f"TONE: 7 kHz dark {dark['rmsL']:.3f}, open {bright['rmsL']:.3f}")
        # HISS: silent with no signal (even at maximum), heard with a signal
        z1 = pg.evaluate(JS, {"dur": 2, "amp": 0, "noise": 1})
        q0 = pg.evaluate(JS, {"dur": 2, "amp": .01, "freq": 300, "noise": 0, "depth": 0})
        q1 = pg.evaluate(JS, {"dur": 2, "amp": .01, "freq": 300, "noise": 1, "depth": 0})
        ok(z1["rmsL"] < 1e-5, f"HISS at maximum with no signal: silent ({z1['rmsL']:.1e})")
        ok(q1["rmsL"] > q0["rmsL"] * 1.01, f"HISS at maximum with a signal: heard ({q0['rmsL']:.2e} → {q1['rmsL']:.2e})")
        # level at zero from the first sample (the gains must not start at 1)
        r = pg.evaluate(JS, {"dur": 1, "level": 0})
        ok(r["rmsL"] < 1e-6 and r["first"] < 1e-6, "LEVEL 0: silent from the start")
        j = pg.evaluate(JS_JSON)
        ok(j["c"] == j["a"] and j["a"]["mode"] == "II" and j["a"]["depth"] == .3, "toJSON / setAll: round trip")
        ok(j["b"] == j["def"], "setAll({}): initial values come back")
        ok(j["d"] == j["def"]["mode"] and j["f"] == 1 and j["keys"] == sorted(j["def"]), "wrong values corrected, unknown keys ignored")
        b.close()
    print("\nAll good." if not errors else f"\n{len(errors)} checks failed.")
    sys.exit(1 if errors else 0)

if __name__ == "__main__":
    main()
