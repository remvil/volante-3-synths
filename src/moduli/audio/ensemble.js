// ------------------------------------------------------------------------------------------------
// ENSEMBLE: coro triplo da string machine anni '70. Solo il motore audio, senza grafica.
//
// Come si collega in Volante (ancora da fare, vedi docs/ensemble/NOTE.md):
//   const ens = createEnsemble(ac);               un solo ensemble condiviso
//   strumento.mandataEns.connect(ens.input);      ogni strumento ha la sua manopola ENSEMBLE
//   ens.output.connect(ingressoMaster);           il ritorno entra prima di compressore e limiter
// L'uscita è solo effetto: il diretto resta sullo strumento, quanto ne entra lo decide la mandata.
//
// Parametri: tutti tra 0 e 1, salvo `mode` ("I" | "II" | "I+II").
// I valori sono quelli che si salvano nel programma (banco): ens.toJSON() / ens.setAll(obj).
//
// Il percorso del segnale:
//   ingresso (mono) → passa-basso d'ingresso (come i filtri attorno ai chip a secchiello)
//   → tre linee di ritardo da ~10 ms, ognuna spostata nello stereo (sinistra, centro, destra)
//   → somma → passa-alto leggero, passa-basso TONO → livello d'uscita
// Ogni linea ha il suo tempo mosso da due LFO: uno lento (~0,6 Hz, il coro largo) e uno veloce
// (~6 Hz, il tremolio). Le tre linee sono sfasate di 120°: quando una sale, le altre scendono,
// e il suono resta pieno senza «ondeggiare» tutto insieme.
// Il fruscio entra prima del TONO, così si scurisce come il resto.
// ------------------------------------------------------------------------------------------------

/** Peso del LFO lento e del LFO veloce per ogni modo: [lento, veloce]. */
export const MODES = Object.freeze({ I: [1, 0], II: [0, 1], "I+II": [1, 1] });

/** Valori iniziali: sono anche quelli di un programma che non ha salvato l'ensemble. */
export const DEFAULTS = Object.freeze({
  mode: "I+II",
  depth: 0.6, rate: 0.5, width: 0.7, tone: 0.45, noise: 0.1, level: 0.8,
});

const BASE = 0.010;        // ritardo centrale di ogni linea, in secondi
const SLOW_HZ = 0.62, FAST_HZ = 6.0;
const SLOW_S = 0.004, FAST_S = 0.00035; // escursione massima del ritardo (a profondità piena)
export const PHASES = [0, 120, 240];   // sfasamento delle tre linee, in gradi

/** Fattore di VELOCITÀ: 0 → 0,6×, 0,5 → 1×, 1 → 1,7×. */
const rateK = (rate) => Math.pow(2, (rate - 0.5) * 1.5);
/** Frequenze dei due LFO in Hz per una posizione di VELOCITÀ. */
export const lfoHz = (rate) => ({ slow: SLOW_HZ * rateK(rate), fast: FAST_HZ * rateK(rate) });
/** Frequenza del TONO in Hz: 0 scuro (2 kHz), 1 aperto (14 kHz). */
export const toneHz = (tone) => 2000 * Math.pow(7, tone);
/** Escursione del ritardo in secondi per LFO lento e veloce, con profondità e modo. */
export function sweep(depth, mode) {
  const m = MODES[mode] || MODES[DEFAULTS.mode];
  return { slow: depth * SLOW_S * m[0], fast: depth * FAST_S * m[1] };
}
/** Descrizione breve di un modo. */
export function describeMode(mode) {
  return { I: "lento: coro largo", II: "veloce: tremolio", "I+II": "lento e veloce insieme" }[mode] || "";
}

function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/** Oscillatore sinusoidale che parte già sfasato di `deg` gradi (stessa frequenza → resta sfasato). */
function phasedSine(ac, deg) {
  const r = (deg * Math.PI) / 180;
  const o = ac.createOscillator();
  // sin(x + φ) = sin φ · cos x + cos φ · sin x
  o.setPeriodicWave(ac.createPeriodicWave(new Float32Array([0, Math.sin(r)]), new Float32Array([0, Math.cos(r)]), { disableNormalization: true }));
  return o;
}

/**
 * Crea un ENSEMBLE nel contesto audio `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] parametri iniziali (quelli mancanti prendono DEFAULTS)
 * @returns l'ensemble: { input, output, analyser, params, set, setAll, toJSON, lfoHz, dispose }
 */
export function createEnsemble(ac, initial) {
  const p = { ...DEFAULTS };
  const g = () => ac.createGain();
  const f = (type, fr, q) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = fr; if (q != null) x.Q.value = q; return x; };
  const sources = [];

  // ingresso: tutto in mono, così con AMPIEZZA a zero sinistra e destra sono uguali
  const input = g();
  input.channelCount = 1; input.channelCountMode = "explicit"; input.channelInterpretation = "speakers";
  const preLP = f("lowpass", 9000, 0.5);
  input.connect(preLP);

  // tre linee di ritardo, sparse nello stereo
  const d = [0, 1, 2].map(() => ac.createDelay(0.03));
  const pan = [0, 1, 2].map(() => ac.createStereoPanner());
  const sum = g(); sum.gain.value = 0.5; // le tre linee non sono in fase: 1/3 suonava troppo basso
  d.forEach((x, i) => { preLP.connect(x); x.connect(pan[i]); pan[i].connect(sum); });

  // uscita: passa-alto leggero (niente rimbombo), TONO, livello
  const hp = f("highpass", 90, 0.5), tone = f("lowpass", 6000, 0.6), output = g();
  sum.connect(hp); hp.connect(tone); tone.connect(output);
  const analyser = ac.createAnalyser(); analyser.fftSize = 1024; output.connect(analyser);

  // fruscio dei chip: mono, al centro, prima del TONO
  const nz = ac.createBufferSource(); nz.buffer = noiseBuf(ac, 3); nz.loop = true;
  const nhp = f("highpass", 1800), hiss = g();
  nz.connect(nhp); nhp.connect(hiss); hiss.connect(hp);
  sources.push(nz);

  // LFO lento e veloce, sfasati di 120° tra le linee
  const slow = PHASES.map((ph) => phasedSine(ac, ph)), fast = PHASES.map((ph) => phasedSine(ac, ph));
  const ms = [0, 1, 2].map(() => g()), mf = [0, 1, 2].map(() => g());
  d.forEach((x, i) => {
    slow[i].connect(ms[i]); ms[i].connect(x.delayTime);
    fast[i].connect(mf[i]); mf[i].connect(x.delayTime);
  });
  sources.push(...slow, ...fast);

  function apply(first) {
    const t = ac.currentTime, hz = lfoHz(p.rate), sw = sweep(p.depth, p.mode);
    // la prima volta i valori vanno messi subito, poi si muovono con un po' di morbidezza
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    d.forEach((x, i) => {
      x.delayTime.setValueAtTime(BASE, t);
      // stessa automazione per i tre LFO di ogni velocità: lo sfasamento di 120° non si perde
      to(slow[i].frequency, hz.slow, 0.1);
      to(fast[i].frequency, hz.fast, 0.1);
      to(ms[i].gain, sw.slow, 0.05);
      to(mf[i].gain, sw.fast, 0.05);
      to(pan[i].pan, (i - 1) * p.width, 0.05);
    });
    const th = toneHz(p.tone);
    to(preLP.frequency, Math.min(16000, th * 1.4), 0.03);
    to(tone.frequency, th, 0.03);
    to(hiss.gain, p.noise * 0.012, 0.05);
    to(output.gain, p.level * 1.25, 0.03);
  }

  const clean = (k, v) => {
    if (k === "mode") return v in MODES ? v : DEFAULTS.mode;
    const n = +v;
    return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : DEFAULTS[k];
  };

  for (const k in DEFAULTS) if (initial && k in initial) p[k] = clean(k, initial[k]);
  apply(true);
  sources.forEach((s) => s.start());

  return {
    input, output, analyser,
    /** Parametri attuali (sola lettura: per cambiarli usare set / setAll). */
    get params() { return { ...p }; },
    /** Cambia un parametro. */
    set(k, v) { if (!(k in DEFAULTS)) return; p[k] = clean(k, v); apply(); },
    /** Carica i parametri di un programma; quelli mancanti tornano ai valori iniziali. */
    setAll(obj) { for (const k in DEFAULTS) p[k] = clean(k, obj && k in obj ? obj[k] : DEFAULTS[k]); apply(); },
    /** Parametri da salvare nel programma. */
    toJSON() { return { ...p }; },
    /** Frequenze attuali dei due LFO in Hz: { slow, fast }. */
    lfoHz() { return lfoHz(p.rate); },
    /** Ferma tutto e stacca i nodi. */
    dispose() {
      sources.forEach((s) => { try { s.stop(); } catch (e) {} });
      input.disconnect(); output.disconnect();
    },
  };
}
