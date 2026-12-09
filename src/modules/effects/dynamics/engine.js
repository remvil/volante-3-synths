// ------------------------------------------------------------------------------------------------
// End of the master chain: compressor → make-up gain (+4 dB) → master volume → limiter at -1.5 dB.
// The limiter stops Volante from clipping the speakers. Web Audio only, no graphics.
// ------------------------------------------------------------------------------------------------

/**
 * Builds the dynamics of the master. Everything that sounds enters `input` (the compressor);
 * `output` is the limiter. `volume` is the master volume gain, set to the given value.
 */
export function createMasterDynamics(ac, volume = 1) {
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -10;
  comp.ratio.value = 12;
  comp.attack.value = 0.002;
  comp.release.value = 0.2;
  const makeup = ac.createGain();
  makeup.gain.value = 1.6;
  const vol = ac.createGain();
  vol.gain.value = volume;
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -1.5;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.12;
  comp.connect(makeup);
  makeup.connect(vol);
  vol.connect(limiter);
  return { input: comp, output: limiter, comp, makeup, volume: vol, limiter };
}
