// ------------------------------------------------------------------------------------------------
// GESTIONE BANCHI: the window that shows every bank of the MINI or the Poli 8 as a row of 8 sounds.
// ------------------------------------------------------------------------------------------------
// Sounds are moved and copied by the drag of storage/program-drag.js (the chips carry data-pk and
// data-pi like the program buttons). Here: open and close, the rows, the order of the own banks
// (grip ⋮⋮), rename, duplicate, delete, add, and a bank saved to a file (the wizard SALVA E CARICA reads them).
// Opened by any button with data-bank-manager="poly" or "mono".

import { polyBankOps, afterRenderPolyPrograms } from "../instruments/poly8/programs.js";
import { openTransferWizard } from "./transfer-wizard.js";
import { bankFile, bankFileName } from "../storage/bank-files.js";
import { loadPolyProgram, polyProgramLabel, polyState } from "../instruments/poly8/engine.js";
import { monoBank } from "../instruments/synth/banks.js";
import { initAudio } from "../audio/engine.js";
import { toast } from "./toast.js";
import { t, tName } from "../../i18n/index.js";

let win = null,
  kind = "poly",
  armDelete = -1,
  renaming = false;

/** Bank operations of the instrument shown. */
const ops = () => (kind === "poly" ? polyBankOps : monoBank.ops);

/** What the window shows of one instrument: banks, names, sounds and what can be changed. */
function model() {
  if (kind === "poly") {
    return {
      count: polyBankOps.count(),
      name: (k) => polyBankOps.name(k),
      isFactory: (k) => polyBankOps.isFactory(k),
      slotName: (i) => (polyBankOps.programs(Math.floor(i / 8))[i % 8] || {}).n,
      cur: polyState.cur,
      own: (k) => !polyBankOps.isFactory(k),
    };
  }
  const mb = monoBank && monoBank.get();
  return {
    count: monoBank.ops.count(),
    name: (k) => monoBank.ops.bankName(k),
    isFactory: () => false,
    slotName: (i) => (monoBank.ops.isEmpty(i) ? "" : mb.slots[i].n),
    cur: mb.cur,
    // the 5 factory banks of the MINI can be changed sound by sound, not renamed or deleted
    own: (k) => k >= 5,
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
      own = m.own(k);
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
    const acts =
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
        : fac
          ? '<span class="bmLock" title="' + esc(t("bm.locked")) + '">🔒</span>'
          : '<span class="bmLock"></span>');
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
      (fac ? t("bm.factory") : own ? t("bm.mine") : "") +
      '</small></span><span class="bmChips">' +
      chips +
      '</span><span class="bmActs">' +
      acts +
      "</span></div>";
  }
  list.innerHTML = html;
  win.querySelector(".bmAdd").disabled = !ops().canAdd();
  win.querySelector(".bmHint").innerHTML = t("bm.hint");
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
      : Array.from({ length: 8 }, (_, p) =>
          monoBank.ops.isEmpty(k * 8 + p)
            ? null
            : JSON.parse(JSON.stringify(monoBank.get().slots[k * 8 + p])),
        );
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
  if (!row || !model().own(k)) return;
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
    if (save && inp.value.trim().toUpperCase() !== before) ops().rename(k, inp.value);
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
    const b = ops().duplicate(k);
    if (b === false) toast(t("msg.ownBanksFull"), 3500);
    else toast(t("fmt.bankAdded", b + 1));
  }
  if (a === "delete") {
    if (armDelete !== k) {
      armDelete = k;
      toast(t("fmt.bankDeleteArm", k + 1, model().name(k)), 3000);
      setTimeout(() => {
        if (armDelete === k) {
          armDelete = -1;
          render();
        }
      }, 3000);
    } else {
      armDelete = -1;
      ops().remove(k);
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
    const row = el && el.closest ? el.closest(".bmRow") : null;
    return row && model().own(+row.dataset.bank) ? row : null;
  };
  list.addEventListener("pointerdown", (e) => {
    const g = e.target.closest(".bmGrip");
    if (!g) return;
    const row = g.closest(".bmRow");
    if (!model().own(+row.dataset.bank)) return;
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
      ops().move(from, to);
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
    t("tw.open") +
    '</button><span class="bmHint"></span></div></div>';
  document.body.appendChild(win);
  const list = win.querySelector(".bmList");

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
      const b = ops().add();
      if (b === false) toast(t("msg.ownBanksFull"), 3500);
      else {
        toast(t("fmt.bankAdded", b + 1));
        render();
        list.lastElementChild && list.lastElementChild.scrollIntoView({ block: "nearest" });
        startRename(b);
      }
      return;
    }
    if (e.target.closest(".bmImp")) openTransferWizard();
  });
  list.addEventListener("dblclick", (e) => {
    const n = e.target.closest(".bmName");
    if (n) startRename(+n.closest(".bmRow").dataset.bank);
  });
  wireBankDrag(list);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && win.classList.contains("show")) close();
  });
  // after a sound is dragged in the window (storage/program-drag.js) the rows are drawn again
  afterRenderPolyPrograms(render);
  document.addEventListener("pointerup", () => setTimeout(render, 0));
}
