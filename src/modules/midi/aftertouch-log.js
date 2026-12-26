// ------------------------------------------------------------------------------------------------
// Groups channel aftertouch messages into presses, so that the MIDI log shows one row per press.
// ------------------------------------------------------------------------------------------------

/**
 * Adds one aftertouch message to the press in progress. Returns { press, isNew, changed }.
 * A keyboard with several zones sends each value once per zone, on different channels: the copies
 * only add their channel to the press. A press ends at 0, and the next value above 0 starts
 * another one.
 */
export function addToPress(press, channel, value) {
  if (!press || (press.value === 0 && value > 0))
    return { press: { value, max: value, channels: [channel] }, isNew: true, changed: true };
  const newChannel = !press.channels.includes(channel);
  const changed = newChannel || press.value !== value;
  if (newChannel) press.channels = [...press.channels, channel].sort((a, b) => a - b);
  press.value = value;
  press.max = Math.max(press.max, value);
  return { press, isNew: false, changed };
}

/** Sorted channels as short text: [1, 2, 3, 4] is "1–4", [1, 3] is "1, 3". */
export function channelsText(channels) {
  const runs = [];
  channels.forEach((c) => {
    const last = runs[runs.length - 1];
    if (last && c === last[1] + 1) last[1] = c;
    else runs.push([c, c]);
  });
  return runs.map(([from, to]) => (from === to ? String(from) : from + "–" + to)).join(", ");
}
