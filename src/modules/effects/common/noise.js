// ------------------------------------------------------------------------------------------------
// White noise: tape hiss, random speed drift, circuit hiss.
// ------------------------------------------------------------------------------------------------

/** Mono buffer of `sec` seconds of white noise (to be played in a loop). */
export function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
