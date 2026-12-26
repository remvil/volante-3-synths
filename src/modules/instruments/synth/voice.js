// ------------------------------------------------------------------------------------------------
// One Synth note (Voice): oscillators, saturation, two low-pass filters in series and VCA with
// envelope. startVoice and releaseVoice start and release notes.
// ------------------------------------------------------------------------------------------------

import {
  audioCtx,
  bus,
  filterWheelSource,
  holdParamAt,
  lfoToFilter,
  lfoToPitch,
  noiseBuf,
  pitchBendSource,
  pulseWave,
  satCurve,
  sharkWave,
  voices,
} from "../../audio/engine.js";
import { createEnvelope } from "../../audio/envelope.js";
import { clamp, midiNoteToHz } from "../../core/util.js";
import { synthOverlay, synthParams } from "./state.js";

/** Sets waveform w on oscillator osc (pulse and shark are custom waves). */
export function setWave(osc, w) {
  if (osc._w === w) return;
  osc._w = w;
  if (w === "pulse") osc.setPeriodicWave(pulseWave);
  else if (w === "shark") osc.setPeriodicWave(sharkWave);
  else osc.type = w;
}

/**
 * One Synth note: oscillators, noise, saturation, two low-pass filters in series and VCA with
 * envelopes.
 */
export class Voice {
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
    this.amp = createEnvelope(this.vca.gain, 0);
    this.fEnv = this.fs.map((f) => createEnvelope(f.detune, 0));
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
    const pk = acc ? 1.3 : 1;
    this.amp.hold(t);
    this.amp.ramp(t, pk, synthParams.aa);
    this.amp.approach(t + synthParams.aa, synthParams.as * pk, synthParams.ad / 4 + 0.001);
    const fp = synthParams.famt * 1200 * (acc ? 1.4 : 1);
    this.fEnv.forEach((env) => {
      env.hold(t);
      env.ramp(t, fp, synthParams.fa);
      env.approach(t + synthParams.fa, fp * synthParams.fs, synthParams.fd / 4 + 0.001);
    });
  }
  release(t) {
    if (this.releasing) return;
    this.releasing = true;
    this.amp.hold(t);
    this.amp.approach(t, 0, synthParams.ar / 4 + 0.001);
    this.fEnv.forEach((env) => {
      env.hold(t);
      env.approach(t, 0, synthParams.fr / 4 + 0.001);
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

/** Starts Synth note n at time t (o: acc, legato, glide). */
export function startVoice(n, t, o = {}) {
  synthOverlay.run(() => playVoice(n, t, o));
}

function playVoice(n, t, o) {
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

/** Releases Synth note n at time t (n null: every note). */
export function releaseVoice(n, t) {
  if (synthParams.mono) {
    const v = voices[0];
    if (v && (n == null || v.note === n)) v.release(t);
  } else voices.filter((v) => (n == null || v.note === n) && !v.releasing).forEach((v) => v.release(t));
}

/** Current time of the audio clock. */
export const now = () => audioCtx.currentTime;
