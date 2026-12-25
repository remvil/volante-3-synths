// ------------------------------------------------------------------------------------------------
// Aftertouch (TOUCH): the pressure on the keys moves one control of the MINI or of the Poli 8, by
// an amount added to the knob; the knob goes back when the key is released. The link is part of the
// program: params.touch = { id, amount }.
// ------------------------------------------------------------------------------------------------

import { applyGlobals } from "../audio/engine.js";
import { createHook } from "../core/hooks.js";
import { clamp } from "../core/util.js";
import {
  onPolyParamsChanged,
  polyOverlay,
  polyParams,
  sendPolyParams,
  setPolyParams,
} from "../instruments/poly8/engine.js";
import { setSynthParams, synthOverlay, synthParams } from "../instruments/synth/state.js";
import { knobRegistry } from "../ui/dom.js";
import { afterScreenChange, currentScreen } from "../ui/screens.js";

/** Below this pressure nothing moves: a hard short note gives some aftertouch without wanting it. */
export const TOUCH_THRESHOLD = 30;

/** Amount of a new link: a quarter of the knob's travel. */
export const TOUCH_DEFAULT_AMOUNT = 0.25;

/** Time constants of the smoothing, in ms: the keys go from 0 to 127 in about 40 ms. */
const RISE_MS = 60,
  FALL_MS = 90,
  TICK_MS = 15;

// Which controls make sense: the ones heard on a note already held, saved in the program.
const INSTRUMENTS = {
  0: {
    params: () => synthParams,
    put: setSynthParams,
    overlay: () => synthOverlay,
    send: applyGlobals,
    changed: applyGlobals,
    controls:
      /^(oscs:(Intonaz\.|Livello)|mix:(Rumore|Volume)|filt:(Taglio|Enfasi|Drive|Tastiera)|lfo:.*|echo:.*):\d+$/,
  },
  2: {
    params: () => polyParams,
    put: setPolyParams,
    overlay: () => polyOverlay,
    send: sendPolyParams,
    changed: onPolyParamsChanged,
    controls: /^((poA|poB|pmix|pvcf|pfe|pae|ppm|plfo):.*|pvoice:(Detune|Volume|Eco .*)):\d+$/,
  },
};

const state = { 0: { target: 0, level: 0 }, 2: { target: 0, level: 0 } };

const levelHook = createHook();

/** Pure: MIDI pressure (0–127) as 0–1; it starts from 0 just above the threshold. */
export const pressureLevel = (value) => clamp((value - TOUCH_THRESHOLD) / (127 - TOUCH_THRESHOLD), 0, 1);

/** Pure: knob position (0–1) with the pressure level added; amount is -1 to 1. */
export const touchedPosition = (position, amount, level) => clamp(position + amount * level, 0, 1);

/** True when the aftertouch can move control id of instrument s (screen number). */
export const canTouch = (s, id) => !!INSTRUMENTS[s] && INSTRUMENTS[s].controls.test(id) && !!knobRegistry[id];

/** The link of the current program of instrument s, { id, amount }, or null. */
export function touchLink(s) {
  const link = INSTRUMENTS[s] && INSTRUMENTS[s].params().touch;
  return link && canTouch(s, link.id) && Number.isFinite(link.amount)
    ? { id: link.id, amount: clamp(link.amount, -1, 1) }
    : null;
}

/** Links the aftertouch of the current program of instrument s to { id, amount }; null frees it. */
export function setTouchLink(s, link) {
  const I = INSTRUMENTS[s];
  // a new object: programs keep shallow copies of the params
  const params = Object.assign({}, I.params());
  if (link) params.touch = { id: link.id, amount: clamp(link.amount, -1, 1) };
  else delete params.touch;
  I.put(params);
  I.changed();
}

/** Smoothed pressure (0–1) that instrument s hears now. */
export const touchLevel = (s) => (state[s] ? state[s].level : 0);

/** Calls fn(s) every time the pressure of instrument s moves. */
export const afterTouchLevel = (fn) => levelHook.add(fn);

function change(s) {
  const link = touchLink(s);
  if (!link) return;
  const k = knobRegistry[link.id];
  k.o.set(k.fromN(touchedPosition(clamp(k.toN(k.o.get()), 0, 1), link.amount, state[s].level)));
}

let timer = null,
  lastTick = 0;

function tick() {
  const now = performance.now(),
    dt = Math.min(now - lastTick, 100);
  lastTick = now;
  let moving = false;
  Object.keys(state).forEach((s) => {
    const st = state[s];
    if (st.level === st.target) return;
    const gap = st.target - st.level;
    st.level =
      Math.abs(gap) < 0.004
        ? st.target
        : st.level + gap * (1 - Math.exp(-dt / (gap > 0 ? RISE_MS : FALL_MS)));
    if (st.level !== st.target) moving = true;
    INSTRUMENTS[s].overlay().setChange(st.level > 0 ? () => change(s) : null);
    if (touchLink(s)) INSTRUMENTS[s].send();
    levelHook.run(+s);
  });
  if (!moving) {
    clearInterval(timer);
    timer = null;
  }
}

function setTarget(s, level) {
  if (state[s].target === level) return;
  state[s].target = level;
  if (timer) return;
  lastTick = performance.now();
  timer = setInterval(tick, TICK_MS);
}

/** Channel aftertouch received: value 0–127 for the instrument on screen (or the one played). */
export function onAftertouch(value) {
  if (state[currentScreen]) setTarget(currentScreen, pressureLevel(value));
}

/** Lets go of every pressure: the message with 0 may never come (screen change, keyboard unplugged). */
export function releaseAftertouch() {
  Object.keys(state).forEach((s) => setTarget(s, 0));
}

/** At start: a screen change lets go of the pressure. */
export function init() {
  afterScreenChange(releaseAftertouch);
}
