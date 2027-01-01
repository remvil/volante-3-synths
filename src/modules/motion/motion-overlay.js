// ------------------------------------------------------------------------------------------------
// The camera picture over the keyboard: see-through, with the hands drawn on it. Clicks go through
// it to the keys; only its ✕ can be clicked.
// ------------------------------------------------------------------------------------------------

import { t } from "../../i18n/index.js";
import { LINE } from "./gestures.js";

// pairs of MediaPipe points joined by a line
const BONES = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
  [0, 17],
];
const PINCH_TIP = { index: 8, middle: 12 };
const ORANGE = "#ff8c2e",
  LIGHT = "#fff3e0";

/** Builds the overlay around a <video>; onClose is called by its ✕. */
export function createMotionOverlay(video, onClose) {
  const box = document.createElement("div");
  box.className = "motion";
  const canvas = document.createElement("canvas");
  const note = document.createElement("div");
  note.className = "motion-note";
  const close = document.createElement("button");
  close.type = "button";
  close.className = "motion-close";
  close.textContent = "✕";
  close.title = t("motion.close");
  close.setAttribute("aria-label", t("motion.close"));
  close.onclick = onClose;
  box.append(video, canvas, close, note);
  const g = canvas.getContext("2d");

  function fitCanvas() {
    const k = devicePixelRatio || 1,
      w = Math.round(box.clientWidth * k),
      h = Math.round(box.clientHeight * k);
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
    return k;
  }

  function drawHand(hand, k) {
    const at = (i) => [hand.points[i].x * canvas.width, hand.points[i].y * canvas.height];
    g.globalAlpha = hand.active ? 1 : 0.35;
    g.strokeStyle = ORANGE;
    g.lineWidth = 2 * k;
    g.beginPath();
    for (const chain of BONES) chain.forEach((p, i) => (i ? g.lineTo(...at(p)) : g.moveTo(...at(p))));
    g.stroke();
    g.fillStyle = LIGHT;
    hand.points.forEach((_, i) => {
      g.beginPath();
      g.arc(...at(i), 2.5 * k, 0, 7);
      g.fill();
    });
    if (hand.pinch) {
      g.beginPath();
      g.arc(...at(PINCH_TIP[hand.pinch]), 9 * k, 0, 7);
      g.fillStyle = ORANGE;
      g.fill();
    }
    g.globalAlpha = 1;
  }

  return {
    show() {
      document.body.appendChild(box);
    },
    hide() {
      box.remove();
    },
    /** Writes what the hands are moving; "" hides the label. */
    setNote(text) {
      if (note.textContent !== text) note.textContent = text;
    },
    draw(hands) {
      const k = fitCanvas(),
        y = canvas.height * LINE;
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.strokeStyle = ORANGE;
      g.lineWidth = 1.5 * k;
      g.setLineDash([6 * k, 5 * k]);
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(canvas.width, y);
      g.stroke();
      g.setLineDash([]);
      hands.forEach((hand) => drawHand(hand, k));
    },
  };
}
