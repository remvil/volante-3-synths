// ------------------------------------------------------------------------------------------------
// Saturazione morbida (tanh), usata da drive e giri di ripetizione degli effetti.
// ------------------------------------------------------------------------------------------------

/** Curva per un WaveShaperNode: tanh(k·x) normalizzata, così a piena scala esce sempre 1. */
export function curve(k) {
  const c = new Float32Array(2048);
  for (let i = 0; i < 2048; i++) { const x = i / 1023.5 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  return c;
}

/** Guadagno della curva a basso livello: serve a compensarla nei giri di ripetizione. */
export const slope = (k) => k / Math.tanh(k);
