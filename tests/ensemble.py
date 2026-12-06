"""Prova del motore ENSEMBLE (src/moduli/audio/ensemble.js) con un OfflineAudioContext.

Manda un La a 440 Hz fisso nell'ensemble e guarda come viene mosso: la fase e l'ampiezza del La
in uscita (demodulato) devono ripetersi con il periodo del LFO lento o di quello veloce.
Prima: npm run prototipo:ensemble (la prova usa la pagina costruita).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGINA = pathlib.Path(__file__).resolve().parent.parent / "prototipi/ensemble/index.html"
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
  const s0 = Math.floor(sr * .1);   // salto i primi 100 ms
  let dLR = 0; for (let i = s0; i < L.length; i++) dLR = Math.max(dLR, Math.abs(L[i] - R[i]));
  // La demodulato del canale sinistro: un valore complesso ogni 5 ms, finestra di 11 periodi esatti
  const hop = sr * .005, win = Math.round(11 * sr / freq), z = [];
  for (let a = s0; a + win < L.length; a += hop) { let re = 0, im = 0;
    for (let i = a; i < a + win; i++) { const w = 2 * Math.PI * freq * i / sr; re += L[i] * Math.cos(w); im -= L[i] * Math.sin(w); }
    z.push([re / win, im / win]); }
  // differenza media fra z(t) e z(t + ritardo): torna quasi a zero dopo un periodo del LFO
  const D = []; for (let k = 1; k < z.length / 2; k++) { let s = 0, n = z.length - k;
    for (let i = 0; i < n; i++) { const a = z[i + k][0] - z[i][0], b = z[i + k][1] - z[i][1]; s += a * a + b * b; } D.push(s / n); }
  const mx = Math.max(...D); let k0 = D.findIndex((v) => v > .5 * mx), per = null;
  if (k0 >= 0) { let best = Infinity; for (let k = k0; k < D.length; k++) { if (D[k] < best) { best = D[k]; per = (k + 1) * .005; } if (best < .1 * mx && D[k] > .5 * mx) break; }
    if (best > .2 * mx) per = null; }
  let zr = 0; for (const [a, b] of z) zr += a * a + b * b; zr = Math.sqrt(zr / z.length);
  return {rmsL: rms(L, s0, L.length), rmsR: rms(R, s0, R.length), primi: peak(L, 0, Math.floor(sr * .004)),
          dLR, per, var: Math.sqrt(mx) / (zr || 1), hz: ens.lfoHz(), json: ens.toJSON()};
}"""

# solo il motore: salvataggio e caricamento dei parametri, senza audio
JS_JSON = r"""() => {
  const ac = new OfflineAudioContext(2, 4800, 48000), e = Ensemble.createEnsemble(ac, {mode: "II", depth: .3});
  const a = e.toJSON(); e.setAll({}); const b = e.toJSON(); e.setAll(a); const c = e.toJSON();
  e.set("mode", "IV"); const d = e.params.mode; e.set("depth", 7); const f = e.params.depth; e.set("nonesiste", 1);
  return {a, b, c, d, f, def: {...Ensemble.DEFAULTS}, chiavi: Object.keys(e.toJSON()).sort()};
}"""

def main():
    errori = []
    def ok(cond, msg):
        print(("OK   " if cond else "NO   ") + msg)
        if not cond: errori.append(msg)
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(); pg.goto(PAGINA.as_uri())
        r = pg.evaluate(JS, {"dur": 2})
        ok(r["rmsL"] > .05 and r["rmsR"] > .05, f"uscita non muta: efficace {r['rmsL']:.3f} / {r['rmsR']:.3f}")
        ok(r["primi"] < 1e-4, f"solo effetto: nei primi 4 ms non esce niente (picco {r['primi']:.1e})")
        ok(r["var"] > .2, f"il La viene mosso (variazione {r['var']:.2f})")
        ok(r["dLR"] > .05, f"AMPIEZZA 70%: sinistra e destra diverse (scarto massimo {r['dLR']:.3f})")
        r = pg.evaluate(JS, {"dur": 2, "width": 0})
        ok(r["dLR"] < 1e-4, f"AMPIEZZA 0: sinistra e destra uguali (scarto massimo {r['dLR']:.1e})")
        r = pg.evaluate(JS, {"dur": 2, "depth": 0})
        ok(r["var"] < .01, f"PROFONDITÀ 0: il La resta fermo (variazione {r['var']:.3f})")
        # periodo del movimento nei modi I e II
        pi = pg.evaluate(JS, {"dur": 6, "mode": "I"})
        pii = pg.evaluate(JS, {"dur": 2, "mode": "II"})
        ti, tii = 1 / pi["hz"]["slow"], 1 / pii["hz"]["fast"]
        ok(pi["per"] is not None and abs(pi["per"] - ti) < .06 * ti, f"modo I: periodo {pi['per']} s, atteso {ti:.3f} s")
        ok(pii["per"] is not None and abs(pii["per"] - tii) < .1 * tii, f"modo II: periodo {pii['per']} s, atteso {tii:.3f} s")
        ok(pi["per"] and pii["per"] and pi["per"] > 5 * pii["per"], "il modo I è molto più lento del modo II")
        pv = pg.evaluate(JS, {"dur": 2, "mode": "II", "rate": 1})
        ok(pv["per"] is not None and pii["per"] and pv["per"] < .75 * pii["per"], f"VELOCITÀ al massimo: periodo da {pii['per']} a {pv['per']} s")
        r = pg.evaluate(JS, {"dur": 2, "mode": "I+II"})
        ok(r["var"] > .2, f"modo I+II: il La viene mosso (variazione {r['var']:.2f})")
        # TONO: un 7 kHz passa molto meno con il tono scuro
        scuro = pg.evaluate(JS, {"dur": 1, "freq": 7000, "tone": 0, "depth": 0})
        chiaro = pg.evaluate(JS, {"dur": 1, "freq": 7000, "tone": 1, "depth": 0})
        ok(scuro["rmsL"] < .25 * chiaro["rmsL"], f"TONO: 7 kHz scuro {scuro['rmsL']:.3f}, aperto {chiaro['rmsL']:.3f}")
        # FRUSCIO senza segnale
        z0 = pg.evaluate(JS, {"dur": 1, "amp": 0, "noise": 0})
        z1 = pg.evaluate(JS, {"dur": 1, "amp": 0, "noise": 1})
        ok(z0["rmsL"] < 1e-6 and 1e-4 < z1["rmsL"] < .02, f"FRUSCIO: spento {z0['rmsL']:.1e}, al massimo {z1['rmsL']:.1e}")
        # livello a zero fin dal primo campione (i guadagni non devono partire da 1)
        r = pg.evaluate(JS, {"dur": 1, "level": 0})
        ok(r["rmsL"] < 1e-6 and r["primi"] < 1e-6, "LIVELLO 0: muto fin dall'inizio")
        j = pg.evaluate(JS_JSON)
        ok(j["c"] == j["a"] and j["a"]["mode"] == "II" and j["a"]["depth"] == .3, "toJSON / setAll: andata e ritorno")
        ok(j["b"] == j["def"], "setAll({}): tornano i valori iniziali")
        ok(j["d"] == j["def"]["mode"] and j["f"] == 1 and j["chiavi"] == sorted(j["def"]), "valori sbagliati corretti, chiavi sconosciute ignorate")
        b.close()
    print("\nTutto a posto." if not errori else f"\n{len(errori)} prove non passate.")
    sys.exit(1 if errori else 0)

if __name__ == "__main__":
    main()
