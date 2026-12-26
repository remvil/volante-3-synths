// ------------------------------------------------------------------------------------------------
// Param overlay: lets a live movement (aftertouch) change what the engine hears without touching
// the saved parameters. While run(fn) works, get() returns a changed copy; afterwards it is again
// the real object, so autosave, SALVA and BACKUP never see the movement.
// ------------------------------------------------------------------------------------------------

import { clone } from "./util.js";

/**
 * @param {() => object} get the current parameters
 * @param {(params: object) => void} put replaces the current parameters
 */
export function createParamOverlay(get, put) {
  let change = null,
    running = false;
  return {
    /** Sets the function that changes the copy (through the knobs' own set), or null for none. */
    setChange(fn) {
      change = fn;
    },
    /** Runs fn, which sends the parameters to the engine, with the changed copy in place. */
    run(fn) {
      if (!change || running) return fn();
      const base = get();
      running = true;
      try {
        put(clone(base));
        change();
        return fn();
      } finally {
        put(base);
        running = false;
      }
    },
  };
}
