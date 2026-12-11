// ------------------------------------------------------------------------------------------------
// Where the sounds of an import go. Pure: no DOM, no storage.
//
// items: [{ id, inst, group, pos, prog }]   pos is the place (0–7) inside its bank in the file
// groups: [{ inst, name, items: [id] }]
// targets[inst]: { count, first, max, isEmpty(slot), isUnnamed(bank) }
//   first is the first bank that can be written (the Poli 8 classics are locked)
// plan: { at: { id: slot }, added: { inst: [name] }, renames: { inst: { bank: name } } }
// ------------------------------------------------------------------------------------------------

export const emptyPlan = () => ({ at: {}, added: { poly8: [], mini: [] }, renames: { poly8: {}, mini: {} } });

export const bankTotal = (plan, targets, inst) => targets[inst].count + plan.added[inst].length;

/** The item placed on a slot of an instrument, or null. */
export const itemAt = (plan, items, inst, slot) =>
  items.find((it) => it.inst === inst && plan.at[it.id] === slot) || null;

const isFree = (plan, items, targets, inst, slot) =>
  !itemAt(plan, items, inst, slot) && (slot >= targets[inst].count * 8 || targets[inst].isEmpty(slot));

/** Adds a new bank to the plan; returns its index, or -1 when there is no room. */
export function addBank(plan, targets, inst, name) {
  if (bankTotal(plan, targets, inst) >= targets[inst].max) return -1;
  plan.added[inst].push(name);
  return bankTotal(plan, targets, inst) - 1;
}

/** Puts an item on a slot; an item already there takes the old place of this one, or is left out. */
export function putItem(plan, items, id, slot) {
  const it = items[id];
  const other = itemAt(plan, items, it.inst, slot);
  if (other && other.id !== id) {
    if (id in plan.at) plan.at[other.id] = plan.at[id];
    else delete plan.at[other.id];
  }
  plan.at[id] = slot;
}

/** Puts a whole group in a bank, keeping the places the sounds had. */
export function putGroup(plan, items, group, bank) {
  group.items.forEach((id) => delete plan.at[id]);
  group.items.forEach((id) => putItem(plan, items, id, bank * 8 + items[id].pos));
}

/** An empty bank with no name of its own, or -1. */
function freeBank(plan, items, targets, inst) {
  for (let k = targets[inst].first; k < targets[inst].count; k++) {
    const slots = [0, 1, 2, 3, 4, 5, 6, 7].map((p) => k * 8 + p);
    if (targets[inst].isUnnamed(k) && slots.every((i) => isFree(plan, items, targets, inst, i))) return k;
  }
  return -1;
}

/**
 * The proposed places, which never replace a sound: one or two sounds go in the first free slots;
 * more than that take an empty bank, or a new one. What does not fit stays without a place.
 */
export function proposePlan(groups, items, targets) {
  const plan = emptyPlan();
  for (const g of groups) {
    if (g.items.length > 2) {
      let k = freeBank(plan, items, targets, g.inst);
      if (k >= 0) plan.renames[g.inst][k] = g.name;
      else k = addBank(plan, targets, g.inst, g.name);
      if (k >= 0) putGroup(plan, items, g, k);
      continue;
    }
    for (const id of g.items) {
      const t = targets[g.inst];
      let slot = -1;
      for (let i = t.first * 8; slot < 0 && i < bankTotal(plan, targets, g.inst) * 8; i++)
        if (isFree(plan, items, targets, g.inst, i)) slot = i;
      if (slot < 0) {
        const k = addBank(plan, targets, g.inst, g.name);
        if (k >= 0) slot = k * 8;
      }
      if (slot >= 0) putItem(plan, items, id, slot);
    }
  }
  return plan;
}

/** Drops the new banks left with no sound; the following ones move up. */
export function prunePlan(plan, items, targets) {
  for (const inst of Object.keys(plan.added)) {
    const base = targets[inst] ? targets[inst].count : 0;
    for (let n = plan.added[inst].length - 1; n >= 0; n--) {
      const k = base + n;
      const used = items.some(
        (it) => it.inst === inst && it.id in plan.at && Math.floor(plan.at[it.id] / 8) === k,
      );
      if (used) continue;
      plan.added[inst].splice(n, 1);
      items.forEach((it) => {
        if (it.inst === inst && plan.at[it.id] >= (k + 1) * 8) plan.at[it.id] -= 8;
      });
    }
  }
  return plan;
}

const bankName = (name) => (name || "").trim().toUpperCase().slice(0, 18) || null;

/** What to write on one instrument: { added, renames, puts }. */
export function importResult(plan, items, inst) {
  const puts = items
    .filter((it) => it.inst === inst && it.id in plan.at)
    .map((it) => [plan.at[it.id], it.prog]);
  const used = new Set(puts.map(([i]) => Math.floor(i / 8)));
  return {
    added: plan.added[inst].map(bankName),
    renames: Object.entries(plan.renames[inst])
      .filter(([k]) => used.has(+k))
      .map(([k, n]) => [+k, bankName(n)]),
    puts,
  };
}
