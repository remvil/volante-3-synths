// ------------------------------------------------------------------------------------------------
// GESTIONE BANCHI: the window that shows every bank of the MINI or the Poli 8 as a row of 8 sounds.
// ------------------------------------------------------------------------------------------------
// Sounds are moved and copied by the drag of storage/program-drag.js (the chips carry data-pk and
// data-pi like the program buttons). Here: open and close, the rows, the order of the own banks
// (grip ⋮⋮), rename, duplicate, delete, add, and a bank saved to or read from a file.
// Opened by any button with data-bank-manager="poly" or "mono".

import { polyBankOps, afterRenderPolyPrograms } from "../instruments/poly8/programs.js";
import { loadPolyProgram, polyProgramLabel, polyState } from "../instruments/poly8/engine.js";
import { monoBank } from "../instruments/synth/banks.js";
import { initAudio } from "../audio/engine.js";
import { toast } from "./toast.js";
import { t, tName } from "../../i18n/index.js";

const MONO_BANKS = 5;

let win = null,
  kind = "poly",
  armDelete = -1,
  renaming = false;

/** Format of a bank file: one bank of 8 sounds of one instrument. */
export const bankFile = (instrument, name, programs) => ({
  app: "volante3",
  format: 1,
  bank: { instrument, name, programs },
});

/** Pure: the bank inside a bank file of `instrument`, or null when the file is not one. */
export function readBankFile(data, instrument) {
  const b = data && data.app === "volante3" && data.bank;
  if (!b || b.instrument !== instrument || !Array.isArray(b.programs)) return null;
  const programs = b.programs
    .slice(0, 8)
    .map((p) => (p && typeof p.n === "string" && p.p && typeof p.p === "object" ? { n: p.n, p: p.p } : null));
  return { name: typeof b.name === "string" ? b.name : null, programs };
}

/** What the window shows of one instrument: banks, names, sounds and what can be changed. */
function model() {
  if (kind === "poly") {
    return {
      count: polyBankOps.count(),
      name: (k) => polyBankOps.name(k),
      isFactory: (k) => polyBankOps.isFactory(k),
      slotName: (i) => (polyBankOps.programs(Math.floor(i / 8))[i % 8] || {}).n,
      cur: polyState.cur,
      editable: true,
    };
  }
  const mb = monoBank && monoBank.get();
  return {
    count: MONO_BANKS,
    name: (k) => monoBank.ops.bankName(k),
    isFactory: () => false,
    slotName: (i) => mb.slots[i].n,
    cur: mb.cur,
    editable: false,
  };
}

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Draws the rows of the chosen instrument. */
function render() {
  if (!win || !win.classList.contains("show") || renaming) return;
  const m = model();
  win.querySelectorAll(".bmTabs button").forEach((b) => b.classList.toggle("on", b.dataset.k === kind));
  win.querySelector(".bmInfo").textContent = t("fmt.bmInfo", m.count, m.count * 8);
  const list = win.querySelector(".bmList");
  let html = "";
  for (let k = 0; k < m.count; k++) {
    const fac = m.isFactory(k),
      own = m.editable && !fac;
    let chips = "";
    for (let p = 0; p < 8; p++) {
      const i = k * 8 + p,
        n = m.slotName(i);
      const label = kind === "poly" ? polyProgramLabel(i) : k + 1 + "·" + (p + 1);
      chips +=
        '<button class="bmChip' +
        (n ? "" : " empty") +
        (i === m.cur ? " on" : "") +
        '" data-pk="' +
        kind +
        '" data-pi="' +
        i +
        '" title="' +
        esc(t("check.dragProgramToSwap")) +
        '"><i>' +
        label +
        "</i><b>" +
        esc(n ? tName(n) : t("bm.empty")) +
        "</b></button>";
    }
    let acts = "";
    if (m.editable) {
      acts +=
        (own ? '<button data-a="rename" title="' + esc(t("bm.rename")) + '">✎</button>' : "") +
        '<button data-a="duplicate" title="' +
        esc(fac ? t("bm.duplicateMine") : t("bm.duplicate")) +
        '">⧉</button>' +
        '<button data-a="export" title="' +
        esc(t("bm.export")) +
        '">⇩</button>' +
        (own
          ? '<button data-a="delete" class="bmDel' +
            (armDelete === k ? " arm" : "") +
            '" title="' +
            esc(t("bm.delete")) +
            '">' +
            (armDelete === k ? "?" : "✕") +
            "</button>"
          : '<span class="bmLock" title="' + esc(t("bm.locked")) + '">🔒</span>');
    } else {
      acts += '<button data-a="export" title="' + esc(t("bm.export")) + '">⇩</button>';
    }
    html +=
      '<div class="bmRow' +
      (Math.floor(m.cur / 8) === k ? " cur" : "") +
      (fac ? " fac" : "") +
      '" data-bank="' +
      k +
      '"><span class="bmGrip"' +
      (own ? ' title="' + esc(t("bm.dragBank")) + '"' : ' style="visibility:hidden"') +
      '>⋮⋮</span><span class="bmNum">' +
      (k + 1) +
      '</span><span class="bmName"><span class="bmN">' +
      esc(m.name(k)) +
      '</span><small class="' +
      (fac ? "" : "mine") +
      '">' +
      (fac ? t("bm.factory") : m.editable ? t("bm.mine") : "") +
      '</small></span><span class="bmChips">' +
      chips +
      '</span><span class="bmActs">' +
      acts +
      "</span></div>";
  }
  list.innerHTML = html;
  const add = win.querySelector(".bmAdd"),
    imp = win.querySelector(".bmImp");
  add.disabled = imp.disabled = !m.editable || !polyBankOps.canAdd();
  add.hidden = imp.hidden = !m.editable;
  win.querySelector(".bmHint").innerHTML = m.editable ? t("bm.hint") : t("bm.hintMini");
}

/** Opens the window on the MINI ("mono") or the Poli 8 ("poly"). */
export function openBankManager(k) {
  kind = k === "mono" ? "mono" : "poly";
  armDelete = -1;
  win.classList.add("show");
  render();
  win.querySelector(".bmX").focus();
}

function close() {
  win.classList.remove("show");
}

/** Saves bank k of the current instrument in a .json file. */
function exportBank(k) {
  const m = model();
  const programs =
    kind === "poly"
      ? polyBankOps.programs(k)
      : Array.from({ length: 8 }, (_, p) => JSON.parse(JSON.stringify(monoBank.get().slots[k * 8 + p])));
  const data = bankFile(kind === "poly" ? "poly8" : "mini", m.name(k), programs);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download =
    "volante-" +
    (kind === "poly" ? "poli8" : "mini") +
    "-" +
    m
      .name(k)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-") +
    ".json";
  document.body.appendChild(a);
  a.click();
  setTimeout(() => (URL.revokeObjectURL(a.href), a.remove()), 1000);
}

/** Starts the rename of own bank k: the name becomes a text box (Enter saves, Esc cancels). */
function startRename(k) {
  const row = win.querySelector('.bmRow[data-bank="' + k + '"]');
  if (!row || polyBankOps.isFactory(k) || kind !== "poly") return;
  const span = row.querySelector(".bmN");
  const before = span.textContent;
  renaming = true;
  const inp = document.createElement("input");
  inp.className = "bmInput";
  inp.maxLength = 18;
  inp.value = span.textContent;
  inp.setAttribute("aria-label", t("bm.rename"));
  span.replaceWith(inp);
  inp.focus();
  inp.select();
  let done = false;
  const end = (save) => {
    if (done) return;
    done = true;
    renaming = false;
    // the same name as before is not stored: a default name keeps following the language
    if (save && inp.value.trim().toUpperCase() !== before) polyBankOps.rename(k, inp.value);
    render();
  };
  inp.onkeydown = (e) => {
    e.stopPropagation();
    if (e.key === "Enter") end(true);
    if (e.key === "Escape") end(false);
  };
  inp.onblur = () => end(true);
}

function onAction(a, k) {
  if (a !== "delete") armDelete = -1;
  if (a === "rename") return startRename(k);
  if (a === "export") return exportBank(k);
  if (a === "duplicate") {
    const b = polyBankOps.duplicate(k);
    if (b === false) toast(t("msg.ownBanksFull"), 3500);
    else toast(t("fmt.bankAdded", b + 1));
  }
  if (a === "delete") {
    if (armDelete !== k) {
      armDelete = k;
      toast(t("fmt.bankDeleteArm", k + 1, polyBankOps.name(k)), 3000);
      setTimeout(() => {
        if (armDelete === k) {
          armDelete = -1;
          render();
        }
      }, 3000);
    } else {
      armDelete = -1;
      polyBankOps.remove(k);
      toast(t("fmt.bankDeleted", k + 1));
    }
  }
  render();
}

/** Reorders the own banks by dragging their grip ⋮⋮ onto another own bank. */
function wireBankDrag(list) {
  let from = -1,
    over = null;
  const rowAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return el && el.closest ? el.closest(".bmRow:not(.fac)") : null;
  };
  list.addEventListener("pointerdown", (e) => {
    const g = e.target.closest(".bmGrip");
    if (!g || kind !== "poly") return;
    const row = g.closest(".bmRow");
    if (row.classList.contains("fac")) return;
    from = +row.dataset.bank;
    row.classList.add("lift");
    g.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  list.addEventListener("pointermove", (e) => {
    if (from < 0) return;
    const r = rowAt(e.clientX, e.clientY);
    if (r !== over) {
      if (over) over.classList.remove("drop");
      over = r && +r.dataset.bank !== from ? r : null;
      if (over) over.classList.add("drop");
    }
  });
  const end = () => {
    if (from < 0) return;
    const to = over ? +over.dataset.bank : -1;
    if (to >= 0) {
      polyBankOps.move(from, to);
      toast(t("fmt.bankMoved", from + 1, to + 1));
    }
    from = -1;
    over = null;
    render();
  };
  list.addEventListener("pointerup", end);
  list.addEventListener("pointercancel", end);
}

/** At start: builds the window (hidden) and opens it from every [data-bank-manager] button. */
export function init() {
  win = document.createElement("div");
  win.id = "bankMgr";
  win.className = "bmWrap";
  win.innerHTML =
    '<div class="bmBox" role="dialog" aria-modal="true" aria-labelledby="bmTitle"><div class="bmHd"><h2 id="bmTitle">' +
    t("bm.title") +
    '</h2><div class="bmTabs"><button data-k="mono">MINI</button><button data-k="poly">POLI 8</button></div>' +
    '<span class="bmInfo"></span><button class="bmX" aria-label="' +
    t("bm.close") +
    '">✕</button></div><div class="bmList"></div><div class="bmFt"><button class="btn bmAdd">' +
    t("bm.newBank") +
    '</button><button class="btn bmImp">' +
    t("bm.importBank") +
    '</button><input type="file" accept=".json,application/json" hidden><span class="bmHint"></span></div></div>';
  document.body.appendChild(win);
  const list = win.querySelector(".bmList"),
    file = win.querySelector("input[type=file]");

  win.addEventListener("click", (e) => {
    if (e.target === win || e.target.closest(".bmX")) return close();
    const tab = e.target.closest(".bmTabs button");
    if (tab) {
      kind = tab.dataset.k;
      armDelete = -1;
      return render();
    }
    const act = e.target.closest(".bmActs button");
    if (act) return onAction(act.dataset.a, +act.closest(".bmRow").dataset.bank);
    const chip = e.target.closest(".bmChip");
    if (chip) {
      initAudio();
      const i = +chip.dataset.pi;
      if (kind === "poly") loadPolyProgram(i);
      else monoBank.load(i);
      return render();
    }
    if (e.target.closest(".bmAdd")) {
      const b = polyBankOps.add();
      if (b === false) toast(t("msg.ownBanksFull"), 3500);
      else {
        toast(t("fmt.bankAdded", b + 1));
        render();
        list.lastElementChild && list.lastElementChild.scrollIntoView({ block: "nearest" });
        startRename(b);
      }
      return;
    }
    if (e.target.closest(".bmImp")) file.click();
  });
  list.addEventListener("dblclick", (e) => {
    const n = e.target.closest(".bmName");
    if (n) startRename(+n.closest(".bmRow").dataset.bank);
  });
  file.onchange = async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    let b = null;
    try {
      b = readBankFile(JSON.parse(await f.text()), "poly8");
    } catch (_) {}
    if (!b) return toast(t("msg.bankFileBad"), 3500);
    const k = polyBankOps.add(b.name, b.programs);
    if (k === false) return toast(t("msg.ownBanksFull"), 3500);
    toast(t("fmt.bankImported", k + 1, polyBankOps.name(k)));
    render();
  };
  wireBankDrag(list);

  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("[data-bank-manager]");
    if (b) openBankManager(b.dataset.bankManager);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && win.classList.contains("show")) close();
  });
  // after a sound is dragged in the window (storage/program-drag.js) the rows are drawn again
  afterRenderPolyPrograms(render);
  document.addEventListener("pointerup", () => setTimeout(render, 0));
}
