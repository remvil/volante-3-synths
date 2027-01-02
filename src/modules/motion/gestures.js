// ------------------------------------------------------------------------------------------------
// From hand points to gestures. Only calculations: no page, no audio, no camera.
// ------------------------------------------------------------------------------------------------

/** Gestures count only above this height of the picture (0 top, 1 bottom): below, the hands play. */
export const LINE = 0.78;

const TOUCH = 0.3, // fingertip-thumb distance over the palm size: closer, the pinch starts
  TOUCH_MIDDLE = 0.34, // the same for the middle finger, which the camera sees less well
  MUCH_CLOSER = 0.4, // the index wins over the middle finger only below this part of its distance
  SURE_MS = 70, // the fingers meet one after the other: wait before choosing which one it is
  RELEASE = 0.46, // ...and farther than this it ends
  KEEP_MS = 280, // a hand that disappears for less than this is still there
  NEAR = 3; // in palm sizes: a hand does not move more than this between two frames

const HOLD_MS = 500, // one or two fingers up, still for this long
  QUIET_MS = 1000, // after a pinch the opening fingers pass through other shapes: no commands
  POSE_LOST_MS = 130,
  STILL = 0.05, // distances in picture heights: a hand that moves less than this is still
  REST_MS = 200, // the open hand stops for this long before it slides
  SLIDE = 0.35, // how far it slides
  SLIDE_MS = 600; // and in how long at most

// MediaPipe points: fingertip and base knuckle
const FINGERS = { index: [8, 5], middle: [12, 9] };
const FOUR_FINGERS = [FINGERS.index, FINGERS.middle, [16, 13], [20, 17]];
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

/**
 * How far a fingertip is from the wrist compared with its knuckle. On a real hand: 0.5–0.9 closed,
 * 1–1.25 half closed or touching the thumb, 1.7–2.2 stretched.
 */
const reach = (hand, [tip, base]) => gap(hand[tip], hand[WRIST]) / gap(hand[base], hand[WRIST]);

/**
 * The shape of the hand: "one" (only the index up), "two" (index and middle finger up), "open" (all
 * four), or null.
 */
function readPose(hand) {
  const [index, middle, ring, little] = FOUR_FINGERS.map((finger) => reach(hand, finger));
  const up = (r) => r > 1.45,
    closed = (r) => r < 1;
  if (!up(index)) return null;
  if (up(middle) && up(ring) && up(little)) return "open";
  const pointsUp = hand[FINGERS.index[0]].y < hand[FINGERS.index[1]].y;
  if (!pointsUp || !closed(ring) || !closed(little)) return null;
  // the thumb on the index is a pinch, not a raised finger
  const palm = gap(hand[WRIST], hand[KNUCKLE]);
  if (gap(hand[FINGERS.index[0]], hand[THUMB]) / palm < RELEASE) return null;
  return up(middle) ? "two" : closed(middle) ? "one" : null;
}

/** True when no finger reaches farther than `limit`: in a fist the fingertips are near the thumb too. */
function isFist(hand, limit) {
  return FOUR_FINGERS.every((finger) => reach(hand, finger) < limit);
}

/**
 * Which finger touches the thumb now, or null. When the middle finger touches it the index is always
 * close too, often closer; when the index touches it the middle finger stays away. So the middle
 * finger wins, unless the index is much closer.
 */
function touchingFinger(hand, palm) {
  if (isFist(hand, 1.05)) return null;
  const distance = (finger) => gap(hand[FINGERS[finger][0]], hand[THUMB]) / palm;
  const index = distance("index"),
    middle = distance("middle");
  if (middle < TOUCH_MIDDLE && index > middle * MUCH_CLOSER) {
    return isFist(hand, 1.22) ? null : "middle"; // a loose fist has the thumb on the middle finger
  }
  return index < TOUCH ? "index" : null;
}

/** Updates track.pinch: "index", "middle" or null. A pinch counts once it has been the same for a moment. */
function readPinch(track, hand, palm, now) {
  if (track.pinch) {
    if (gap(hand[FINGERS[track.pinch][0]], hand[THUMB]) / palm > RELEASE) {
      track.pinch = track.maybe = null;
      track.quietUntil = now + QUIET_MS;
    }
    return;
  }
  // with one finger up the thumb often rests on the closed middle finger: that is not a pinch
  const finger = track.pose === "one" || track.pose === "two" ? null : touchingFinger(hand, palm);
  if (finger !== track.maybe) Object.assign(track, { maybe: finger, since: now });
  else if (finger && now - track.since >= SURE_MS) track.pinch = finger;
}

/** Updates track.pose; a shape lost for a few frames (a blurred picture) is still there. */
function followPose(track, hand, now) {
  const pose = readPose(hand);
  if (pose === track.pose) track.poseSeen = now;
  else if (pose || now - track.poseSeen > POSE_LOST_MS)
    Object.assign(track, { pose, poseSeen: now, poseSince: now, done: false, rest: null });
}

/**
 * The command a hand gives in this frame, or null: "one" or "two" for a shape held still, "right" or
 * "left" for an open hand that stops and then slides. Each is given once: then the shape must change
 * or the hand must stop again.
 */
function readCommand(track, now) {
  const { at, pose } = track;
  if (!pose || track.pinch || track.maybe || now < track.quietUntil) {
    track.rest = null;
    return null;
  }
  // rest: the last place where the hand was still, since when and until when
  if (!track.rest) track.rest = { at, from: now, to: now };
  if (gap(at, track.rest.at) < STILL) track.rest.to = now;
  const { rest } = track;
  if (pose !== "open") {
    if (rest.to !== now) track.rest = null;
    else if (!track.done && now - Math.max(rest.from, track.poseSince) >= HOLD_MS) {
      track.done = true;
      return pose;
    }
    return null;
  }
  const dx = at.x - rest.at.x,
    dy = at.y - rest.at.y;
  if (rest.to - rest.from >= REST_MS && Math.abs(dx) > SLIDE && Math.abs(dy) < Math.abs(dx) * 0.6) {
    track.rest = null;
    return dx > 0 ? "right" : "left";
  }
  // too slow, or it had not stopped first: start again from here
  if (now - rest.to > SLIDE_MS || (rest.to !== now && rest.to - rest.from < REST_MS)) track.rest = null;
  return null;
}

/**
 * Follows the hands from one frame to the next. next(hands, now, aspect) takes the hands of a frame
 * (21 points each, x and y from 0 to 1), the time in ms and width / height of the picture, and
 * returns the hands being followed: { id, points, pinch, command, y, active }. pinch is "index",
 * "middle" or null; command is "one", "two", "right", "left" or null, for one frame; y is the smoothed
 * height of the hand; active is true above the line.
 */
export function createHandFollower() {
  let followed = [],
    nextId = 1;

  function update(track, points, shape, palm, now) {
    const dt = Math.max(0.004, (now - track.seen) / 1000);
    Object.assign(track, { seen: now, points, at: shape[KNUCKLE] });
    track.y = track.smooth(points[KNUCKLE].y, dt);
    track.active = track.y < LINE;
    track.command = null;
    if (!track.active) {
      Object.assign(track, { pinch: null, maybe: null, pose: null, rest: null });
      return;
    }
    followPose(track, shape, now);
    readPinch(track, shape, palm, now);
    track.command = readCommand(track, now);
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
      const track = { id: nextId++, seen: now - 16, smooth: createSmoother() };
      Object.assign(track, {
        pinch: null,
        maybe: null,
        pose: null,
        poseSeen: now,
        rest: null,
        quietUntil: 0,
      });
      update(track, hand.points, hand.shape, hand.palm, now);
      followed.push(track);
    }
    // a hand that disappeared gives no command while it is waited for
    for (const track of followed) if (track.seen !== now) track.command = null;
    followed = followed.filter((track) => now - track.seen < KEEP_MS);
    return followed;
  }

  return { next };
}
