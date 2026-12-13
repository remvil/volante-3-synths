// ------------------------------------------------------------------------------------------------
// SALVA E CARICA: the guided import and export of banks and programs, for the MINI and the Poli 8.
// Import: 1 what · 2 files · 3 places (drag sounds or banks onto the slots).
// Export: 1 what · 2 sounds · 3 confirm.
// The files are read by storage/bank-files.js, the places are decided by storage/placement.js and
// written through the bank operations of each instrument (polyBankOps, monoBank.ops).
// ------------------------------------------------------------------------------------------------

import { bankFileName, readBackupFile, readVolanteFile, volanteFile } from "../storage/bank-files.js";
import {
  addBank,
  bankTotal,
  importResult,
  itemAt,
  proposePlan,
  prunePlan,
  putGroup,
  putItem,
} from "../storage/placement.js";
import { polyBankOps } from "../instruments/poly8/programs.js";
import { monoBank } from "../instruments/synth/banks.js";
import { t, tName } from "../../i18n/index.js";
import { toast } from "./toast.js";

const INSTRUMENTS = ["poly8", "mini"];
const LABEL = { poly8: "POLI 8", mini: "MINI" };

let wiz = null,
  st = freshState(),
  drag = null,
  dragEnded = 0;

function freshState() {
  return {
    step: 1,
    op: null, // "import" | "export"
    files: [], // import: [{ name, banks }]
    groups: [], // import: [{ inst, name, items }]
    items: [], // import: [{ id, inst, group, pos, prog }]
    plan: null, // import: where the items go (placement.js)
    picked: null, // import: id of the sound chosen with a click
    sel: new Set(), // export: "inst:index"
    error: "",
  };
}

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const ops = (inst) => (inst === "poly8" ? polyBankOps : monoBank.ops);

const slotLabel = (i) => Math.floor(i / 8) + 1 + "·" + ((i % 8) + 1);

/** A copy of the program on slot i of the instrument, or null when the slot is empty. */
function programAt(inst, i) {
  if (inst === "poly8") return polyBankOps.programs(Math.floor(i / 8))[i % 8];
  return monoBank.ops.isEmpty(i) ? null : JSON.parse(JSON.stringify(monoBank.get().slots[i]));
}

const nameAt = (inst, i) => {
  const p = programAt(inst, i);
  return p ? p.n : "";
};

/** The instruments as placement.js sees them. */
function targets() {
  const of = (inst, first) => ({
    count: ops(inst).count(),
    first,
    max: 16,
    isEmpty: (i) => !programAt(inst, i),
    isUnnamed: (k) => ops(inst).isUnnamed(k),
  });
  return { poly8: of("poly8", 5), mini: of("mini", 0) };
}

const exportBanks = (inst) =>
  Array.from({ length: ops(inst).count() }, (_, k) => ({
    name: inst === "poly8" ? polyBankOps.name(k) : monoBank.ops.bankName(k),
    first: k * 8,
  }));

const tag = (inst) => '<span class="twTag ' + inst + '">' + LABEL[inst] + "</span>";

function renderWhat() {
  const card = (op, title, text) =>
    '<button class="twCard' +
    (st.op === op ? " on" : "") +
    '" data-op="' +
    op +
    '"><span class="twRadio"></span><div><b>' +
    title +
    "</b><small>" +
    text +
    "</small></div></button>";
  return (
    '<div class="twLab">' +
    t("tw.whatQ") +
    "</div>" +
    card("import", t("tw.import"), t("tw.importHelp")) +
    card("export", t("tw.export"), t("tw.exportHelp"))
  );
}

function renderFiles() {
  const list = st.files
    .map(
      (f) =>
        "<div>" +
        t(
          "tw.fileLine",
          esc(f.name),
          f.banks.length,
          f.banks.reduce((n, b) => n + b.programs.filter(Boolean).length, 0),
        ) +
        "</div>",
    )
    .join("");
  return (
    '<div class="twLab">' +
    t("tw.filesQ") +
    '</div><div class="twDrop" data-a="pick"><b>' +
    (st.files.length ? t("tw.addFiles") : t("tw.dropHere")) +
    "</b><small>" +
    t("tw.dropHelp") +
    "</small></div>" +
    (list
      ? '<div class="twFiles">' +
        list +
        '<button class="twLink" data-a="clear">' +
        t("tw.clearFiles") +
        "</button></div>"
      : "")
  );
}

function renderTray() {
  return st.groups
    .map((g, k) => {
      const items = g.items
        .map((id) => {
          const slot = st.plan.at[id];
          const on = slot !== undefined;
          return (
            '<div class="twItem ' +
            g.inst +
            (on ? "" : " off") +
            (st.picked === id ? " sel" : "") +
            '" data-item="' +
            id +
            '" role="button" tabindex="0"><b>' +
            esc(tName(st.items[id].prog.n)) +
            "</b><small>" +
            (on ? "→ " + slotLabel(slot) : t("tw.notPlaced")) +
            "</small>" +
            (on ? '<i class="twSkip" data-skip="' + id + '" title="' + t("tw.skip") + '">✕</i>' : "") +
            "</div>"
          );
        })
        .join("");
      return (
        '<div class="twGroup"><div class="twGh" data-group="' +
        k +
        '">' +
        tag(g.inst) +
        esc(g.name) +
        " · " +
        t("tw.sounds", g.items.length) +
        "<u>" +
        t("tw.dragAll") +
        '</u></div><div class="twItems">' +
        items +
        "</div></div>"
      );
    })
    .join("");
}

function renderBank(inst, k, tg) {
  const added = k >= tg[inst].count;
  const rename = st.plan.renames[inst][k];
  const name = added
    ? st.plan.added[inst][k - tg[inst].count]
    : rename && st.items.some((it) => it.inst === inst && Math.floor(st.plan.at[it.id] / 8) === k)
      ? rename
      : inst === "poly8"
        ? polyBankOps.name(k)
        : monoBank.ops.bankName(k);
  let slots = "";
  for (let p = 0; p < 8; p++) {
    const i = k * 8 + p;
    const it = itemAt(st.plan, st.items, inst, i);
    const old = added ? "" : nameAt(inst, i);
    const n = it ? it.prog.n : old;
    slots +=
      '<div class="twSlot ' +
      inst +
      (it ? " new" : n ? "" : " empty") +
      (it && st.picked === it.id ? " sel" : "") +
      '" data-inst="' +
      inst +
      '" data-slot="' +
      i +
      '" role="button" tabindex="0"' +
      (it && old ? ' title="' + esc(tName(old)) + ' →"' : "") +
      "><i>" +
      slotLabel(i) +
      "</i><b>" +
      esc(n ? tName(n) : t("bm.empty")) +
      "</b></div>";
  }
  return (
    '<div class="twBank" data-inst="' +
    inst +
    '" data-bankrow="' +
    k +
    '"><span><em>' +
    (k + 1) +
    "</em>" +
    esc(String(name || t("fmt.bankNumber", k + 1)).toUpperCase()) +
    '</span><span class="bmChips">' +
    slots +
    "</span></div>"
  );
}

function renderDest() {
  const tg = targets();
  return INSTRUMENTS.filter((inst) => st.groups.some((g) => g.inst === inst))
    .map((inst) => {
      let rows = "";
      for (let k = tg[inst].first; k < bankTotal(st.plan, tg, inst); k++) rows += renderBank(inst, k, tg);
      return (
        '<div class="twSec">' +
        tag(inst) +
        t(inst === "poly8" ? "tw.ownBanks" : "tw.allBanks") +
        "</div>" +
        rows +
        (bankTotal(st.plan, tg, inst) < tg[inst].max
          ? '<button class="twNew" data-inst="' + inst + '" data-new="1">' + t("tw.newBankDrop") + "</button>"
          : "")
      );
    })
    .join("");
}

function renderPlace() {
  return (
    '<div class="twLab">' +
    t("tw.placeQ") +
    '</div><div class="twTray">' +
    renderTray() +
    '</div><div class="twDest">' +
    renderDest() +
    "</div>"
  );
}

function renderExport() {
  const rows = INSTRUMENTS.map((inst) =>
    exportBanks(inst)
      .map((b, k) => {
        const idx = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => b.first + j);
        const used = idx.filter((i) => nameAt(inst, i));
        const full = used.length && used.every((i) => st.sel.has(inst + ":" + i));
        const chips = idx
          .map((i) => {
            const n = nameAt(inst, i);
            return (
              '<button class="twChip' +
              (st.sel.has(inst + ":" + i) ? " on" : "") +
              (n ? "" : " empty") +
              '" data-key="' +
              inst +
              ":" +
              i +
              '"' +
              (n ? "" : " disabled") +
              "><i></i><b>" +
              (n ? esc(tName(n)) : "—") +
              "</b></button>"
            );
          })
          .join("");
        return (
          '<div class="twRow exp"><button class="twCb' +
          (full ? " full" : "") +
          '" data-inst="' +
          inst +
          '" data-bk="' +
          k +
          '"></button><div class="twRowName">' +
          tag(inst) +
          "<b>" +
          esc(b.name) +
          '</b></div><div class="twChips">' +
          chips +
          "</div></div>"
        );
      })
      .join(""),
  ).join("");
  return '<div class="twLab">' + t("tw.exportPickQ") + "</div>" + rows;
}

/** Import: how many sounds have a place and how many of those replace one. */
function placedCount() {
  const placed = st.items.filter((it) => it.id in st.plan.at);
  const replaced = placed.filter(
    (it) => st.plan.at[it.id] < ops(it.inst).count() * 8 && programAt(it.inst, st.plan.at[it.id]),
  );
  return { placed: placed.length, replaced: replaced.length };
}

function summary() {
  if (st.op === "import" && st.step === 3) {
    const c = placedCount();
    return t("tw.placedSum", c.placed, st.items.length, c.replaced);
  }
  if (st.op === "export" && st.step === 2) return "<b>" + st.sel.size + "</b> " + t("tw.soundsToExport");
  return "";
}

function canNext() {
  if (st.step === 1) return !!st.op;
  if (st.op === "import") return st.step === 2 ? st.files.length > 0 : placedCount().placed > 0;
  return st.sel.size > 0;
}

function render() {
  if (!wiz) return;
  const body = wiz.querySelector(".twBody");
  const keep = [".twTray", ".twDest"].map((s) => {
    const el = body.querySelector(s);
    return el ? [el.scrollLeft, el.scrollTop] : null;
  });
  const top = body.scrollTop;
  wiz.querySelector(".twSteps").innerHTML = [1, 2, 3]
    .map((n) => '<span class="' + (n === st.step ? "on" : "") + '">' + n + "</span>")
    .join("");
  const place = st.op === "import" && st.step === 3;
  body.classList.toggle("place", place);
  if (st.step === 1) body.innerHTML = renderWhat();
  else if (st.op === "import") body.innerHTML = place ? renderPlace() : renderFiles();
  else if (st.step === 2) body.innerHTML = renderExport();
  else
    body.innerHTML =
      '<div class="twLab">' +
      t("tw.confirmQ") +
      '</div><div class="twLine">' +
      t("tw.sumExport", st.sel.size) +
      "</div>";
  [".twTray", ".twDest"].forEach((s, k) => {
    const el = body.querySelector(s);
    if (el && keep[k]) [el.scrollLeft, el.scrollTop] = keep[k];
  });
  body.scrollTop = top;
  wiz.querySelector(".twFt").innerHTML =
    (st.step > 1 ? '<button class="btn" data-a="back">' + t("tw.back") + "</button>" : "") +
    '<button class="btn pri" data-a="' +
    (st.step < 3 ? "next" : "go") +
    '"' +
    (canNext() ? "" : " disabled") +
    ">" +
    (st.step < 3 ? t("tw.next") : t(st.op === "import" ? "tw.doImport" : "tw.doExport")) +
    "</button>" +
    '<span class="twSum">' +
    summary() +
    "</span>";
  wiz.querySelector(".twErr").textContent = st.error;
}

const soundKey = (inst, p) => JSON.stringify([inst, p.n, p.p, p.s || null]);

/**
 * The player's own sounds of a backup: without the unchanged factory sounds of the MINI and without
 * those already read from another file. Banks left empty are dropped.
 */
function ownSounds(banks) {
  const seen = new Set(
    st.files.flatMap((f) =>
      f.banks.flatMap((b) => b.programs.filter(Boolean).map((p) => soundKey(b.instrument, p))),
    ),
  );
  return banks
    .map((b) => {
      const programs = b.programs.map((p, j) => {
        if (!p || (b.instrument === "mini" && monoBank.ops.isFactorySound(b.bank * 8 + j, p))) return null;
        const key = soundKey(b.instrument, p);
        if (seen.has(key)) return null;
        seen.add(key);
        return p;
      });
      const name = b.name || t(b.instrument === "mini" ? "tw.backupMini" : "tw.backupPoly", b.bank + 1);
      return { instrument: b.instrument, name, programs };
    })
    .filter((b) => b.programs.some(Boolean));
}

/** Reads the chosen files (bank files or backups) and adds their banks. */
async function readFiles(list) {
  st.error = "";
  for (const f of list) {
    let data = null;
    try {
      data = JSON.parse(await f.text());
    } catch (_) {}
    let banks = readVolanteFile(data);
    if (!banks) {
      const saved = readBackupFile(data);
      banks = saved && ownSounds(saved);
      if (!banks || !banks.length) {
        st.error = t(saved ? "tw.nothingNew" : "tw.notBankFile", f.name);
        continue;
      }
    }
    const name = f.name.replace(/\.json$/i, "");
    st.files.push({ name: f.name, banks: banks.map((b) => Object.assign({}, b, { name: b.name || name })) });
  }
  render();
}

/** Builds the groups and the sounds of every file and proposes their places. */
function prepare() {
  st.groups = [];
  st.items = [];
  st.picked = null;
  for (const f of st.files)
    for (const b of f.banks) {
      const g = { inst: b.instrument, name: b.name, items: [] };
      b.programs.forEach((prog, pos) => {
        if (!prog) return;
        const id = st.items.length;
        st.items.push({ id, inst: g.inst, group: st.groups.length, pos, prog });
        g.items.push(id);
      });
      st.groups.push(g);
    }
  st.plan = proposePlan(st.groups, st.items, targets());
}

function pickFile() {
  const input = wiz.querySelector("input[type=file]");
  input.onchange = async () => {
    const list = [...input.files];
    input.value = "";
    if (list.length) await readFiles(list);
  };
  input.click();
}

function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}

/** Writes the sounds on their places. */
function applyImport() {
  for (const inst of INSTRUMENTS) {
    const r = importResult(st.plan, st.items, inst);
    if (!r.puts.length) continue;
    if (inst === "mini") r.puts = r.puts.map(([i, p]) => [i, { n: p.n, p: p.p, s: p.s || null }]);
    else r.puts = r.puts.map(([i, p]) => [i, { n: p.n, p: p.p }]);
    if (!ops(inst).importSounds(r)) {
      st.error = t("msg.ownBanksFull");
      render();
      return false;
    }
  }
  toast(t("tw.done"));
  return true;
}

/** One bank per instrument bank with chosen sounds, each sound on its place. */
function applyExport() {
  const banks = [];
  for (const inst of INSTRUMENTS)
    exportBanks(inst).forEach((b) => {
      const programs = [0, 1, 2, 3, 4, 5, 6, 7].map((j) =>
        st.sel.has(inst + ":" + (b.first + j)) ? programAt(inst, b.first + j) : null,
      );
      if (programs.some(Boolean)) banks.push({ instrument: inst, name: b.name, programs });
    });
  const one = banks.length === 1;
  const mixed = new Set(banks.map((b) => b.instrument)).size > 1;
  download(
    bankFileName(mixed ? "" : banks[0].instrument, one ? banks[0].name : t("tw.selectionName")),
    volanteFile(banks),
  );
  toast(t("tw.exported"));
}

function go() {
  const ok = st.op === "import" ? applyImport() : (applyExport(), true);
  if (ok) close();
}

/** Moves a sound or a whole group where it was dropped (or clicked). */
function dropOn(what, el) {
  if (!el) return false;
  if (what.item !== undefined && el.closest(".twTray")) {
    delete st.plan.at[what.item];
  } else {
    const tg = targets();
    const inst = what.item !== undefined ? st.items[what.item].inst : st.groups[what.group].inst;
    const slot = el.closest("[data-slot]"),
      row = el.closest("[data-bankrow]"),
      fresh = el.closest("[data-new]");
    const hit = fresh || slot || row;
    if (!hit || hit.dataset.inst !== inst) return false;
    let bank = -1;
    if (fresh) {
      const name = st.groups[what.item !== undefined ? st.items[what.item].group : what.group].name;
      bank = addBank(st.plan, tg, inst, name);
      if (bank < 0) return false;
    }
    if (what.item !== undefined) {
      if (fresh) putItem(st.plan, st.items, what.item, bank * 8);
      else if (slot) putItem(st.plan, st.items, what.item, +slot.dataset.slot);
      else return false;
    } else {
      if (!fresh) bank = +row.dataset.bankrow;
      putGroup(st.plan, st.items, st.groups[what.group], bank);
    }
  }
  prunePlan(st.plan, st.items, targets());
  st.picked = null;
  render();
  return true;
}

/** What can be dragged under the pointer: a sound (tray or slot) or a group. */
function dragSource(el) {
  const skip = el.closest("[data-skip]");
  if (skip) return null;
  const item = el.closest("[data-item]");
  if (item) return { item: +item.dataset.item };
  const slot = el.closest("[data-slot]");
  if (slot) {
    const it = itemAt(st.plan, st.items, slot.dataset.inst, +slot.dataset.slot);
    return it ? { item: it.id } : null;
  }
  const group = el.closest("[data-group]");
  return group ? { group: +group.dataset.group } : null;
}

function endDrag() {
  if (!drag) return;
  if (drag.ghost) drag.ghost.remove();
  if (drag.over) drag.over.classList.remove("twOver");
  drag = null;
}

function wireDrag() {
  wiz.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || st.op !== "import" || st.step !== 3) return;
    const what = dragSource(e.target);
    if (what) drag = { what, x: e.clientX, y: e.clientY, ghost: null, over: null };
  });
  addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      drag.ghost = document.createElement("div");
      drag.ghost.className = "twGhost";
      drag.ghost.textContent =
        drag.what.item !== undefined
          ? tName(st.items[drag.what.item].prog.n)
          : st.groups[drag.what.group].name;
      document.body.appendChild(drag.ghost);
    }
    drag.ghost.style.left = e.clientX + 14 + "px";
    drag.ghost.style.top = e.clientY + 10 + "px";
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const over =
      el && el.closest(drag.what.item !== undefined ? "[data-slot],[data-new]" : "[data-bankrow],[data-new]");
    if (over !== drag.over) {
      if (drag.over) drag.over.classList.remove("twOver");
      drag.over = over;
      if (over) over.classList.add("twOver");
    }
    // near the top or bottom edge the banks scroll
    const dest = wiz.querySelector(".twDest");
    if (dest) {
      const r = dest.getBoundingClientRect();
      if (e.clientY > r.bottom - 40) dest.scrollTop += 14;
      else if (e.clientY < r.top + 40 && e.clientY > r.top - 10) dest.scrollTop -= 14;
    }
  });
  addEventListener("pointerup", (e) => {
    if (!drag) return;
    const { what, ghost } = drag;
    endDrag();
    if (!ghost) return;
    dragEnded = performance.now();
    dropOn(what, document.elementFromPoint(e.clientX, e.clientY));
  });
  addEventListener("pointercancel", endDrag);
}

export function openTransferWizard() {
  st = freshState();
  wiz.classList.add("show");
  render();
  wiz.querySelector(".twX").focus();
}

function close() {
  endDrag();
  wiz.classList.remove("show");
}

function onClick(e) {
  if (performance.now() - dragEnded < 120) return;
  if (e.target === wiz || e.target.closest(".twX")) return close();
  const card = e.target.closest(".twCard");
  if (card) {
    st.op = card.dataset.op;
    st.error = "";
    return render();
  }
  const a = e.target.closest("[data-a]");
  if (a) {
    if (a.dataset.a === "pick") return pickFile();
    if (a.dataset.a === "clear") st.files = [];
    if (a.dataset.a === "back") st.step = Math.max(1, st.step - 1);
    if (a.dataset.a === "next" && canNext()) {
      st.step += 1;
      if (st.op === "import" && st.step === 3) prepare();
    }
    if (a.dataset.a === "go") return go();
    st.error = "";
    return render();
  }
  if (st.op === "import" && st.step === 3) {
    const skip = e.target.closest("[data-skip]");
    if (skip) {
      delete st.plan.at[+skip.dataset.skip];
      prunePlan(st.plan, st.items, targets());
      st.picked = null;
      return render();
    }
    // click a sound, then click its place
    if (st.picked !== null && e.target.closest("[data-slot],[data-new]"))
      if (dropOn({ item: st.picked }, e.target)) return;
    const what = dragSource(e.target);
    if (what && what.item !== undefined) {
      st.picked = st.picked === what.item ? null : what.item;
      render();
    }
    return;
  }
  const chip = e.target.closest(".twChip");
  if (chip && !chip.disabled) {
    const k = chip.dataset.key;
    st.sel.has(k) ? st.sel.delete(k) : st.sel.add(k);
    return render();
  }
  const cb = e.target.closest(".twCb");
  if (cb) {
    const inst = cb.dataset.inst;
    const b = exportBanks(inst)[+cb.dataset.bk];
    const idx = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => b.first + j).filter((i) => nameAt(inst, i));
    const all = idx.every((i) => st.sel.has(inst + ":" + i));
    idx.forEach((i) => (all ? st.sel.delete(inst + ":" + i) : st.sel.add(inst + ":" + i)));
    render();
  }
}

/** At start: builds the wizard (hidden). Opened by openTransferWizard(). */
export function init() {
  wiz = document.createElement("div");
  wiz.id = "transferWiz";
  wiz.className = "bmWrap";
  wiz.innerHTML =
    '<div class="bmBox twBox" role="dialog" aria-modal="true"><div class="bmHd"><h2>' +
    t("tw.title") +
    '</h2><div class="twSteps"></div><button class="bmX twX" aria-label="' +
    t("bm.close") +
    '">✕</button></div>' +
    '<div class="twBody"></div><div class="twErr"></div><div class="twFt"></div><input type="file" accept=".json,application/json" multiple hidden></div>';
  document.body.appendChild(wiz);
  wiz.addEventListener("click", onClick);
  wireDrag();
  wiz.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-item],[data-slot]")) {
      e.preventDefault();
      return e.target.click();
    }
    if (e.key === "Escape" && wiz.classList.contains("show")) close();
  });
}
