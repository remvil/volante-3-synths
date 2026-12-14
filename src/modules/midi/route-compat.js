// ------------------------------------------------------------------------------------------------
// Keyboard choices saved by earlier versions, read as today's ones.
// ------------------------------------------------------------------------------------------------

/** The VOX button no longer exists: that keyboard is now one of the "other keyboard" models. */
export const withoutVox = (route) =>
  Object.fromEntries(Object.entries(route || {}).map(([k, v]) => [k, v === "VOX" ? "ALTRA" : v]));
