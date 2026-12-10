// ------------------------------------------------------------------------------------------------
// Bank and program files (.json): the format written by ⇩ and by SALVA E CARICA, and its reading.
// Pure: no DOM, no storage. A file holds programs in order; a bank is 8 of them.
// ------------------------------------------------------------------------------------------------

/** Most programs one file can hold (a bank is 8; a selection may be longer). */
export const MAX_FILE_PROGRAMS = 128;

/** A file with `programs` (in order) of `instrument` ("poly8" or "mini"), named `name`. */
export const bankFile = (instrument, name, programs) => ({
  app: "volante3",
  format: 1,
  bank: { instrument, name, programs },
});

/**
 * Pure: reads a bank file. Returns { instrument, name, programs } or null when the data is not one.
 * `instrument` is the one written in the file; pass `expected` to refuse a file of another one.
 */
export function readBankFile(data, expected = null) {
  const b = data && data.app === "volante3" && data.bank;
  if (!b || !Array.isArray(b.programs)) return null;
  if (expected && b.instrument !== expected) return null;
  if (b.instrument !== "poly8" && b.instrument !== "mini") return null;
  const programs = b.programs
    .slice(0, MAX_FILE_PROGRAMS)
    .map((p) =>
      p && typeof p.n === "string" && p.p && typeof p.p === "object"
        ? p.s
          ? { n: p.n, p: p.p, s: p.s }
          : { n: p.n, p: p.p }
        : null,
    );
  return {
    instrument: b.instrument,
    name: typeof b.name === "string" ? b.name : "",
    programs,
  };
}

/** The file name used for a download: volante-<instrument>-<name>.json. */
export function bankFileName(instrument, name) {
  const inst = instrument === "poly8" ? "poli8" : "mini";
  const slug = String(name || "suoni")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return "volante-" + inst + "-" + (slug || "suoni") + ".json";
}

/**
 * Pure: splits a list of programs into rows of 8 (a bank each): [{ name, programs }]. The first row
 * takes `name`; the others are numbered.
 */
export function splitIntoBanks(name, programs) {
  const rows = [];
  for (let k = 0; k * 8 < programs.length; k++) {
    rows.push({
      name: k === 0 ? name || "BANCO" : (name || "BANCO") + " " + (k + 1),
      programs: programs.slice(k * 8, k * 8 + 8),
    });
  }
  return rows;
}
