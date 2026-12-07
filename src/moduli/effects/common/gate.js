// ------------------------------------------------------------------------------------------------
// Activity gate: lets the hiss of an effect through only while there is sound in it (the input or
// the echo tail). With nothing playing, the hiss fades to silence within a second, so an
// effect that is on but receives nothing is really silent.
//
//   const gate = activityGate(ac, [signalA, signalB]);   signals to listen to
//   hissSource.connect(gate); gate.connect(destination);
// ------------------------------------------------------------------------------------------------

let ABS = null,
  CLIP = null;

/**
 * Returns a GainNode whose gain follows the level of `sources`: 0 in silence, 1 with sound.
 * The level is the signal made positive and smoothed by a slow low-pass: the gate opens in a few
 * tenths of a second and closes as soon as the sound (or the echo tail) has died out.
 */
export function activityGate(ac, sources) {
  if (!ABS) {
    ABS = new Float32Array(1025);
    CLIP = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) {
      const x = i / 512 - 1;
      ABS[i] = Math.abs(x);
      CLIP[i] = Math.max(0, x);
    }
  }
  const sum = ac.createGain(),
    rect = ac.createWaveShaper(),
    smooth = ac.createBiquadFilter(),
    sens = ac.createGain(),
    clip = ac.createWaveShaper(),
    gate = ac.createGain();
  sources.forEach((s) => s.connect(sum));
  rect.curve = ABS;
  smooth.type = "lowpass";
  smooth.frequency.value = 2; // follows the sound within a few tenths of a second
  smooth.Q.value = -3; // dB: no resonance
  sens.gain.value = 60; // a quiet signal already opens the gate fully
  clip.curve = CLIP; // 0 … 1
  gate.gain.value = 0;
  sum.connect(rect);
  rect.connect(smooth);
  smooth.connect(sens);
  sens.connect(clip);
  clip.connect(gate.gain);
  return gate;
}
