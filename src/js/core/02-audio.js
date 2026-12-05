// =============== AUDIO ===============
let MV = 1;
try {
  const m = parseFloat(localStorage.getItem("v3mv"));
  if (m >= 0 && m <= 1.2) MV = m;
} catch (_) {}
let monoMWv = 0;
function monoMW(v) {
  monoMWv = v;
  if (!ac) return;
  const t = ac.currentTime;
  lfoP.gain.setTargetAtTime(P.lfoPitch + v * 60, t, 0.02);
  lfoF.gain.setTargetAtTime(P.lfoFilt + v * 2400, t, 0.02);
}
let mvol = null,
  lim = null,
  mkup = null,
  ac,
  master,
  bus,
  comp,
  delay,
  fb,
  wet,
  lfo,
  lfoP,
  lfoF,
  bend,
  fWheel,
  noiseBuf,
  pulseWave,
  sharkWave,
  analyser,
  satCurve;
const voices = [];
const midiF = (n) => 440 * Math.pow(2, (n - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function holdP(p, t) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    const v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
  }
}

function initAudio() {
  if (ac) {
    if (ac.state !== "running") ac.resume();
    return;
  }
  ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
  comp = ac.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.2;
  master = ac.createGain();
  bus = ac.createGain();
  delay = ac.createDelay(2);
  fb = ac.createGain();
  wet = ac.createGain();
  const tape = ac.createBiquadFilter();
  tape.type = "lowpass";
  tape.frequency.value = 2600;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 180;
  bus.connect(master);
  bus.connect(delay);
  delay.connect(tape);
  tape.connect(hp);
  hp.connect(fb);
  fb.connect(delay);
  hp.connect(wet);
  wet.connect(master);
  const wow = ac.createOscillator(),
    wowG = ac.createGain();
  wow.frequency.value = 0.6;
  wowG.gain.value = 0.0025;
  wow.connect(wowG);
  wowG.connect(delay.delayTime);
  wow.start();
  analyser = ac.createAnalyser();
  analyser.fftSize = 1024;
  // uscita più alta: guadagno fisso dopo il compressore (+4 dB) e limitatore finale a -1,5 dB che impedisce di saturare l'impianto
  mkup = ac.createGain();
  mkup.gain.value = 1.6;
  lim = ac.createDynamicsCompressor();
  lim.threshold.value = -1.5;
  lim.knee.value = 0;
  lim.ratio.value = 20;
  lim.attack.value = 0.001;
  lim.release.value = 0.12;
  mvol = ac.createGain();
  mvol.gain.value = MV;
  master.connect(comp);
  comp.connect(mkup);
  mkup.connect(mvol);
  mvol.connect(lim);
  lim.connect(analyser);
  analyser.connect(ac.destination);
  lfo = ac.createOscillator();
  lfoP = ac.createGain();
  lfoF = ac.createGain();
  lfo.connect(lfoP);
  lfo.connect(lfoF);
  lfo.start();
  bend = ac.createConstantSource();
  bend.offset.value = 0;
  bend.start();
  fWheel = ac.createConstantSource();
  fWheel.offset.value = 0;
  fWheel.start();
  const len = ac.sampleRate * 2;
  noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const N = 64;
  let re = new Float32Array(N),
    im = new Float32Array(N);
  for (let n = 1; n < N; n++) re[n] = Math.sin(n * Math.PI * 0.16) / n;
  pulseWave = ac.createPeriodicWave(re, im);
  re = new Float32Array(N);
  im = new Float32Array(N);
  for (let n = 1; n < N; n++) {
    const saw = (n % 2 ? 1 : -1) / n,
      tri = n % 2 ? ((((n - 1) / 2) % 2 ? -1 : 1) * 1.6) / (n * n) : 0;
    im[n] = 0.55 * saw + 0.45 * tri;
  }
  sharkWave = ac.createPeriodicWave(re, im);
  satCurve = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) {
    const x = i / 1023.5 - 1;
    satCurve[i] = Math.tanh(2.5 * x) / Math.tanh(2.5);
  }
  padAudioInit();
  applyGlobals();
  loop();
}

function applyGlobals() {
  if (!ac) return;
  const t = ac.currentTime;
  master.gain.setTargetAtTime(P.vol, t, 0.02);
  delay.delayTime.setTargetAtTime(P.dTime, t, 0.08);
  fb.gain.setTargetAtTime(P.dFb, t, 0.02);
  wet.gain.setTargetAtTime(P.dMix, t, 0.02);
  lfo.frequency.setTargetAtTime(P.lfoRate, t, 0.02);
  if (lfo.type !== P.lfoWave) lfo.type = P.lfoWave;
  lfoP.gain.setTargetAtTime(P.lfoPitch + monoMWv * 60, t, 0.02);
  lfoF.gain.setTargetAtTime(P.lfoFilt + monoMWv * 2400, t, 0.02);
  voices.forEach((v) => v.update());
}
function setWave(osc, w) {
  if (osc._w === w) return;
  osc._w = w;
  if (w === "pulse") osc.setPeriodicWave(pulseWave);
  else if (w === "shark") osc.setPeriodicWave(sharkWave);
  else osc.type = w;
}

class Voice {
  constructor(n, t) {
    this.mix = ac.createGain();
    this.shp = ac.createWaveShaper();
    this.shp.curve = satCurve;
    this.shp.oversample = "2x";
    this.f1 = ac.createBiquadFilter();
    this.f2 = ac.createBiquadFilter();
    this.f1.type = this.f2.type = "lowpass";
    this.post = ac.createGain();
    this.post.gain.value = 0.5;
    this.vca = ac.createGain();
    this.vca.gain.value = 0;
    this.mix.connect(this.shp);
    this.shp.connect(this.f1);
    this.f1.connect(this.f2);
    this.f2.connect(this.post);
    this.post.connect(this.vca);
    this.vca.connect(bus);
    this.fs = [this.f1, this.f2];
    this.fs.forEach((f) => {
      lfoF.connect(f.detune);
      fWheel.connect(f.detune);
    });
    this.oscs = P.osc.map(() => {
      const osc = ac.createOscillator(),
        g = ac.createGain();
      g.gain.value = 0;
      osc.connect(g);
      g.connect(this.mix);
      lfoP.connect(osc.detune);
      bend.connect(osc.detune);
      osc.start(t);
      return { osc, g };
    });
    this.nz = ac.createBufferSource();
    this.nz.buffer = noiseBuf;
    this.nz.loop = true;
    this.ng = ac.createGain();
    this.ng.gain.value = 0;
    this.nz.connect(this.ng);
    this.ng.connect(this.mix);
    this.nz.start(t, Math.random() * 1.5);
    this.releasing = false;
    this.dead = false;
    this.setNote(n, t, 0);
    this.update();
  }
  fFreq(n) {
    return clamp(P.cutoff * Math.pow(midiF(n) / 261.63, P.kt), 20, 18000);
  }
  setNote(n, t, glide) {
    this.note = n;
    const f = midiF(n);
    const go = (p, v) => {
      if (!glide) {
        p.cancelScheduledValues(t);
        p.setValueAtTime(v, t);
      } else {
        holdP(p, t);
        p.setTargetAtTime(v, t, glide / 3);
      }
    };
    this.oscs.forEach(({ osc }, i) => go(osc.frequency, f * Math.pow(2, P.osc[i].foot - 2)));
    const ff = this.fFreq(n);
    this.fs.forEach((fl) => go(fl.frequency, ff));
  }
  update() {
    const t = ac.currentTime;
    this.oscs.forEach(({ osc, g }, i) => {
      const o = P.osc[i];
      setWave(osc, o.wave);
      osc.detune.setTargetAtTime(o.tune * 100, t, 0.01);
      g.gain.setTargetAtTime(o.on ? o.lvl : 0, t, 0.01);
    });
    this.ng.gain.setTargetAtTime(P.noise, t, 0.01);
    this.mix.gain.setTargetAtTime(0.12 * P.drive, t, 0.01);
    const ff = this.fFreq(this.note);
    this.fs.forEach((f) => f.frequency.setTargetAtTime(ff, t, 0.01));
    this.f1.Q.setTargetAtTime(P.res * 0.3, t, 0.01);
    this.f2.Q.setTargetAtTime(P.res, t, 0.01);
  }
  trigger(t, acc) {
    clearTimeout(this.kill);
    this.releasing = false;
    const pk = acc ? 1.3 : 1,
      g = this.vca.gain;
    holdP(g, t);
    g.linearRampToValueAtTime(pk, t + P.aa);
    g.setTargetAtTime(P.as * pk, t + P.aa, P.ad / 4 + 0.001);
    const fp = P.famt * 1200 * (acc ? 1.4 : 1);
    this.fs.forEach((f) => {
      const d = f.detune;
      holdP(d, t);
      d.linearRampToValueAtTime(fp, t + P.fa);
      d.setTargetAtTime(fp * P.fs, t + P.fa, P.fd / 4 + 0.001);
    });
  }
  release(t) {
    if (this.releasing) return;
    this.releasing = true;
    holdP(this.vca.gain, t);
    this.vca.gain.setTargetAtTime(0, t, P.ar / 4 + 0.001);
    this.fs.forEach((f) => {
      holdP(f.detune, t);
      f.detune.setTargetAtTime(0, t, P.fr / 4 + 0.001);
    });
    clearTimeout(this.kill);
    this.kill = setTimeout(() => this.stop(), (t - ac.currentTime + P.ar * 1.6 + 0.25) * 1000);
  }
  stop() {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.kill);
    this.oscs.forEach(({ osc }) => {
      try {
        osc.stop();
      } catch (e) {}
      try {
        lfoP.disconnect(osc.detune);
        bend.disconnect(osc.detune);
      } catch (e) {}
    });
    this.fs.forEach((f) => {
      try {
        lfoF.disconnect(f.detune);
        fWheel.disconnect(f.detune);
      } catch (e) {}
    });
    try {
      this.nz.stop();
    } catch (e) {}
    this.vca.disconnect();
    const i = voices.indexOf(this);
    if (i >= 0) voices.splice(i, 1);
  }
}

// motore note (con tempo)
function engOn(n, t, o = {}) {
  if (P.mono) {
    let v = voices[0];
    if (!v) {
      v = new Voice(n, t);
      voices.push(v);
      v.trigger(t, o.acc);
      return;
    }
    const leg = o.legato && !v.releasing;
    v.setNote(n, t, leg && o.glide != null ? o.glide : P.glide);
    if (!leg) v.trigger(t, o.acc);
  } else {
    voices.filter((v) => v.note === n && !v.releasing).forEach((v) => v.release(t));
    if (voices.length >= 10) voices[0].stop();
    const v = new Voice(n, t);
    voices.push(v);
    v.trigger(t, o.acc);
  }
}
function engOff(n, t) {
  if (P.mono) {
    const v = voices[0];
    if (v && (n == null || v.note === n)) v.release(t);
  } else voices.filter((v) => (n == null || v.note === n) && !v.releasing).forEach((v) => v.release(t));
}
const now = () => ac.currentTime;
