"""Prova del motore TAMBURO (src/moduli/audio/tamburo.js) con un OfflineAudioContext.

Manda un colpo nel tamburo e misura dove arrivano le ripetizioni, quanto calano e quanto lo SWELL
le fa crescere. Prima: npm run prototipo:tamburo (la prova usa la pagina costruita).
"""
import pathlib, sys
from playwright.sync_api import sync_playwright

PAGINA = pathlib.Path(__file__).resolve().parent.parent / "prototipi/tamburo/index.html"
SPENTE = {"h1": False, "h2": False, "h3": False, "h4": False}
JS = r"""async (cfg) => {
  const sr = 48000, ac = new OfflineAudioContext(2, sr * 3, sr);
  const tam = Tamburo.createTamburo(ac, {wobble:0, width:0, drive:0, tone:.5, ...cfg});
  const N = sr*.015, b = ac.createBuffer(1, N, sr); for (let i=0;i<N;i++) b.getChannelData(0)[i] = .3*Math.sin(i/N*Math.PI)**2*Math.sin(2*Math.PI*750*i/sr); // colpo di 15 ms a 750 Hz
  const s = ac.createBufferSource(); s.buffer = b; s.connect(tam.input); tam.output.connect(ac.destination); s.start(0);
  const out = (await ac.startRendering()).getChannelData(0);
  // picchi ed energia per finestre di 10 ms
  const win = sr/100, peaks = [], energy = [];
  for (let w = 0; w < out.length / win; w++) { let m = 0, e = 0; for (let i = w*win; i < (w+1)*win && i < out.length; i++) { m = Math.max(m, Math.abs(out[i])); e += out[i]*out[i]; } peaks.push(m); energy.push(e); }
  return {peaks, energy, heads: tam.headTimes(), json: tam.toJSON()};
}"""
SALVA = r"""() => {
  const ac = new OfflineAudioContext(2, 4800, 48000), D = Tamburo.DEFAULTS;
  const a = Tamburo.createTamburo(ac, {speed: .2, h4: true, swell: .7, nonEsiste: 3});
  const j = a.toJSON();
  const b = Tamburo.createTamburo(ac); b.setAll(j);
  const c = Tamburo.createTamburo(ac, j); c.setAll({repeat: .9});   // le chiavi mancanti tornano ai valori iniziali
  const k = c.toJSON();
  return {
    uguale: JSON.stringify(b.toJSON()) === JSON.stringify(j),
    valori: j.speed === .2 && j.h4 === true && j.swell === .7 && j.h1 === D.h1 && !("nonEsiste" in j),
    mancanti: k.repeat === .9 && k.speed === D.speed && k.h4 === D.h4 && k.swell === D.swell,
  };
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
        # ogni testina da sola: la prima ripetizione arriva a kT, e prima non si sente niente
        # (se i guadagni partissero da 1 si sentirebbero subito tutte le testine)
        for k in (1, 2, 3, 4):
            r = pg.evaluate(JS, {**SPENTE, f"h{k}": True, "speed": .5, "repeat": .1})
            atteso = r["heads"][k - 1] * 1000
            pk = r["peaks"]
            t = prima_ripetizione(pk, max(pk) * .5)
            prima = max(pk[:int(atteso / 10) - 2]) if atteso > 30 else 0
            ok(t is not None and abs(t - atteso) <= 12 and prima < max(pk) * .05,
               f"testina {k}: prima ripetizione a {t} ms, attesa {atteso:.0f} ms, niente prima")
        r = pg.evaluate(JS, {"speed": .5})
        h = r["heads"]
        ok(all(abs(h[i] / h[0] - (i + 1)) < 1e-9 for i in range(4)) and 0.074 < h[0] < 0.301,
           f"testine a T, 2T, 3T, 4T (T = {h[0] * 1000:.0f} ms)")
        # ripetizioni: a un quarto della corsa devono calare in fretta, a metà meno, oltre l'85% restano
        def giri(cfg, misura="peaks"):
            r = pg.evaluate(JS, {**SPENTE, "h1": True, "speed": .8, **cfg})
            pk = r[misura]; T = r["heads"][0] * 100   # ripetizioni a T, 2T, …: finestre di 10 ms
            if misura == "energy": return [sum(pk[int(n * T) - 1:int(n * T) + 3]) for n in range(1, 9)]
            return [max(pk[int(n * T) - 1:int(n * T) + 3]) for n in range(1, 9)]
        def calo(rep):
            g = giri({"repeat": rep})
            return g[1] / g[0]
        q, m, f = calo(.25), calo(.5), calo(.95)
        ok(q < .25, f"RIPETIZIONI al 25%: ogni giro scende a {q:.2f}")
        ok(.3 <= m < .6, f"RIPETIZIONI al 50%: ogni giro scende a {m:.2f}")
        ok(f > .9, f"RIPETIZIONI al 95%: ogni giro resta a {f:.2f}")
        # swell: le ripetizioni dalla terza in poi devono essere più forti che con lo swell a zero
        senza, con = giri({"repeat": .4, "swell": 0}), giri({"repeat": .4, "swell": .8})
        a, z = sum(con[2:8]), sum(senza[2:8])
        ok(a > z * 1.5, f"SWELL all'80%: ripetizioni 3–8 a {a / z:.1f} volte quelle senza swell")
        # con le quattro testine accese e lo swell al massimo la quarta ripetizione supera la prima
        # (la coda sboccia) e la coda dura molto più che senza swell
        # (con più testine le ripetizioni di percorsi diversi si sovrappongono, e Chrome a volte
        # ritarda un percorso del giro di 128 campioni: per questo il colpo è a 750 Hz, che in 128
        # campioni fa due periodi esatti, e qui si misura l'energia di ogni ripetizione)
        tutte = {"h1": True, "h2": True, "h3": True, "h4": True, "repeat": .3}
        e0, e1 = giri({**tutte, "swell": 0}, "energy"), giri({**tutte, "swell": 1}, "energy")
        ok(e1[3] > e1[0] * 1.3 and e1[3] > e0[3] * 1.2,
           f"SWELL al massimo con le quattro testine: la quarta ripetizione ha {e1[3] / e1[0]:.2f} volte l'energia della prima (senza swell {e0[3] / e0[0]:.2f})")
        ok(e1[7] > e0[7] * 10, f"SWELL al massimo: all'ottava ripetizione la coda ha {e1[7] / e0[7]:.0f} volte l'energia di quella senza swell")
        pk = pg.evaluate(JS, {**tutte, "speed": .8, "swell": 1})["peaks"]
        meta, fine = max(pk[120:150]), max(pk[-30:])   # 1,2–1,5 s e 2,7–3 s
        ok(fine < meta * .8 and fine < max(pk) * .6,
           f"SWELL al massimo: poi la coda si spegne da sola (a 3 s è {fine / meta:.2f} di quella a 1,5 s)")
        s = pg.evaluate(SALVA)
        ok(s["valori"] and s["uguale"], "toJSON / setAll: i parametri salvati tornano uguali")
        ok(s["mancanti"], "setAll: le chiavi mancanti tornano ai valori iniziali")
        b.close()
    print("\nTutto a posto." if not errori else f"\n{len(errori)} prove non passate.")
    sys.exit(1 if errori else 0)

if __name__ == "__main__":
    main()
