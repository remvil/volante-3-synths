// ------------------------------------------------------------------------------------------------
// R-ECHO: eco a nastro a tre testine con riverbero a molla. Solo il motore audio, senza grafica.
//
// Come si collega in Volante (ancora da fare, vedi docs/r-echo/INTEGRAZIONE.md):
//   const eco = createREcho(ac);                  una sola eco condivisa
//   strumento.mandata.connect(eco.input);         ogni strumento ha la sua manopola ECO
//   eco.output.connect(ingressoMaster);           il ritorno entra prima di compressore e limiter
//
// Parametri: tutti tra 0 e 1, salvo `mode` (1–12), `ratio` ("reg" | "old") e `bypass`.
// I valori sono quelli che si salvano nel programma (banco): eco.toJSON() / eco.setAll(obj).
//
// Il percorso del segnale:
//   ingresso → livello → drive (saturazione del preamplificatore) → punto di registrazione
//   → tre testine (DelayNode a T, 2T, 3T oppure distanze «d'epoca»)
//   → giro delle ripetizioni: passa-alto, passa-basso, saturazione → di nuovo alla registrazione
//   → uscita eco: usura (passa-basso e cali), bassi/acuti, livello, ampiezza stereo
//   → molla (ConvolverNode con risposta sintetica) → livello d'uscita
// Wow, flutter e deriva casuale muovono il tempo di ogni testina in proporzione al suo ritardo.
// ------------------------------------------------------------------------------------------------

/** Testine attive per modo: [T1, T2, T3, molla]. L'ordine dei modi 5–11 è un'ipotesi. */
export const MODES = [
  null,
  [1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 1, 1, 0],
  [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 1, 1],
  [1, 1, 0, 1], [0, 1, 1, 1], [1, 0, 1, 1], [1, 1, 1, 1],
  [0, 0, 0, 1],
];

/** Distanza delle testine dalla registrazione, in multipli della testina 1. «old» è un'ipotesi. */
export const RATIOS = { reg: [1, 2, 3], old: [1, 1.86, 2.74] };

/** Valori iniziali: sono anche quelli di un programma che non ha salvato l'eco. */
export const DEFAULTS = Object.freeze({
  mode: 4, ratio: "reg", bypass: false,
  inLvl: 0.5, outLvl: 0.8, drive: 0.3, sat: 0.4, width: 0.5,
  rate: 0.45, repeat: 0.45, echo: 0.7, spring: 0.35,
  bass: 0.5, treble: 0.5, wow: 0.3, wear: 0.25, hiss: 0.15,
});

const T_MAX = 0.35, T_MIN = 0.05; // tempo della testina 1, da nastro lento a nastro veloce

/** Tempo della testina 1 in secondi per una posizione di VELOCITÀ (0 lento, 1 veloce). */
export const headTime = (rate) => T_MAX * Math.pow(T_MIN / T_MAX, rate);
/** Posizione di VELOCITÀ che dà un certo tempo della testina 1 (per il TAP). */
export const rateFor = (sec) => Math.log(Math.min(T_MAX, Math.max(T_MIN, sec)) / T_MAX) / Math.log(T_MIN / T_MAX);

/** Guadagno di un giro di ripetizioni: dolce fino a metà, oltre l'85% si autoalimenta. */
export const loopGain = (repeat) =>
  repeat < 0.85 ? 0.92 * Math.pow(repeat / 0.85, 1.6) : 0.92 + ((repeat - 0.85) / 0.15) * 0.23;

/** Ripetizioni che si sentono (fino a −30 dB), come testo: "1×" … "∞". */
export function repeatsText(repeat) {
  const g = loopGain(repeat);
  if (g >= 0.92) return "∞";
  return Math.max(1, Math.min(99, Math.ceil(Math.log(0.03) / Math.log(Math.max(g, 0.001))))) + "×";
}

/** Descrizione breve di un modo, per esempio "T1+2+3 + molla". */
export function describeMode(m) {
  const a = MODES[m], h = [1, 2, 3].filter((i) => a[i - 1]);
  return (h.length ? "T" + h.join("+") : "") + (a[3] ? (h.length ? " + molla" : "solo molla") : "");
}

const curve = (k) => {
  const c = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
};
const slope = (k) => k / Math.tanh(k); // guadagno della saturazione a basso livello
const driveK = (p) => 0.8 + p.drive * 5;
const satK = (p) => 1 + p.sat * 4;

function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/** Risposta della molla: «boing» che scendono di frequenza ogni ~32 ms, più una coda metallica. */
function springIR(ac) {
  const sr = ac.sampleRate, len = Math.floor(sr * 2.6), b = ac.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let seed = ch ? 7 : 3;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    for (let n = 0; n < 70; n++) {
      const t0 = Math.floor((n * 0.032 + rnd() * 0.004 + ch * 0.003) * sr);
      const amp = Math.exp(-n * 0.07) * (n % 2 ? -0.5 : 0.5), L = Math.floor(0.024 * sr);
      let ph = 0;
      for (let i = 0; i < L && t0 + i < len; i++) {
        const f = 3600 * Math.pow(300 / 3600, i / L);
        ph += (2 * Math.PI * f) / sr;
        d[t0 + i] += amp * Math.sin(ph) * Math.sin((Math.PI * i) / L);
      }
    }
    for (let i = 0; i < len; i++) d[i] += (rnd() * 2 - 1) * 0.05 * Math.exp(-i / (sr * 0.7));
  }
  return b;
}

/**
 * Crea un R-ECHO nel contesto audio `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] parametri iniziali (quelli mancanti prendono DEFAULTS)
 * @returns l'eco: { input, output, analyser, params, set, setAll, toJSON, tap, headTimes, dispose }
 */
export function createREcho(ac, initial) {
  const p = { ...DEFAULTS, ...(initial || {}) };
  const g = () => ac.createGain();
  const f = (type, fr, q) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = fr; if (q != null) x.Q.value = q; return x; };
  const timers = [], sources = [];

  // ingresso e drive del preamplificatore
  const input = g(), inLvl = g(), pre = ac.createWaveShaper(), preOut = g();
  pre.oversample = "2x";
  input.connect(inLvl); inLvl.connect(pre); pre.connect(preOut);
  const analyser = ac.createAnalyser(); analyser.fftSize = 1024; preOut.connect(analyser);

  // nastro: punto di registrazione e tre testine, sparse nello stereo
  const rec = g(); preOut.connect(rec);
  const d = [0, 1, 2].map(() => ac.createDelay(4)), h = [0, 1, 2].map(() => g());
  const pan = [0, 1, 2].map(() => ac.createStereoPanner());
  const heads = g(), st = g();
  d.forEach((x, i) => { rec.connect(x); x.connect(h[i]); h[i].connect(heads); h[i].connect(pan[i]); pan[i].connect(st); });

  // giro delle ripetizioni
  const fbHP = f("highpass", 110, 0.5), fbLP = f("lowpass", 5000, 0.4), fbSat = ac.createWaveShaper(), fb = g();
  heads.connect(fbHP); fbHP.connect(fbLP); fbLP.connect(fbSat); fbSat.connect(fb); fb.connect(rec);

  // uscita dell'eco
  const wearLP = f("lowpass", 9000, 0.3), drop = g(), lo = f("lowshelf", 220), hi = f("highshelf", 3200), ev = g();
  st.connect(wearLP); wearLP.connect(drop); drop.connect(lo); lo.connect(hi); hi.connect(ev);
  const sp = ac.createChannelSplitter(2), mg = ac.createChannelMerger(2), haas = ac.createDelay(0.05);
  ev.connect(sp); sp.connect(mg, 0, 0); sp.connect(haas, 1); haas.connect(mg, 0, 1);
  const output = g(); mg.connect(output);

  // fruscio
  const nz = ac.createBufferSource(); nz.buffer = noiseBuf(ac, 3); nz.loop = true;
  const hiss = g(), hhp = f("highpass", 2500); nz.connect(hhp); hhp.connect(hiss); hiss.connect(drop);
  sources.push(nz);

  // molla: riceve il diretto e le ripetizioni
  const sIn = g(); sIn.gain.value = 0.6; preOut.connect(sIn); heads.connect(sIn);
  const conv = ac.createConvolver(); conv.buffer = springIR(ac);
  const sv = g(); sIn.connect(conv); conv.connect(sv); sv.connect(output);

  // wow, flutter e deriva
  const wowO = ac.createOscillator(); wowO.frequency.value = 0.7;
  const flO = ac.createOscillator(); flO.frequency.value = 6.8;
  const dr = ac.createBufferSource(); dr.buffer = noiseBuf(ac, 4); dr.loop = true;
  const drLP = f("lowpass", 1.2, 0.5); dr.connect(drLP);
  const mw = [0, 1, 2].map(() => g()), mf = [0, 1, 2].map(() => g()), md = [0, 1, 2].map(() => g());
  d.forEach((x, i) => {
    wowO.connect(mw[i]); mw[i].connect(x.delayTime);
    flO.connect(mf[i]); mf[i].connect(x.delayTime);
    drLP.connect(md[i]); md[i].connect(x.delayTime);
  });
  sources.push(wowO, flO, dr);
  sources.forEach((s) => s.start());

  // cali di livello del nastro consumato (solo nel contesto in tempo reale)
  if (typeof setInterval === "function" && !(typeof OfflineAudioContext !== "undefined" && ac instanceof OfflineAudioContext))
    timers.push(setInterval(() => {
      if (Math.random() > p.wear * 0.25) return;
      const t = ac.currentTime;
      drop.gain.setTargetAtTime(1 - 0.6 * p.wear, t, 0.01);
      drop.gain.setTargetAtTime(1, t + 0.05 + Math.random() * 0.12, 0.03);
    }, 250));

  let lastDrive = null, lastSat = null;
  function apply(first) {
    const t = ac.currentTime, T = headTime(p.rate), r = RATIOS[p.ratio] || RATIOS.reg, m = MODES[p.mode];
    const tc = first ? 0 : 0.3; // 0,3 s di inerzia: cambiando velocità l'intonazione scivola
    // la prima volta i valori vanno messi subito, poi si muovono con un po' di morbidezza
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    const nh = m[0] + m[1] + m[2], norm = nh ? 1 / Math.sqrt(nh) : 0;
    if (lastDrive !== p.drive) { lastDrive = p.drive; pre.curve = curve(driveK(p)); }
    if (lastSat !== p.sat) { lastSat = p.sat; fbSat.curve = curve(satK(p)); }
    to(preOut.gain, 1 / Math.sqrt(slope(driveK(p))), 0.02);
    to(inLvl.gain, p.bypass ? 0 : p.inLvl * 2.4, 0.02); // in bypass non entra niente, le code continuano
    d.forEach((x, i) => {
      const dt = T * r[i];
      if (tc) x.delayTime.setTargetAtTime(dt, t, tc); else x.delayTime.setValueAtTime(dt, t);
      to(h[i].gain, m[i] * norm, 0.03);
      to(pan[i].pan, (i - 1) * 0.8 * p.width, 0.05);
      const w = p.wow * (1 + p.wear * 1.5);
      to(mw[i].gain, dt * 0.006 * w, 0.05);
      to(mf[i].gain, dt * 0.0012 * w, 0.05);
      to(md[i].gain, dt * 0.02 * w, 0.05);
    });
    to(haas.delayTime, p.width * 0.014, 0.05);
    to(fb.gain, nh ? loopGain(p.repeat) / (slope(satK(p)) * Math.sqrt(nh)) : 0, 0.03);
    to(fbLP.frequency, 5200 - 2800 * p.wear, 0.05);
    to(wearLP.frequency, 9500 - 6000 * p.wear, 0.05);
    to(lo.gain, (p.bass - 0.5) * 24, 0.03);
    to(hi.gain, (p.treble - 0.5) * 24, 0.03);
    to(ev.gain, nh ? p.echo * 1.1 : 0, 0.03);
    to(hiss.gain, nh ? p.hiss * 0.03 * (1 + p.wear) : 0, 0.05);
    to(sv.gain, m[3] ? p.spring * 0.9 : 0, 0.03);
    to(output.gain, p.outLvl * 1.25, 0.03);
  }

  const clean = (k, v) => {
    if (k === "mode") return Math.min(12, Math.max(1, Math.round(v)));
    if (k === "ratio") return v === "old" ? "old" : "reg";
    if (k === "bypass") return !!v;
    return Math.min(1, Math.max(0, +v));
  };

  apply(true);

  let taps = [];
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
    /** Tempi delle tre testine in secondi, con le distanze scelte. */
    headTimes() { const T = headTime(p.rate); return (RATIOS[p.ratio] || RATIOS.reg).map((k) => T * k); },
    /** Un colpo di TAP: dal secondo colpo regola VELOCITÀ. Restituisce il tempo della testina 1 o null. */
    tap(now = performance.now() / 1000) {
      taps = taps.filter((x) => now - x < 2); taps.push(now);
      if (taps.length < 2) return null;
      let dt = taps[taps.length - 1] - taps[taps.length - 2];
      while (dt > T_MAX) dt /= 2;
      dt = Math.max(T_MIN, dt);
      p.rate = rateFor(dt); apply();
      return dt;
    },
    /** Ferma tutto e stacca i nodi. */
    dispose() {
      timers.forEach(clearInterval);
      sources.forEach((s) => { try { s.stop(); } catch (e) {} });
      input.disconnect(); output.disconnect();
    },
  };
}
