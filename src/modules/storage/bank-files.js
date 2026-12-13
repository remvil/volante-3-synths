// ------------------------------------------------------------------------------------------------
// Bank and program files (.json): the format written by ⇩ and by SALVA E CARICA, and its reading.
// Pure: no DOM, no storage. Format 1 holds the programs of one instrument in order (a bank is 8 of
// them); format 2 holds several banks, also of different instruments.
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

/**
 * A file with several banks ([{ instrument, name, programs }]). A single one is written in format 1,
 * which older versions read too.
 */
export const volanteFile = (banks) =>
  banks.length === 1
    ? bankFile(banks[0].instrument, banks[0].name, banks[0].programs)
    : { app: "volante3", format: 2, banks };

/**
 * Pure: every bank of a file of either format, as [{ instrument, name, programs }] with at most 8
 * programs each; null when the data is not a bank file. Banks with no program are left out.
 */
export function readVolanteFile(data) {
  if (!data || data.app !== "volante3") return null;
  const list = Array.isArray(data.banks) ? data.banks : data.bank ? [data.bank] : [];
  const out = [];
  for (const b of list) {
    const r = readBankFile({ app: "volante3", bank: b });
    if (!r) return null;
    for (const row of splitIntoBanks(r.name, r.programs))
      if (row.programs.some(Boolean))
        out.push({ instrument: r.instrument, name: r.name ? row.name : "", programs: row.programs });
  }
  return out.length ? out : null;
}

/** The saved keys of a backup of any version, or null when the data is not a backup. */
function backupKeys(data) {
  if (!data || typeof data !== "object") return null;
  if (data.app === "volante3") return data.data || null;
  if (data.app === "volante") return data.ls || null;
  // the oldest exports are the keys alone
  return data.v3poly || data.v3monoBanks ? data : null;
}

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch (_) {
    return null;
  }
};

/**
 * Pure: the sounds saved in a backup, as [{ instrument, name, programs, bank }] where `bank` is the
 * bank they were in (0-based) and `programs` keeps their places; null when the data is not a backup.
 * The MINI banks come with every slot, factory sounds included.
 */
export function readBackupFile(data) {
  const keys = backupKeys(data);
  if (!keys) return null;
  const out = [];
  const add = (instrument, slots, names, firstNamed) => {
    const banks = {};
    for (const [i, s] of slots) {
      if (!s || typeof s.n !== "string" || !s.p || typeof s.p !== "object") continue;
      const k = Math.floor(i / 8);
      banks[k] = banks[k] || Array(8).fill(null);
      banks[k][i % 8] = s.s ? { n: s.n, p: s.p, s: s.s } : { n: s.n, p: s.p };
    }
    for (const [k, programs] of Object.entries(banks))
      out.push({ instrument, name: (names && names[k - firstNamed]) || "", programs, bank: +k });
  };
  const poly = parse(keys.v3poly);
  if (poly && poly.user)
    add(
      "poly8",
      Object.entries(poly.user).map(([i, s]) => [+i, s]),
      poly.banks,
      5,
    );
  const mini = parse(keys.v3monoBanks);
  if (mini && Array.isArray(mini.slots))
    add(
      "mini",
      mini.slots.map((s, i) => [i, s]),
      mini.banks,
      5,
    );
  return out;
}

/** The file name used for a download: volante-<instrument>-<name>.json. */
export function bankFileName(instrument, name) {
  const inst = instrument === "poly8" ? "poli8-" : instrument === "mini" ? "mini-" : "";
  const slug = String(name || "suoni")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return "volante-" + inst + (slug || "suoni") + ".json";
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
