// ------------------------------------------------------------------------------------------------
// The commands given with the hand: open hand sliding = next or previous piece of the setlist, one
// or two fingers up = next or previous program. They do what the ◀ ▶ buttons do.
// ------------------------------------------------------------------------------------------------

import { runProgramAction } from "../instruments/poly8/midi.js";
import { stepPiece } from "../live/setlist-nav.js";
import { learnMode } from "../midi/map.js";
import { t } from "../../i18n/index.js";

const COMMANDS = {
  // like turning a page: the hand pulls the next piece in from the right
  left: { text: "motion.nextPiece", run: () => stepPiece(1) },
  right: { text: "motion.prevPiece", run: () => stepPiece(-1) },
  one: { text: "msg.programNext", run: () => runProgramAction("act:next") },
  two: { text: "msg.programPrev", run: () => runProgramAction("act:prev") },
};

const PAUSE_MS = 1000; // after a command, for both hands: the hand that goes back gives no other

export function createHandCommands() {
  let last = -Infinity,
    text = "";
  return {
    /** Takes the hands of a frame (see gestures.js) and runs the command of one of them, if any. */
    update(hands, now) {
      if (now - last < PAUSE_MS) return;
      text = "";
      const command = !learnMode && COMMANDS[hands.find((hand) => hand.command)?.command];
      if (!command) return;
      last = now;
      text = t(command.text);
      command.run();
    },
    /** The command just given, for as long as the pause; then "". */
    describe: () => text,
  };
}
