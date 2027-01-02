// ------------------------------------------------------------------------------------------------
// MOTION TRACKING: the button next to DASHBOARD LIVE, which turns the camera on and off.
// ------------------------------------------------------------------------------------------------

import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";
import { createHandFollower } from "./gestures.js";
import { createHandCommands } from "./hand-commands.js";
import { createHandKnobs } from "./hand-knobs.js";
import { createHandTracker } from "./hand-tracker.js";
import { createMotionOverlay } from "./motion-overlay.js";

const buttons = [];
let state = "off", // "off" | "starting" | "on"
  tracker,
  overlay,
  follower,
  knobs,
  commands;

function setState(s) {
  state = s;
  buttons.forEach((b) => {
    b.classList.toggle("on", s === "on");
    b.classList.toggle("motion-wait", s === "starting");
    b.setAttribute("aria-pressed", s === "on" ? "true" : "false");
  });
}

/** The hands of a camera frame: moves the knobs, runs the commands and draws them. Tests call it with their own hands. */
export function onHandsFrame(list, now = performance.now()) {
  const { videoWidth: w, videoHeight: h } = tracker.video;
  const hands = follower.next(list, now, w && h ? w / h : 16 / 9);
  knobs.update(hands);
  commands.update(hands, now);
  overlay.draw(hands);
  overlay.setNote(commands.describe() || knobs.describe());
}

function turnOff() {
  setState("off");
  tracker.stop();
  knobs.release();
  overlay.hide();
}

function fail(e) {
  console.error(e);
  turnOff();
  toast(t(e.name === "NotAllowedError" ? "motion.notAllowed" : "motion.failed"), 6000);
}

async function turnOn() {
  setState("starting");
  follower = createHandFollower();
  overlay.draw([]);
  overlay.setNote(t("motion.starting"));
  overlay.show();
  try {
    await tracker.start();
  } catch (e) {
    if (state !== "off") fail(e);
    return;
  }
  if (state === "starting") {
    setState("on");
    overlay.setNote("");
  }
}

/** At start: builds the buttons. The camera never opens by itself. */
export function init() {
  follower = createHandFollower();
  knobs = createHandKnobs();
  commands = createHandCommands();
  tracker = createHandTracker({ onHands: (hands) => onHandsFrame(hands), onError: fail });
  overlay = createMotionOverlay(tracker.video, turnOff);
  document.querySelectorAll(".mbar .lvtog").forEach((dashboard) => {
    const b = document.createElement("button");
    b.className = "btn motion-toggle";
    b.textContent = "MOTION TRACKING";
    b.title = t("motion.title");
    b.onclick = () => (state === "off" ? turnOn() : turnOff());
    dashboard.before(b);
    buttons.push(b);
  });
  setState("off");
}
