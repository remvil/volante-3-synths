// ------------------------------------------------------------------------------------------------
// Hooks: a list of functions that other modules add to one point of the app (after a save, before a
// message is handled...). The module that owns the point creates the hook and exports `addX`; it calls
// run() or handled() at that point. Unlike replacing a function, the result does not depend on the
// order in which the modules start.
// ------------------------------------------------------------------------------------------------

/** A new hook: add(fn) adds a function; run() and handled() call them in the order they were added. */
export function createHook() {
  const fns = [];
  return {
    /** Adds fn to the hook. */
    add(fn) {
      fns.push(fn);
    },
    /** Calls every function with args. */
    run(...args) {
      for (const fn of fns) fn(...args);
    },
    /** Calls the functions with args until one returns true (it handled the call); tells whether one did. */
    handled(...args) {
      for (const fn of fns) if (fn(...args) === true) return true;
      return false;
    },
  };
}
