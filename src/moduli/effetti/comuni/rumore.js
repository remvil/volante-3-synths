// ------------------------------------------------------------------------------------------------
// Rumore bianco: fruscio del nastro, deriva casuale della velocità, fruscio dei circuiti.
// ------------------------------------------------------------------------------------------------

/** Buffer mono di `sec` secondi di rumore bianco (da riprodurre in loop). */
export function noiseBuf(ac, sec) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
