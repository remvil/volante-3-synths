// ------------------------------------------------------------------------------------------------
// Drumpad effects: filter, drive, echo and reverb in one chain, with a bypass when they are off.
// Web Audio only, no graphics: the settings come from the drumpad program (drumPrograms.fx).
//
//   input ─┬─ bypass ─────────────────────────────────────────────┬─ output
//          └─ in → drive → filter ─┬───────────────────────────────┤
//                                  ├─ echo (delay, lowpass, fb) ───┤
//                                  └─ pre-delay → reverb ──────────┘   (the echo also feeds the reverb)
// ------------------------------------------------------------------------------------------------

/** Builds the chain. Returns its nodes; `input` and `output` are the ends. */
export function createPadFx(ac) {
  const n = {};
  n.input = ac.createGain();
  n.out = ac.createGain();
  n.output = n.out;
  n.byp = ac.createGain();
  n.inG = ac.createGain();
  n.input.connect(n.byp);
  n.byp.connect(n.out);
  n.input.connect(n.inG);
  n.pre = ac.createGain();
  n.shp = ac.createWaveShaper();
  n.post = ac.createGain();
  n.f = ac.createBiquadFilter();
  n.inG.connect(n.pre);
  n.pre.connect(n.shp);
  n.shp.connect(n.post);
  n.post.connect(n.f);
  n.f.connect(n.out);
  n.pd = ac.createDelay(1);
  n.conv = ac.createConvolver();
  n.rw = ac.createGain();
  n.f.connect(n.pd);
  n.pd.connect(n.conv);
  n.conv.connect(n.rw);
  n.rw.connect(n.out);
  n.d = ac.createDelay(2);
  n.dl = ac.createBiquadFilter();
  n.dl.type = "lowpass";
  n.dl.frequency.value = 3200;
  n.fb = ac.createGain();
  n.ew = ac.createGain();
  n.f.connect(n.d);
  n.d.connect(n.dl);
  n.dl.connect(n.fb);
  n.fb.connect(n.d);
  n.dl.connect(n.ew);
  n.ew.connect(n.out);
  n.ew.connect(n.pd);
  n.lastDrive = -1;
  return n;
}

/** Sends the settings F to the chain; tc is the glide time in seconds. */
export function applyPadFxSettings(n, F, tc) {
  const t = n.f.context.currentTime,
    s = (p, v) => p.setTargetAtTime(v, t, tc);
  s(n.inG.gain, F.on ? 1 : 0);
  s(n.byp.gain, F.on ? 0 : 1);
  if (n.f.type !== F.ftype) n.f.type = F.ftype;
  s(n.f.frequency, F.fcut);
  s(n.f.Q, F.fres);
  const k = F.drive * 60;
  if (F.drive !== n.lastDrive) {
    n.lastDrive = F.drive;
    const c = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 511.5 - 1;
      c[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
    }
    n.shp.curve = c;
  }
  s(n.post.gain, 1 / Math.sqrt(1 + k));
  s(n.rw.gain, F.rmix * 1.4);
  s(n.pd.delayTime, F.rpre);
  s(n.ew.gain, F.emix);
  s(n.d.delayTime, F.etime);
  s(n.fb.gain, F.efb);
}

/** Renders the reverb impulse response from the length (rdec) and tone (rtone) of F. */
export async function renderPadReverb(n, F) {
  const sr = n.conv.context.sampleRate,
    len = Math.ceil(sr * F.rdec),
    C = window.OfflineAudioContext || window.webkitOfflineAudioContext,
    c = new C(2, len, sr),
    m = c.createChannelMerger(2);
  [0, 1].forEach((ch) => {
    const b = c.createBuffer(1, len, sr),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const sc = c.createBufferSource();
    sc.buffer = b;
    sc.connect(m, 0, ch);
    sc.start(0);
  });
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(F.rtone, 0);
  lp.frequency.exponentialRampToValueAtTime(Math.min(F.rtone, 450), F.rdec);
  const g = c.createGain();
  g.gain.setValueAtTime(1, 0);
  g.gain.setTargetAtTime(0, 0, F.rdec / 5);
  m.connect(lp);
  lp.connect(g);
  g.connect(c.destination);
  try {
    n.conv.buffer = await c.startRendering();
  } catch (e) {
    console.warn(e);
  }
}
