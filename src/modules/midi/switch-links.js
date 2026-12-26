// ------------------------------------------------------------------------------------------------
// Links between keys and panel switches ("v3tg"), one set per instrument. A link is saved as
// "<screen>|<key>" → switch id; screen is "G" for the commands of the LIVE page.
// ------------------------------------------------------------------------------------------------

// the instruments that have a row of their own: the key of one never drives the switch of the other
const ROWS = [0, 2];
const keyPart = (entry) => entry.slice(entry.indexOf("|") + 1);
const entriesOf = (links, key) => Object.keys(links).filter((e) => keyPart(e) === key);

/** The instrument switch id belongs to: 0 MINI, 1 SAMP, 2 POLI, "G" every screen. */
export function screenOfSwitch(id) {
  if (/^tg:(live:|fx$)/.test(id)) return "G";
  if (/^tg:(polyScreen:|y:|yuni$|yhold$)/.test(id)) return 2;
  return id.startsWith("tg:padScreen:") ? 1 : 0;
}

/** Links saved before 2.11.2 have the key alone: each goes to the instrument of its switch. */
export function upgradeLinks(saved) {
  const links = {};
  Object.entries(saved || {}).forEach(([entry, id]) => {
    links[entry.includes("|") ? entry : screenOfSwitch(id) + "|" + entry] = id;
  });
  return links;
}

/** The switch that key drives while screen is in front, or null. */
export function findLink(links, key, screen) {
  const own = links["G|" + key] || links[screen + "|" + key];
  if (own) return own;
  const others = [0, 1, 2].filter((s) => !(ROWS.includes(screen) && ROWS.includes(s)));
  const s = others.find((o) => links[o + "|" + key]);
  return s == null ? null : links[s + "|" + key];
}

/** The switch that a new link on screen would replace ("G" replaces on every screen). */
export function linkToReplace(links, key, screen) {
  if (screen !== "G") return links["G|" + key] || links[screen + "|" + key] || null;
  const entry = entriesOf(links, key)[0];
  return entry ? links[entry] : null;
}

export const keyInUse = (links, key) => entriesOf(links, key).length > 0;

/** The keys that have at least one link. */
export const linkedKeys = (links) => [...new Set(Object.keys(links).map(keyPart))];

/** Links key to switch id; a switch has one key only. */
export function setLink(links, key, id) {
  const screen = screenOfSwitch(id);
  Object.keys(links).forEach((e) => {
    if (links[e] === id) delete links[e];
  });
  if (screen === "G") entriesOf(links, key).forEach((e) => delete links[e]);
  else delete links["G|" + key];
  links[screen + "|" + key] = id;
}

/** Frees key on screen; the other instruments keep their link. */
export function removeLink(links, key, screen) {
  if (screen === "G") entriesOf(links, key).forEach((e) => delete links[e]);
  else {
    delete links["G|" + key];
    delete links[screen + "|" + key];
  }
}

/** A slot learned a new key: its links follow it, where the new key has none. */
export function moveKey(links, from, to) {
  entriesOf(links, from).forEach((e) => {
    const target = e.slice(0, e.indexOf("|") + 1) + to;
    if (!links[target]) links[target] = links[e];
    delete links[e];
  });
}
