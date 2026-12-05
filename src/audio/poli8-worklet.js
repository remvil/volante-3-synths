
// Poli 8: motore polifonico a 8 voci (stile anni '70), AudioWorklet
// ------------------------------------------------------------------------------------------------
// Questo codice non gira nella pagina ma nel thread audio del browser (AudioWorklet). La pagina lo
// legge dal blocco <script id="polyWorkletSrc"> e lo carica in core/09-poli8.js (polyInit).
// Ha un ambito tutto suo: le variabili qui (per esempio P, i parametri) non sono quelle della
// pagina, e la rinomina di scripts/rinomina.mjs non lo tocca.
// La pagina manda i parametri con polyNode.port.postMessage; le note arrivano allo stesso modo.
// ------------------------------------------------------------------------------------------------
function blep(t, dt) {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}
function pulse(ph, dt, pw) {
  let p2 = ph + (1 - pw);
  if (p2 >= 1) p2 -= 1;
  return 2 * ph - 1 - blep(ph, dt) - (2 * p2 - 1 - blep(p2, dt));
}
const LN2 = Math.LN2,
  ex2 = (x) => Math.exp(x * LN2);
function ftanh(x) {
  if (x < -3) return -1;
  if (x > 3) return 1;
  const x2 = x * x;
  return (x * (27 + x2)) / (27 + 9 * x2);
}
let rs = 22222;
function rnd() {
  rs ^= rs << 13;
  rs ^= rs >>> 17;
  rs ^= rs << 5;
  return (rs >>> 0) / 2147483648 - 1;
}
class VolantePoly extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sr = sampleRate;
    this.P = null;
    this.vs = [];
    const NV = 8;
    for (let i = 0; i < NV; i++)
      this.vs.push({
        note: 60,
        pitch: 60,
        target: 60,
        vel: 1,
        gate: false,
        on: false,
        age: 0,
        pa: 0,
        pb: Math.random(),
        fe: 0,
        fs: 0,
        ae: 0,
        as: 0,
        f1: 0,
        f2: 0,
        f3: 0,
        f4: 0,
        i1: 0,
        i2: 0,
        i3: 0,
        i4: 0,
        det: 0,
      });
    this.lfoPh = 0;
    this.bend = 0;
    this.wheel = 0;
    this.pmw = 0;
    this.hold = false;
    this.held = [];
    this.age = 0;
    this.lfo = new Float32Array(128);
    this.port.onmessage = (e) => this.msg(e.data);
  }
  msg(m) {
    if (m.t === "p") {
      this.P = m.p;
      return;
    }
    if (m.t === "bend") {
      this.bend = m.v;
      return;
    }
    if (m.t === "wheel") {
      this.wheel = m.v;
      return;
    }
    if (m.t === "pmw") {
      this.pmw = m.v;
      return;
    }
    if (m.t === "panic") {
      this.vs.forEach((v) => {
        v.on = false;
        v.gate = false;
        v.as = 0;
        v.fs = 0;
        v.ae = 0;
        v.fe = 0;
      });
      this.held = [];
      return;
    }
    if (m.t === "hold") {
      this.hold = !!m.v;
      if (!this.hold) this.releaseUnheld();
      return;
    }
    if (!this.P) return;
    if (m.t === "on") this.noteOn(m.n, m.v);
    else if (m.t === "off") this.noteOff(m.n);
  }
  trig(v, n, vel) {
    v.note = n;
    v.target = n;
    if (this.P.glide < 0.001 || !v.age) v.pitch = n;
    v.vel = vel;
    v.gate = true;
    v.on = true;
    v.age = ++this.age;
    v.as = 1;
    v.fs = 1;
  }
  rel(v) {
    v.gate = false;
    if (v.on) {
      v.as = 3;
      v.fs = 3;
    }
  }
  noteOn(n, vel) {
    this.held = this.held.filter((x) => x !== n);
    this.held.push(n);
    const P = this.P;
    if (P.uni) {
      const nv = this.vs.length;
      this.vs.forEach((v, i) => {
        v.det = ((i - (nv - 1) / 2) / ((nv - 1) / 2)) * 2 * P.uDet * 0.12;
        this.trig(v, n, vel);
      });
      return;
    }
    let v = this.vs.find((x) => x.on && x.note === n);
    if (!v) v = this.vs.find((x) => !x.on);
    if (!v) {
      const r = this.vs.filter((x) => !x.gate);
      v = (r.length ? r : this.vs).reduce((a, b) => (a.age < b.age ? a : b));
    }
    v.det = 0;
    this.trig(v, n, vel);
  }
  noteOff(n) {
    this.held = this.held.filter((x) => x !== n);
    if (this.P.uni) {
      if (this.held.length) {
        const last = this.held[this.held.length - 1];
        this.vs.forEach((v) => {
          v.note = last;
          v.target = last;
        });
      } else if (!this.hold) this.vs.forEach((v) => this.rel(v));
      return;
    }
    if (this.hold) return;
    this.vs.forEach((v) => {
      if (v.gate && v.note === n) this.rel(v);
    });
  }
  releaseUnheld() {
    if (this.P && this.P.uni) {
      if (!this.held.length) this.vs.forEach((v) => this.rel(v));
      return;
    }
    this.vs.forEach((v) => {
      if (v.gate && !this.held.includes(v.note)) this.rel(v);
    });
  }
  process(inputs, outputs) {
    const out = outputs[0],
      L = out[0],
      R = out[1],
      N = L.length;
    let P = this.P;
    L.fill(0);
    if (!P) {
      if (R) R.fill(0);
      return true;
    }
    if (this.pmw > 0.001) {
      P = Object.assign({}, P);
      P.pmEnv = Math.min(1, P.pmEnv + this.pmw * 0.6);
      P.pmB = Math.min(1, P.pmB + this.pmw * 0.6);
      if (!P.pmFA && !P.pmPW && !P.pmFl) P.pmFl = 1;
    }
    const sr = this.sr,
      tc = (t) => 1 - Math.exp(-1 / (Math.max(t, 0.0004) * sr));
    const kAa = tc(P.aa / 1.47),
      kAd = tc(P.ad / 3),
      kAr = tc(P.ar / 3),
      kFa = tc(P.fa / 1.47),
      kFd = tc(P.fd / 3),
      kFr = tc(P.fr / 3);
    const gl = P.glide > 0.001 ? tc(P.glide / 3) : 1;
    const nW = (P.lSaw ? 1 : 0) + (P.lTri ? 1 : 0) + (P.lSq ? 1 : 0) || 1,
      wAmt = Math.min(1, P.lAmt + this.wheel),
      lInc = P.lRate / sr;
    const lfo = this.lfo.length >= N ? this.lfo : (this.lfo = new Float32Array(N));
    for (let i = 0; i < N; i++) {
      let ph = this.lfoPh + lInc;
      if (ph >= 1) ph -= 1;
      this.lfoPh = ph;
      let s = 0;
      if (P.lSaw) s += 2 * ph - 1;
      if (P.lTri) s += 1 - 4 * Math.abs(ph - 0.5);
      if (P.lSq) s += ph < 0.5 ? 1 : -1;
      s /= nW;
      lfo[i] = (s * (1 - P.lNoise) + rnd() * P.lNoise) * wAmt;
    }
    const bendS = this.bend * P.bendR,
      cutL = Math.log2(P.cut),
      nyq = sr * 0.5;
    const gl16 = 1 - Math.pow(1 - gl, 16),
      TWO_PI_SR = 6.2831853 / sr,
      cap = nyq * 0.9;
    const audPA = P.pmFA && P.pmB > 0,
      audPW = P.pmPW && P.pmB > 0,
      audPF = P.pmFl && P.pmB > 0,
      k = P.res * 4.2,
      outG = 1 + P.res * 0.8;
    const P_fs = P.fs,
      P_as = P.as,
      P_bSaw = P.bSaw,
      P_bTri = P.bTri,
      P_bPulse = P.bPulse,
      P_pmB = P.pmB,
      P_aSync = P.aSync,
      P_aSaw = P.aSaw,
      P_aPulse = P.aPulse,
      P_aTri = P.aTri,
      P_mA = P.mA,
      P_mB = P.mB,
      P_mN = P.mN;
    for (const v of this.vs) {
      if (!v.on) continue;
      const velA = 1 - P.vel + P.vel * v.vel;
      let dead = false;
      for (let i0 = 0; i0 < N && !dead; i0 += 16) {
        const i1 = Math.min(N, i0 + 16);
        v.pitch += (v.target - v.pitch) * gl16;
        const wm = lfo[i0],
          p = v.pitch + bendS + v.det,
          nHz = 440 * ex2((p - 69) / 12),
          fe0 = v.fe;
        let fB = P.bLo
          ? 2 * ex2(P.bFreq / 12) * (P.bKbd ? nHz / 261.63 : 1)
          : (P.bKbd ? nHz : 261.63) * ex2((P.bFreq + P.bFine / 100) / 12);
        if (P.lFB) fB *= ex2(wm);
        const dB = Math.min(fB / sr, 0.45);
        const pmE = P.pmEnv * fe0;
        const fA0 =
            nHz * ex2((P.aFreq + (P.aFine || 0) / 100) / 12 + (P.lFA ? wm : 0) + (P.pmFA ? pmE * 2.5 : 0)),
          dA0 = Math.min(fA0 / sr, 0.45);
        const pwB = Math.min(0.97, Math.max(0.03, P.bPw + (P.lPWB ? wm * 0.45 : 0)));
        const pwA0 = P.aPw + (P.lPWA ? wm * 0.45 : 0) + (P.pmPW ? pmE * 0.45 : 0);
        const co0 =
          cutL +
          P.fEnv * 7 * fe0 * velA +
          (P.kbd * (p - 60)) / 12 +
          (P.lFl ? wm * 4 : 0) +
          (P.pmFl ? pmE * 4 : 0);
        let fh0 = ex2(co0);
        if (fh0 > cap) fh0 = cap;
        else if (fh0 < 15) fh0 = 15;
        const g0 = 1 - Math.exp(-TWO_PI_SR * fh0);
        for (let i = i0; i < i1; i++) {
          if (v.fs === 1) {
            v.fe += (1.3 - v.fe) * kFa;
            if (v.fe >= 1) {
              v.fe = 1;
              v.fs = 2;
            }
          } else if (v.fs === 2) v.fe += (P_fs - v.fe) * kFd;
          else if (v.fs === 3) v.fe -= v.fe * kFr;
          if (v.as === 1) {
            v.ae += (1.3 - v.ae) * kAa;
            if (v.ae >= 1) {
              v.ae = 1;
              v.as = 2;
            }
          } else if (v.as === 2) v.ae += (P_as - v.ae) * kAd;
          else if (v.as === 3) {
            v.ae -= v.ae * kAr;
            if (v.ae < 1e-4) {
              v.ae = 0;
              v.as = 0;
              v.on = false;
              v.f1 = v.f2 = v.f3 = v.f4 = 0;
              dead = true;
              break;
            }
          }
          v.pb += dB;
          let wrapB = false;
          if (v.pb >= 1) {
            v.pb -= 1;
            wrapB = true;
          }
          let ob = 0,
            nb = 0;
          if (P_bSaw) {
            ob += 2 * v.pb - 1 - blep(v.pb, dB);
            nb++;
          }
          if (P_bTri) {
            ob += 1 - 4 * Math.abs(v.pb - 0.5);
            nb++;
          }
          if (P_bPulse) {
            ob += pulse(v.pb, dB, pwB);
            nb++;
          }
          if (nb > 1) ob *= 0.7;
          const pmO = P_pmB * ob;
          let dA = dA0;
          if (audPA) {
            dA = dA0 * ex2(pmO * 2.5);
            if (dA > 0.45) dA = 0.45;
          }
          if (P_aSync && wrapB) v.pa = (v.pb / dB) * dA;
          else v.pa += dA;
          if (v.pa >= 1) v.pa -= Math.floor(v.pa);
          let oa = 0,
            na = 0;
          if (P_aSaw) {
            oa += 2 * v.pa - 1 - blep(v.pa, dA);
            na++;
          }
          if (P_aTri) {
            oa += 1 - 4 * Math.abs(v.pa - 0.5);
            na++;
          }
          if (P_aPulse) {
            let pw = pwA0 + (audPW ? pmO * 0.45 : 0);
            pw = pw < 0.03 ? 0.03 : pw > 0.97 ? 0.97 : pw;
            oa += pulse(v.pa, dA, pw);
            na++;
          }
          if (na > 1) oa *= 0.7;
          let x = P_mA * oa + P_mB * ob + (P_mN ? P_mN * rnd() : 0);
          let g = g0;
          if (audPF) {
            let fh = fh0 * ex2(pmO * 4);
            if (fh > cap) fh = cap;
            g = 1 - Math.exp(-TWO_PI_SR * fh);
          }
          x = ftanh(x - k * v.f4);
          v.f1 += g * (x - v.f1);
          v.f2 += g * (v.f1 - v.f2);
          v.f3 += g * (v.f2 - v.f3);
          v.f4 += g * (v.f3 - v.f4);
          L[i] += v.f4 * v.ae * velA * outG;
        }
      }
    }
    for (let i = 0; i < N; i++) L[i] *= 0.2;
    if (R) R.set(L);
    return true;
  }
}
registerProcessor("volante-poly", VolantePoly);
// Registratore: raccoglie l'uscita finale e la passa alla pagina a blocchi
class VolanteRec extends AudioWorkletProcessor {
  constructor() {
    super();
    this.on = false;
    this.n = 0;
    this.L = new Float32Array(8192);
    this.R = new Float32Array(8192);
    this.port.onmessage = (e) => {
      const m = e.data;
      if (m.on) {
        this.on = true;
        this.n = 0;
      } else {
        this.on = false;
        this.flush();
        this.port.postMessage({ done: true });
      }
    };
  }
  flush() {
    if (this.n) {
      this.port.postMessage({ L: this.L.slice(0, this.n), R: this.R.slice(0, this.n) });
      this.n = 0;
    }
  }
  process(inputs) {
    const i = inputs[0];
    if (this.on && i && i.length) {
      const a = i[0],
        b = i[1] || i[0];
      for (let k = 0; k < a.length; k++) {
        this.L[this.n] = a[k];
        this.R[this.n] = b[k];
        this.n++;
        if (this.n === this.L.length) this.flush();
      }
    }
    return true;
  }
}
registerProcessor("volante-rec", VolanteRec);
