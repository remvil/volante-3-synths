// ------------------------------------------------------------------------------------------------
// TAMBURO: eco a tamburo magnetico, come quelli italiani degli anni '60. Solo il motore audio,
// senza grafica.
//
// Un tamburo che gira con una testina di registrazione e quattro testine di lettura alla stessa
// distanza una dall'altra: le ripetizioni arrivano a T, 2T, 3T, 4T. Rispetto al nastro il suono è
// più scuro e morbido: niente wow del nastro, solo una leggera oscillazione del motore, pochissimo
// fruscio. Lo SWELL rimanda al tamburo la somma di tutte e quattro le testine: le ripetizioni si
// sommano una sull'altra e la coda «sboccia», cresce prima di spegnersi.
//
// Come si collega in Volante (ancora da fare, vedi docs/tamburo/NOTE.md), come R-ECHO:
//   const tamburo = createTamburo(ac);            un solo tamburo condiviso
//   strumento.mandata.connect(tamburo.input);     ogni strumento ha la sua manopola di mandata
//   tamburo.output.connect(ingressoMaster);       il ritorno entra prima di compressore e limiter
//
// Parametri: tutti tra 0 e 1, salvo le testine `h1`…`h4` (accese / spente).
// I valori sono quelli che si salvano nel programma (banco): tamburo.toJSON() / tamburo.setAll(obj).
//
// Il percorso del segnale:
//   ingresso → drive (saturazione del preamplificatore) → testina di registrazione
//   → quattro testine di lettura (DelayNode a T, 2T, 3T, 4T)
//   → RIPETIZIONI: le testine accese → passa-alto, passa-basso (TONO), saturazione → registrazione
//   → SWELL: tutte e quattro le testine → due passa-basso → stessa saturazione → registrazione
//   → uscita: passa-basso (TONO), calore sui bassi, livello, ampiezza stereo
// L'oscillazione del motore muove insieme il tempo di tutte le testine, in proporzione al ritardo.
// ------------------------------------------------------------------------------------------------

/** Valori iniziali: sono anche quelli di un programma che non ha salvato il tamburo. */
export const DEFAULTS = Object.freeze({
  h1: true, h2: false, h3: true, h4: false,
  speed: 0.5, repeat: 0.4, swell: 0, level: 0.7,
  drive: 0.3, tone: 0.4, wobble: 0.3, width: 0.5,
});

/** Chiavi delle quattro testine di lettura. */
export const HEADS = ["h1", "h2", "h3", "h4"];

const T_MAX = 0.3, T_MIN = 0.075; // tempo della testina 1, da tamburo lento a tamburo veloce

/** Tempo della testina 1 in secondi per una posizione di VELOCITÀ (0 lento, 1 veloce). */
export const headTime = (speed) => T_MAX * Math.pow(T_MIN / T_MAX, speed);
/** Posizione di VELOCITÀ che dà un certo tempo della testina 1 (per il TAP). */
export const speedFor = (sec) => Math.log(Math.min(T_MAX, Math.max(T_MIN, sec)) / T_MAX) / Math.log(T_MIN / T_MAX);

/** Guadagno di un giro di ripetizioni: dolce fino a metà, oltre l'85% si autoalimenta. */
export const loopGain = (repeat) =>
  repeat < 0.85 ? 0.92 * Math.pow(repeat / 0.85, 1.6) : 0.92 + ((repeat - 0.85) / 0.15) * 0.23;

/**
 * Guadagno del giro dello SWELL: riempie lo spazio che le RIPETIZIONI lasciano sotto 0,97,
 * così con lo SWELL al massimo la coda cresce ma non parte da sola (lo fanno solo le RIPETIZIONI).
 */
export const swellGain = (swell, repeat) => swell * 0.9 * Math.max(0, 0.97 - loopGain(repeat));

/** Ripetizioni che si sentono (fino a −30 dB), come testo: "1×" … "∞". */
export function repeatsText(repeat) {
  const g = loopGain(repeat);
  if (g >= 0.92) return "∞";
  return Math.max(1, Math.min(99, Math.ceil(Math.log(0.03) / Math.log(Math.max(g, 0.001))))) + "×";
}

/** Descrizione breve delle testine accese, per esempio "T1+3". */
export function describeHeads(p) {
  const on = [1, 2, 3, 4].filter((i) => p["h" + i]);
  return on.length ? "T" + on.join("+") : "nessuna testina";
}

const curve = (k) => {
  const c = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
};
const slope = (k) => k / Math.tanh(k); // guadagno della saturazione a basso livello
const driveK = (p) => 0.8 + p.drive * 5;
const SAT_K = 1.6; // saturazione fissa del giro: il tamburo satura poco e in modo morbido

/** Frequenza del passa-basso per una posizione di TONO (0 scuro, 1 chiaro). */
const toneHz = (tone, lo, hi) => lo * Math.pow(hi / lo, tone);

function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}

/**
 * Crea un TAMBURO nel contesto audio `ac`.
 * @param {BaseAudioContext} ac
 * @param {object} [initial] parametri iniziali (quelli mancanti prendono DEFAULTS)
 * @returns il tamburo: { input, output, analyser, params, set, setAll, toJSON, headTimes, tap, dispose }
 */
export function createTamburo(ac, initial) {
  const clean = (k, v) => (HEADS.includes(k) ? !!v : Math.min(1, Math.max(0, +v || 0)));
  const p = {};
  for (const k in DEFAULTS) p[k] = clean(k, initial && k in initial ? initial[k] : DEFAULTS[k]);
  const g = () => ac.createGain();
  const f = (type, fr, q) => { const x = ac.createBiquadFilter(); x.type = type; x.frequency.value = fr; if (q != null) x.Q.value = q; return x; };
  const sources = [];

  // ingresso e drive del preamplificatore
  const input = g(), pre = ac.createWaveShaper(), preOut = g();
  pre.oversample = "2x";
  input.connect(pre); pre.connect(preOut);
  const analyser = ac.createAnalyser(); analyser.fftSize = 1024; preOut.connect(analyser);

  // tamburo: testina di registrazione e quattro testine di lettura, sparse nello stereo
  const rec = g(); preOut.connect(rec);
  const d = [0, 1, 2, 3].map(() => ac.createDelay(2)), h = [0, 1, 2, 3].map(() => g());
  const pan = [0, 1, 2, 3].map(() => ac.createStereoPanner());
  const heads = g(), all = g(), st = g();
  d.forEach((x, i) => {
    rec.connect(x); x.connect(h[i]); x.connect(all);
    h[i].connect(heads); h[i].connect(pan[i]); pan[i].connect(st);
  });

  // giro delle ripetizioni (solo le testine accese) e giro dello swell (tutte le testine)
  const loop = g(), sat = ac.createWaveShaper(); sat.curve = curve(SAT_K);
  const fbHP = f("highpass", 90, 0.5), fbLP = f("lowpass", 3000, 0.5), fb = g();
  heads.connect(fbHP); fbHP.connect(fbLP); fbLP.connect(fb); fb.connect(loop);
  // lo swell rimanda la somma delle quattro testine: ogni ripetizione si somma alle precedenti e la
  // coda cresce piano (l'attacco lento) prima di spegnersi. Due passa-basso dolci la arrotondano,
  // così il colpo rientra più morbido e la coda sboccia invece di battere.
  const swLP = f("lowpass", 1800, 0.5), swLP2 = f("lowpass", 2600, 0.5), sw = g();
  all.connect(swLP); swLP.connect(swLP2); swLP2.connect(sw); sw.connect(loop);
  loop.connect(sat); sat.connect(rec);

  // uscita del tamburo: più scura del nastro, un po' di calore sui bassi
  const outLP = f("lowpass", 5000, 0.4), warm = f("lowshelf", 250), ev = g();
  warm.gain.value = 2;
  st.connect(outLP); outLP.connect(warm); warm.connect(ev);
  const sp = ac.createChannelSplitter(2), mg = ac.createChannelMerger(2), haas = ac.createDelay(0.05);
  ev.connect(sp); sp.connect(mg, 0, 0); sp.connect(haas, 1); haas.connect(mg, 0, 1);
  const output = g(); mg.connect(output);

  // pochissimo fruscio, scuro
  const nz = ac.createBufferSource(); nz.buffer = noiseBuf(ac, 3); nz.loop = true;
  const hiss = g(), hbp = f("bandpass", 3000, 0.5); nz.connect(hbp); hbp.connect(hiss); hiss.connect(outLP);
  sources.push(nz);

  // oscillazione del motore: un'onda lenta più una deriva casuale, uguale per tutte le testine
  const motO = ac.createOscillator(); motO.frequency.value = 0.9;
  const dr = ac.createBufferSource(); dr.buffer = noiseBuf(ac, 4); dr.loop = true;
  const drLP = f("lowpass", 0.8, 0.5); dr.connect(drLP);
  const mo = [0, 1, 2, 3].map(() => g()), md = [0, 1, 2, 3].map(() => g());
  d.forEach((x, i) => { motO.connect(mo[i]); mo[i].connect(x.delayTime); drLP.connect(md[i]); md[i].connect(x.delayTime); });
  sources.push(motO, dr);
  sources.forEach((s) => s.start());

  let lastDrive = null, started = false;
  function apply() {
    const first = !started; started = true;
    const t = ac.currentTime, T = headTime(p.speed);
    const tc = first ? 0 : 0.25; // 0,25 s di inerzia del motore: cambiando velocità l'intonazione scivola
    // la prima volta i valori vanno messi subito, poi si muovono con un po' di morbidezza
    const to = (param, v, k) => (first ? param.setValueAtTime(v, t) : param.setTargetAtTime(v, t, k));
    const on = HEADS.map((k) => (p[k] ? 1 : 0)), nh = on[0] + on[1] + on[2] + on[3], norm = nh ? 1 / Math.sqrt(nh) : 0;
    if (lastDrive !== p.drive) { lastDrive = p.drive; pre.curve = curve(driveK(p)); }
    to(preOut.gain, 1 / Math.sqrt(slope(driveK(p))), 0.02);
    d.forEach((x, i) => {
      const dt = T * (i + 1);
      if (tc) x.delayTime.setTargetAtTime(dt, t, tc); else x.delayTime.setValueAtTime(dt, t);
      to(h[i].gain, on[i] * norm, 0.03);
      to(pan[i].pan, (i - 1.5) * 0.5 * p.width, 0.05);
      to(mo[i].gain, dt * 0.004 * p.wobble, 0.05);
      to(md[i].gain, dt * 0.012 * p.wobble, 0.05);
    });
    to(haas.delayTime, p.width * 0.012, 0.05);
    // i guadagni tengono conto della pendenza della saturazione e del numero di testine accese:
    // un giro intero vale loopGain(repeat) qualunque sia la combinazione
    const ks = slope(SAT_K);
    to(fb.gain, nh ? loopGain(p.repeat) / (ks * Math.sqrt(nh)) : 0, 0.03);
    to(sw.gain, nh ? swellGain(p.swell, p.repeat) / (ks * 4) : 0, 0.08);
    to(fbLP.frequency, toneHz(p.tone, 1400, 6000), 0.05);
    to(swLP.frequency, toneHz(p.tone, 900, 3500), 0.05);
    to(swLP2.frequency, toneHz(p.tone, 1300, 5000), 0.05);
    to(outLP.frequency, toneHz(p.tone, 1800, 9000), 0.05);
    to(ev.gain, nh ? p.level * 1.2 : 0, 0.03);
    to(hiss.gain, nh ? 0.004 * p.level : 0, 0.05);
  }

  apply();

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
    /** Tempi delle quattro testine in secondi: T, 2T, 3T, 4T. */
    headTimes() { const T = headTime(p.speed); return [1, 2, 3, 4].map((k) => T * k); },
    /** Un colpo di TAP: dal secondo colpo regola VELOCITÀ. Restituisce il tempo della testina 1 o null. */
    tap(now = performance.now() / 1000) {
      taps = taps.filter((x) => now - x < 2); taps.push(now);
      if (taps.length < 2) return null;
      let dt = taps[taps.length - 1] - taps[taps.length - 2];
      while (dt > T_MAX) dt /= 2;
      dt = Math.max(T_MIN, dt);
      p.speed = speedFor(dt); apply();
      return dt;
    },
    /** Ferma tutto e stacca i nodi. */
    dispose() {
      sources.forEach((s) => { try { s.stop(); } catch (e) {} });
      input.disconnect(); output.disconnect();
    },
  };
}
