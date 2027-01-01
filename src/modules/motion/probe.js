// ------------------------------------------------------------------------------------------------
// Technical trial of the hand tracking, from the console: await volante.motionProbe(20).
// Measures how much the tracking weighs on the page. To be removed when the feature is done.
// ------------------------------------------------------------------------------------------------

import { createHandTracker } from "./hand-tracker.js";

const at = (list, q) => +(list[Math.min(list.length - 1, Math.floor(list.length * q))] ?? 0).toFixed(1);

/** Delays (ms) of a 10 ms timer: how late the sequencer and the MIDI handling can be. */
function watchTimer() {
  const late = [];
  let last = performance.now();
  const id = setInterval(() => {
    const now = performance.now();
    late.push(Math.max(0, now - last - 10));
    last = now;
  }, 10);
  return () => {
    clearInterval(id);
    late.sort((a, b) => a - b);
    return { median: at(late, 0.5), p99: at(late, 0.99), max: at(late, 1) };
  };
}

const wait = (s) => new Promise((resolve) => setTimeout(resolve, s * 1000));

/** Measures the page without tracking, then with it, for `seconds` each. */
export async function motionProbe(seconds = 10) {
  let endTimer = watchTimer();
  await wait(seconds);
  const timerWithout = endTimer();
  const busy = [];
  let withHands = 0,
    most = 0;
  const tracker = createHandTracker({
    onHands: (hands, ms) => {
      busy.push(ms);
      if (hands.length) withHands++;
      most = Math.max(most, hands.length);
    },
    onError: (e) => console.error(e),
  });
  const from = performance.now();
  await tracker.start();
  const startMs = Math.round(performance.now() - from);
  await wait(3); // the first frames are slow
  busy.length = withHands = 0;
  endTimer = watchTimer();
  await wait(seconds);
  const timerWith = endTimer();
  tracker.stop();
  const frames = busy.length;
  busy.sort((a, b) => a - b);
  return {
    startMs,
    framesPerSecond: +(frames / seconds).toFixed(1),
    framesWithHands: withHands,
    frames,
    mostHands: most,
    frameMs: { median: at(busy, 0.5), p99: at(busy, 0.99), max: at(busy, 1) },
    timerWithout,
    timerWith,
  };
}
