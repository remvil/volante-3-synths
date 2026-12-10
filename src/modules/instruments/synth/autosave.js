// ------------------------------------------------------------------------------------------------
// Saves the Synth state every 2 seconds and draws the controls at start.
// ------------------------------------------------------------------------------------------------

import { writeText } from "../../core/storage.js";
import { seqSettings, steps, synthParams } from "./state.js";
import { renderPads } from "./steps.js";
import {
  renderBpm,
  renderMonoButton,
  renderPlayButton,
  renderPlayMode,
  renderTranspose,
} from "./transport.js";
import { renderDockLock } from "../../ui/dock.js";

export let lastSave = "";

/**
 * At start: saves the Synth state ("v3state") every 2 seconds when it changed, and draws the
 * controls for the first time.
 */
export function init() {
  setInterval(() => {
    const s = JSON.stringify({ P: synthParams, R: seqSettings, steps });
    if (s !== lastSave) {
      lastSave = s;
      writeText("v3state", s);
    }
  }, 2000);
  renderMonoButton();
  renderBpm();
  renderTranspose();
  renderPlayMode();
  renderPads();
  renderDockLock();
  renderPlayButton();
}
