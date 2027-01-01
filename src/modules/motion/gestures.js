// ------------------------------------------------------------------------------------------------
// From hand points to gestures. Only calculations: no page, no audio, no camera.
// ------------------------------------------------------------------------------------------------

/** Gestures count only above this height of the picture (0 top, 1 bottom): below, the hands play. */
export const LINE = 0.78;

const TOUCH = 0.3, // fingertip-thumb distance over the palm size: closer, the pinch starts
  RELEASE = 0.46, // ...and farther than this it ends
  KEEP_MS = 280, // a hand that disappears for less than this is still there
  NEAR = 3; // in palm sizes: a hand does not move more than this between two frames

// MediaPipe points: fingertip and base knuckle
const FINGERS = { index: [8, 5], middle: [12, 9] };
const WRIST = 0,
  THUMB = 4,
  KNUCKLE = 9; // base of the middle finger: it stays still when the fingers open

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** One Euro filter: steady when the hand is still, quick when it moves. */
function createSmoother() {
  let value = null,
    speed = 0;
  const weight = (cutoff, dt) => 1 / (1 + 1 / (2 * Math.PI * cutoff * dt));
  return (x, dt) => {
    if (value === null) return (value = x);
    speed += weight(1, dt) * ((x - value) / dt - speed);
    value += weight(1.2 + 6 * Math.abs(speed), dt) * (x - value);
    return value;
  };
}

/** How far each finger is from the thumb, in palm sizes; Infinity when the finger is closed (a fist). */
function pinchDistances(hand, palm) {
  const out = {};
  for (const name in FINGERS) {
    const [tip, base] = FINGERS[name].map((i) => hand[i]);
    const open = gap(tip, hand[WRIST]) > gap(base, hand[WRIST]) * 1.05;
    out[name] = open ? gap(tip, hand[THUMB]) / palm : Infinity;
  }
  return out;
}

/** The pinch of a hand, given the one it had before: "index", "middle" or null. */
function readPinch(hand, palm, before) {
  if (before) return gap(hand[FINGERS[before][0]], hand[THUMB]) / palm < RELEASE ? before : null;
  const d = pinchDistances(hand, palm);
  const nearest = d.index <= d.middle ? "index" : "middle";
  return d[nearest] < TOUCH ? nearest : null;
}

/**
 * Follows the hands from one frame to the next. next(hands, now, aspect) takes the hands of a frame
 * (21 points each, x and y from 0 to 1), the time in ms and width / height of the picture, and
 * returns the hands being followed: { id, points, pinch, y, active }. pinch is "index", "middle" or
 * null; y is the smoothed height of the hand; active is true above the line.
 */
export function createHandFollower() {
  let followed = [],
    nextId = 1;

  function update(track, points, shape, palm, now) {
    const dt = Math.max(0.004, (now - track.seen) / 1000);
    Object.assign(track, { seen: now, points, at: shape[KNUCKLE] });
    track.y = track.smooth(points[KNUCKLE].y, dt);
    track.active = track.y < LINE;
    track.pinch = track.active ? readPinch(shape, palm, track.pinch) : null;
  }

  function next(hands, now, aspect) {
    const found = hands.map((points) => {
      const shape = points.map((p) => ({ x: p.x * aspect, y: p.y })); // same unit in both directions
      const palm = Math.max(gap(shape[0], shape[9]), gap(shape[5], shape[17]) * 1.4) || 1;
      return { points, shape, palm };
    });
    // matched by position, not by MediaPipe's left/right label, which can flip when hands meet
    const pairs = followed.flatMap((track) =>
      found.map((hand) => ({ track, hand, d: gap(track.at, hand.shape[KNUCKLE]) })),
    );
    pairs.sort((a, b) => a.d - b.d);
    const taken = new Set();
    for (const { track, hand, d } of pairs) {
      if (taken.has(track) || taken.has(hand) || d > hand.palm * NEAR) continue;
      taken.add(track).add(hand);
      update(track, hand.points, hand.shape, hand.palm, now);
    }
    for (const hand of found) {
      if (taken.has(hand)) continue;
      const track = { id: nextId++, seen: now - 16, pinch: null, smooth: createSmoother() };
      update(track, hand.points, hand.shape, hand.palm, now);
      followed.push(track);
    }
    followed = followed.filter((track) => now - track.seen < KEEP_MS);
    return followed;
  }

  return { next };
}
