// =============== AUDIO ===============
// ------------------------------------------------------------------------------------------------
// Catena audio comune a tutta l'app: AudioContext, volume master, compressore, limitatore, delay a
// nastro, LFO e ruote. La classe Voice è una nota del Volante-3: oscillatori, saturazione, due
// filtri passa-basso in serie e VCA con inviluppo. startVoice e releaseVoice accendono e rilasciano
// le note.
//
// Definisce: masterVolume, synthModWheelAmount, setSynthModWheel, masterVolumeGain, limiter,
//   makeupGain, audioCtx, master, bus, comp, delay, delayFeedback, delayWet, lfo, lfoToPitch,
//   lfoToFilter, pitchBendSource, filterWheelSource, noiseBuf, pulseWave, sharkWave, analyser,
//   satCurve, voices, midiNoteToHz, clamp, holdParamAt, initAudio, applyGlobals, setWave, Voice,
//   startVoice, releaseVoice, now.
//
// Usa da altri file:
//   core/01-stato.js: synthParams.
//   core/05-interfaccia.js: drawScope.
//   core/06-drumpad.js: padAudioInit.
// ------------------------------------------------------------------------------------------------
let masterVolume = 1;
try {
  const m = parseFloat(localStorage.getItem("v3mv"));
  if (m >= 0 && m <= 1.2) masterVolume = m;
} catch (_) {}
let synthModWheelAmount = 0;
function setSynthModWheel(v) {
  synthModWheelAmount = v;
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  lfoToPitch.gain.setTargetAtTime(synthParams.lfoPitch + v * 60, t, 0.02);
  lfoToFilter.gain.setTargetAtTime(synthParams.lfoFilt + v * 2400, t, 0.02);
}
let masterVolumeGain = null,
  limiter = null,
  makeupGain = null,
  audioCtx,
  master,
  bus,
  comp,
  delay,
  delayFeedback,
  delayWet,
  lfo,
  lfoToPitch,
  lfoToFilter,
  pitchBendSource,
  filterWheelSource,
  noiseBuf,
  pulseWave,
  sharkWave,
  analyser,
  satCurve;
const voices = [];
const midiNoteToHz = (n) => 440 * Math.pow(2, (n - 69) / 12);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function holdParamAt(p, t) {
  if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
  else {
    const v = p.value;
    p.cancelScheduledValues(t);
    p.setValueAtTime(v, t);
  }
}

// Effetti nuovi (src/moduli/effects/rack.js): R-ECHO e Tamburo condivisi, e per ogni strumento una
// striscia con l'ensemble in serie e le due mandate. Le impostazioni condivise sono in v3fx.
let fxRack = null;
function fxSharedSettings() {
  try {
    return JSON.parse(localStorage.getItem("v3fx") || "null") || {};
  } catch (_) {
    return {};
  }
}
function initAudio() {
  if (audioCtx) {
    if (audioCtx.state !== "running") audioCtx.resume();
    return;
  }
  audioCtx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
  comp = audioCtx.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.2;
  master = audioCtx.createGain();
  bus = audioCtx.createGain();
  delay = audioCtx.createDelay(2);
  delayFeedback = audioCtx.createGain();
  delayWet = audioCtx.createGain();
  const tape = audioCtx.createBiquadFilter();
  tape.type = "lowpass";
  tape.frequency.value = 2600;
  const hp = audioCtx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 180;
  bus.connect(master);
  bus.connect(delay);
  delay.connect(tape);
  tape.connect(hp);
  hp.connect(delayFeedback);
  delayFeedback.connect(delay);
  hp.connect(delayWet);
  delayWet.connect(master);
  const wow = audioCtx.createOscillator(),
    wowG = audioCtx.createGain();
  wow.frequency.value = 0.6;
  wowG.gain.value = 0.0025;
  wow.connect(wowG);
  wowG.connect(delay.delayTime);
  wow.start();
  analyser = audioCtx.createAnalyser();
  analyser.fftSize = 1024;
  // uscita più alta: guadagno fisso dopo il compressore (+4 dB) e limitatore finale a -1,5 dB che impedisce di saturare l'impianto
  makeupGain = audioCtx.createGain();
  makeupGain.gain.value = 1.6;
  limiter = audioCtx.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.12;
  masterVolumeGain = audioCtx.createGain();
  masterVolumeGain.gain.value = masterVolume;
  fxRack = volanteFx.createFxRack(audioCtx, comp, fxSharedSettings());
  master.connect(fxRack.strip("synth").input);
  comp.connect(makeupGain);
  makeupGain.connect(masterVolumeGain);
  masterVolumeGain.connect(limiter);
  limiter.connect(analyser);
  analyser.connect(audioCtx.destination);
  lfo = audioCtx.createOscillator();
  lfoToPitch = audioCtx.createGain();
  lfoToFilter = audioCtx.createGain();
  lfo.connect(lfoToPitch);
  lfo.connect(lfoToFilter);
  lfo.start();
  pitchBendSource = audioCtx.createConstantSource();
  pitchBendSource.offset.value = 0;
  pitchBendSource.start();
  filterWheelSource = audioCtx.createConstantSource();
  filterWheelSource.offset.value = 0;
  filterWheelSource.start();
  const len = audioCtx.sampleRate * 2;
  noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const N = 64;
  let re = new Float32Array(N),
    im = new Float32Array(N);
  for (let n = 1; n < N; n++) re[n] = Math.sin(n * Math.PI * 0.16) / n;
  pulseWave = audioCtx.createPeriodicWave(re, im);
  re = new Float32Array(N);
  im = new Float32Array(N);
  for (let n = 1; n < N; n++) {
    const saw = (n % 2 ? 1 : -1) / n,
      tri = n % 2 ? ((((n - 1) / 2) % 2 ? -1 : 1) * 1.6) / (n * n) : 0;
    im[n] = 0.55 * saw + 0.45 * tri;
  }
  sharkWave = audioCtx.createPeriodicWave(re, im);
  satCurve = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) {
    const x = i / 1023.5 - 1;
    satCurve[i] = Math.tanh(2.5 * x) / Math.tanh(2.5);
  }
  padAudioInit();
  applyGlobals();
  drawScope();
}

function applyGlobals() {
  if (!audioCtx) return;
  const t = audioCtx.currentTime;
  master.gain.setTargetAtTime(synthParams.vol, t, 0.02);
  delay.delayTime.setTargetAtTime(synthParams.dTime, t, 0.08);
  delayFeedback.gain.setTargetAtTime(synthParams.dFb, t, 0.02);
  delayWet.gain.setTargetAtTime(0, t, 0.02); // old tape echo, deprecated (see the effects rack)
  lfo.frequency.setTargetAtTime(synthParams.lfoRate, t, 0.02);
  if (lfo.type !== synthParams.lfoWave) lfo.type = synthParams.lfoWave;
  lfoToPitch.gain.setTargetAtTime(synthParams.lfoPitch + synthModWheelAmount * 60, t, 0.02);
  lfoToFilter.gain.setTargetAtTime(synthParams.lfoFilt + synthModWheelAmount * 2400, t, 0.02);
  voices.forEach((v) => v.update());
  if (fxRack) fxRack.strip("synth").apply(synthParams);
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
    this.mix = audioCtx.createGain();
    this.shp = audioCtx.createWaveShaper();
    this.shp.curve = satCurve;
    this.shp.oversample = "2x";
    this.f1 = audioCtx.createBiquadFilter();
    this.f2 = audioCtx.createBiquadFilter();
    this.f1.type = this.f2.type = "lowpass";
    this.post = audioCtx.createGain();
    this.post.gain.value = 0.5;
    this.vca = audioCtx.createGain();
    this.vca.gain.value = 0;
    this.mix.connect(this.shp);
    this.shp.connect(this.f1);
    this.f1.connect(this.f2);
    this.f2.connect(this.post);
    this.post.connect(this.vca);
    this.vca.connect(bus);
    this.fs = [this.f1, this.f2];
    this.fs.forEach((f) => {
      lfoToFilter.connect(f.detune);
      filterWheelSource.connect(f.detune);
    });
    this.oscs = synthParams.osc.map(() => {
      const osc = audioCtx.createOscillator(),
        g = audioCtx.createGain();
      g.gain.value = 0;
      osc.connect(g);
      g.connect(this.mix);
      lfoToPitch.connect(osc.detune);
      pitchBendSource.connect(osc.detune);
      osc.start(t);
      return { osc, g };
    });
    this.nz = audioCtx.createBufferSource();
    this.nz.buffer = noiseBuf;
    this.nz.loop = true;
    this.ng = audioCtx.createGain();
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
    return clamp(synthParams.cutoff * Math.pow(midiNoteToHz(n) / 261.63, synthParams.kt), 20, 18000);
  }
  setNote(n, t, glide) {
    this.note = n;
    const f = midiNoteToHz(n);
    const go = (p, v) => {
      if (!glide) {
        p.cancelScheduledValues(t);
        p.setValueAtTime(v, t);
      } else {
        holdParamAt(p, t);
        p.setTargetAtTime(v, t, glide / 3);
      }
    };
    this.oscs.forEach(({ osc }, i) => go(osc.frequency, f * Math.pow(2, synthParams.osc[i].foot - 2)));
    const ff = this.fFreq(n);
    this.fs.forEach((fl) => go(fl.frequency, ff));
  }
  update() {
    const t = audioCtx.currentTime;
    this.oscs.forEach(({ osc, g }, i) => {
      const o = synthParams.osc[i];
      setWave(osc, o.wave);
      osc.detune.setTargetAtTime(o.tune * 100, t, 0.01);
      g.gain.setTargetAtTime(o.on ? o.lvl : 0, t, 0.01);
    });
    this.ng.gain.setTargetAtTime(synthParams.noise, t, 0.01);
    this.mix.gain.setTargetAtTime(0.12 * synthParams.drive, t, 0.01);
    const ff = this.fFreq(this.note);
    this.fs.forEach((f) => f.frequency.setTargetAtTime(ff, t, 0.01));
    this.f1.Q.setTargetAtTime(synthParams.res * 0.3, t, 0.01);
    this.f2.Q.setTargetAtTime(synthParams.res, t, 0.01);
  }
  trigger(t, acc) {
    clearTimeout(this.kill);
    this.releasing = false;
    const pk = acc ? 1.3 : 1,
      g = this.vca.gain;
    holdParamAt(g, t);
    g.linearRampToValueAtTime(pk, t + synthParams.aa);
    g.setTargetAtTime(synthParams.as * pk, t + synthParams.aa, synthParams.ad / 4 + 0.001);
    const fp = synthParams.famt * 1200 * (acc ? 1.4 : 1);
    this.fs.forEach((f) => {
      const d = f.detune;
      holdParamAt(d, t);
      d.linearRampToValueAtTime(fp, t + synthParams.fa);
      d.setTargetAtTime(fp * synthParams.fs, t + synthParams.fa, synthParams.fd / 4 + 0.001);
    });
  }
  release(t) {
    if (this.releasing) return;
    this.releasing = true;
    holdParamAt(this.vca.gain, t);
    this.vca.gain.setTargetAtTime(0, t, synthParams.ar / 4 + 0.001);
    this.fs.forEach((f) => {
      holdParamAt(f.detune, t);
      f.detune.setTargetAtTime(0, t, synthParams.fr / 4 + 0.001);
    });
    clearTimeout(this.kill);
    this.kill = setTimeout(
      () => this.stop(),
      (t - audioCtx.currentTime + synthParams.ar * 1.6 + 0.25) * 1000,
    );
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
        lfoToPitch.disconnect(osc.detune);
        pitchBendSource.disconnect(osc.detune);
      } catch (e) {}
    });
    this.fs.forEach((f) => {
      try {
        lfoToFilter.disconnect(f.detune);
        filterWheelSource.disconnect(f.detune);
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
function startVoice(n, t, o = {}) {
  if (synthParams.mono) {
    let v = voices[0];
    if (!v) {
      v = new Voice(n, t);
      voices.push(v);
      v.trigger(t, o.acc);
      return;
    }
    const leg = o.legato && !v.releasing;
    v.setNote(n, t, leg && o.glide != null ? o.glide : synthParams.glide);
    if (!leg) v.trigger(t, o.acc);
  } else {
    voices.filter((v) => v.note === n && !v.releasing).forEach((v) => v.release(t));
    if (voices.length >= 10) voices[0].stop();
    const v = new Voice(n, t);
    voices.push(v);
    v.trigger(t, o.acc);
  }
}
function releaseVoice(n, t) {
  if (synthParams.mono) {
    const v = voices[0];
    if (v && (n == null || v.note === n)) v.release(t);
  } else voices.filter((v) => (n == null || v.note === n) && !v.releasing).forEach((v) => v.release(t));
}
const now = () => audioCtx.currentTime;
