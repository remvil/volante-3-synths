// ------------------------------------------------------------------------------------------------
// Soft saturation (tanh), used by the drive and by the repeat loops of the effects.
// ------------------------------------------------------------------------------------------------

/** Curve for a WaveShaperNode: tanh(k·x), normalised so that full scale always gives 1. */
export function curve(k) {
  const c = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) {
    const x = i / 1023.5 - 1;
    c[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return c;
}

/** Gain of the curve at low level: used to compensate it inside the repeat loops. */
export const slope = (k) => k / Math.tanh(k);
