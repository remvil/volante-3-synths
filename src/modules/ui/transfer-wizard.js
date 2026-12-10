// ------------------------------------------------------------------------------------------------
// SALVA E CARICA: the guided import and export of banks and programs, for the MINI and the Poli 8.
// Steps: 1 what (IMPORTA / ESPORTA) · 2 instrument · 3 content · 4 confirm.
// The file is read by storage/bank-files.js; the changes go through the bank operations of each
// instrument (poli8/programs.js polyBankOps, synth/banks.js monoBank.ops.put).
// ------------------------------------------------------------------------------------------------

import { bankFile, bankFileName, readBankFile, splitIntoBanks } from "../storage/bank-files.js";
import { polyBankOps } from "../instruments/poly8/programs.js";
import { monoBank } from "../instruments/synth/banks.js";
import { t, tName } from "../../i18n/index.js";
import { toast } from "./toast.js";

let wiz = null,
  st = freshState();

function freshState() {
  return {
    step: 1,
    op: null, // "import" | "export"
    inst: null, // "poly8" | "mini"
    file: null, // { name, programs } read from the file (import)
    rows: [], // import: [{ name, programs }]
    rowFull: new Set(), // import: rows taken whole
    sel: new Set(), // import: "row:index" selected; export: absolute program index
    target: 0, // import into the MINI: bank 1–5 (0-based)
    error: "",
  };
}

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** Name of a program of the instrument (or "—"). */
function nameOf(inst, i) {
  if (inst === "poly8") {
    const p = polyBankOps.programs(Math.floor(i / 8))[i % 8];
    return p ? p.n : "";
  }
  const s = monoBank.get().slots[i];
  return s ? s.n : "";
}

/** Banks of an instrument for the export list: [{ name, first, count }]. */
function bankList(inst) {
  const n = inst === "poly8" ? polyBankOps.count() : 5;
  return Array.from({ length: n }, (_, k) => ({
    name: inst === "poly8" ? polyBankOps.name(k) : monoBank.ops.bankName(k),
    first: k * 8,
  }));
}

function render() {
  if (!wiz) return;
  const body = wiz.querySelector(".twBody");
  const foot = wiz.querySelector(".twFt");
  wiz.querySelector(".twSteps").innerHTML = [1, 2, 3, 4]
    .map((n) => '<span class="' + (n === st.step ? "on" : "") + '">' + n + "</span>")
    .join("");
  if (st.step === 1) body.innerHTML = renderWhat();
  if (st.step === 2) body.innerHTML = renderInstrument();
  if (st.step === 3) body.innerHTML = st.op === "import" ? renderImport() : renderExport();
  if (st.step === 4) body.innerHTML = renderConfirm();
  const next = canNext();
  foot.innerHTML =
    (st.step > 1 ? '<button class="btn" data-a="back">' + t("tw.back") + "</button>" : "") +
    (st.step < 4
      ? '<button class="btn pri" data-a="next"' + (next ? "" : " disabled") + ">" + t("tw.next") + "</button>"
      : '<button class="btn pri" data-a="go">' +
        t(st.op === "import" ? "tw.doImport" : "tw.doExport") +
        "</button>") +
    '<span class="twSum">' +
    summary() +
    "</span>";
  wiz.querySelector(".twErr").textContent = st.error;
}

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

function renderInstrument() {
  const seg = (v, label) =>
    '<button class="twSeg' + (st.inst === v ? " on" : "") + '" data-inst="' + v + '">' + label + "</button>";
  return (
    '<div class="twLab">' +
    t("tw.instrumentQ") +
    '</div><div class="twSegs">' +
    seg("mini", "MINI") +
    seg("poly8", "POLI 8") +
    "</div>"
  );
}

function renderImport() {
  if (!st.file) {
    return (
      '<div class="twDrop" data-a="pick"><b>' +
      t("tw.dropHere") +
      "</b><small>" +
      t("tw.dropHelp") +
      "</small></div>"
    );
  }
  const rows = st.rows
    .map((row, r) => {
      const full = st.rowFull.has(r);
      const chips = row.programs
        .map((p, j) => {
          const on = st.sel.has(r + ":" + j);
          return (
            '<button class="twChip' +
            (on ? " on" : "") +
            (p ? "" : " empty") +
            '" data-r="' +
            r +
            '" data-j="' +
            j +
            '"' +
            (p ? "" : " disabled") +
            "><i></i><b>" +
            (p ? esc(tName(p.n)) : "—") +
            "</b></button>"
          );
        })
        .join("");
      return (
        '<div class="twRow' +
        (row.programs.some((p, j) => st.sel.has(r + ":" + j)) ? "" : " off") +
        '"><button class="twCb' +
        (full ? " full" : "") +
        '" data-r="' +
        r +
        '" data-all="1"></button>' +
        '<div class="twRowName"><b>' +
        esc(row.name) +
        "</b><small>" +
        t("tw.rowHelp") +
        '</small></div><div class="twChips">' +
        chips +
        "</div></div>"
      );
    })
    .join("");
  const mini =
    st.inst === "mini"
      ? '<div class="twTarget">' +
        t("tw.targetMini") +
        " " +
        [0, 1, 2, 3, 4]
          .map(
            (k) =>
              '<button class="twSeg' +
              (st.target === k ? " on" : "") +
              '" data-target="' +
              k +
              '">' +
              (k + 1) +
              "</button>",
          )
          .join("") +
        "<small>" +
        t("tw.miniOverwrite") +
        "</small></div>"
      : "";
  return (
    '<div class="twFile">' +
    t("tw.fileRead", esc(st.file.name), st.rows.length, st.file.programs.filter(Boolean).length) +
    ' <button class="twLink" data-a="pick">' +
    t("tw.changeFile") +
    "</button></div>" +
    '<div class="twLab">' +
    t("tw.pickQ") +
    "</div>" +
    rows +
    mini
  );
}

function renderExport() {
  const banks = bankList(st.inst);
  const rows = banks
    .map((b, k) => {
      const progs = Array.from({ length: 8 }, (_, j) => b.first + j);
      const full =
        progs.filter((i) => nameOf(st.inst, i)).every((i) => st.sel.has(i)) &&
        progs.some((i) => nameOf(st.inst, i));
      const chips = progs
        .map((i) => {
          const n = nameOf(st.inst, i);
          return (
            '<button class="twChip' +
            (st.sel.has(i) ? " on" : "") +
            (n ? "" : " empty") +
            '" data-i="' +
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
        '<div class="twRow"><button class="twCb' +
        (full ? " full" : "") +
        '" data-bk="' +
        k +
        '"></button>' +
        '<div class="twRowName"><b>' +
        esc(b.name) +
        '</b></div><div class="twChips">' +
        chips +
        "</div></div>"
      );
    })
    .join("");
  return '<div class="twLab">' + t("tw.exportPickQ") + "</div>" + rows;
}

function renderConfirm() {
  const lines = summaryLines();
  return (
    '<div class="twLab">' +
    t("tw.confirmQ") +
    "</div>" +
    lines.map((l) => '<div class="twLine">' + l + "</div>").join("")
  );
}

/** Import: the items chosen, in order: { row, full, items }. */
function importPlan() {
  const plan = [];
  st.rows.forEach((row, r) => {
    if (st.rowFull.has(r)) {
      plan.push({ full: true, name: row.name, programs: row.programs.map((p) => (p ? p : null)) });
      return;
    }
    const items = row.programs.filter((p, j) => p && st.sel.has(r + ":" + j));
    if (items.length) plan.push({ full: false, items });
  });
  return plan;
}

function summaryLines() {
  if (st.op === "import") {
    const plan = importPlan();
    const banks = plan.filter((p) => p.full).length;
    const loose = plan.filter((p) => !p.full).reduce((n, p) => n + p.items.length, 0);
    if (st.inst === "poly8") {
      return [t("tw.sumBanks", banks), t("tw.sumLoose", loose), t("tw.sumPlaceFree")];
    }
    const n = plan.reduce((m, p) => m + (p.full ? p.programs.filter(Boolean).length : p.items.length), 0);
    return [t("tw.sumMini", n, st.target + 1)];
  }
  const sel = [...st.sel].sort((a, b) => a - b);
  return [t("tw.sumExport", sel.length, st.inst === "poly8" ? "Poli 8" : "MINI")];
}

function summary() {
  if (st.step === 3 && st.op === "import" && st.file) {
    return (
      "<b>" +
      importPlan().reduce((n, p) => n + (p.full ? p.programs.filter(Boolean).length : p.items.length), 0) +
      "</b> " +
      t("tw.soundsToImport")
    );
  }
  if (st.step === 3 && st.op === "export") return "<b>" + st.sel.size + "</b> " + t("tw.soundsToExport");
  return "";
}

function canNext() {
  if (st.step === 1) return !!st.op;
  if (st.step === 2) return !!st.inst;
  if (st.step === 3) {
    if (st.op === "import") return !!st.file && st.sel.size > 0;
    return st.sel.size > 0;
  }
  return true;
}

function pickFile() {
  const input = wiz.querySelector("input[type=file]");
  input.onchange = async () => {
    const f = input.files[0];
    input.value = "";
    if (!f) return;
    let data = null;
    try {
      data = JSON.parse(await f.text());
    } catch (_) {}
    const r = readBankFile(data, st.inst);
    if (!r) {
      st.error = t(
        data && readBankFile(data) ? "tw.wrongInstrument" : "tw.notBankFile",
        st.inst === "poly8" ? "Poli 8" : "MINI",
      );
      return render();
    }
    st.file = { name: f.name.replace(/\.json$/i, ""), programs: r.programs };
    st.rows = splitIntoBanks(r.name || st.file.name, r.programs);
    st.rowFull = new Set();
    st.sel = new Set();
    st.error = "";
    render();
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

/** Applies the import (step 4). Returns true when it was done. */
function applyImport() {
  const plan = importPlan();
  if (st.inst === "poly8") {
    const loose = [];
    for (const p of plan) {
      if (p.full) {
        if (!polyBankOps.add(p.name, p.programs)) return fail(t("msg.ownBanksFull"));
      } else loose.push(...p.items);
    }
    if (loose.length && !polyBankOps.place(loose)) return fail(t("msg.ownBanksFull"));
    toast(t("tw.done"));
    return true;
  }
  const items = [];
  plan.forEach((p) => (p.full ? items.push(...p.programs.filter(Boolean)) : items.push(...p.items)));
  if (items.length > 8) toast(t("tw.miniTruncated"), 4000);
  items.slice(0, 8).forEach((slot, j) => monoBank.ops.put(st.target * 8 + j, slot));
  toast(t("tw.done"));
  return true;
}

function fail(msg) {
  st.error = msg;
  render();
  return false;
}

function applyExport() {
  const sel = [...st.sel].sort((a, b) => a - b);
  const programs = sel.map((i) =>
    st.inst === "poly8"
      ? polyBankOps.programs(Math.floor(i / 8))[i % 8]
      : JSON.parse(JSON.stringify(monoBank.get().slots[i])),
  );
  // one whole bank selected: the file is named after it
  const banks = bankList(st.inst);
  const whole = banks.find((b) => {
    const idx = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => b.first + j).filter((i) => nameOf(st.inst, i));
    return idx.length && idx.every((i) => st.sel.has(i)) && idx.length === sel.length;
  });
  const name = whole ? whole.name : t("tw.selectionName");
  download(bankFileName(st.inst, name), bankFile(st.inst, name, programs));
  toast(t("tw.exported"));
}

function go() {
  const ok = st.op === "import" ? applyImport() : (applyExport(), true);
  if (ok) close();
}

export function openTransferWizard(inst = null) {
  st = freshState();
  if (inst) st.inst = inst;
  wiz.classList.add("show");
  render();
  wiz.querySelector(".twX").focus();
}

function close() {
  wiz.classList.remove("show");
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
    '<div class="twBody"></div><div class="twErr"></div><div class="twFt"></div><input type="file" accept=".json,application/json" hidden></div>';
  document.body.appendChild(wiz);
  wiz.addEventListener("click", (e) => {
    if (e.target === wiz || e.target.closest(".twX")) return close();
    const card = e.target.closest(".twCard");
    if (card) {
      st.op = card.dataset.op;
      st.error = "";
      return render();
    }
    const seg = e.target.closest("[data-inst]");
    if (seg) {
      st.inst = seg.dataset.inst;
      st.error = "";
      return render();
    }
    const tgt = e.target.closest("[data-target]");
    if (tgt) {
      st.target = +tgt.dataset.target;
      return render();
    }
    const a = e.target.closest("[data-a]");
    if (a) {
      if (a.dataset.a === "pick") return pickFile();
      if (a.dataset.a === "back") {
        st.step = Math.max(1, st.step - 1);
        st.error = "";
        return render();
      }
      if (a.dataset.a === "next" && canNext()) {
        st.step += 1;
        st.error = "";
        return render();
      }
      if (a.dataset.a === "go") return go();
    }
    const chip = e.target.closest(".twChip");
    if (chip && !chip.disabled) {
      if (st.op === "import") {
        const k = chip.dataset.r + ":" + chip.dataset.j;
        st.sel.has(k) ? st.sel.delete(k) : st.sel.add(k);
        st.rowFull.delete(+chip.dataset.r);
      } else {
        const i = +chip.dataset.i;
        st.sel.has(i) ? st.sel.delete(i) : st.sel.add(i);
      }
      return render();
    }
    const cb = e.target.closest(".twCb");
    if (cb) {
      if (st.op === "import") {
        const r = +cb.dataset.r,
          row = st.rows[r];
        const was = st.rowFull.has(r);
        row.programs.forEach((p, j) => {
          const k = r + ":" + j;
          if (was) st.sel.delete(k);
          else if (p) st.sel.add(k);
        });
        was ? st.rowFull.delete(r) : st.rowFull.add(r);
      } else {
        const b = bankList(st.inst)[+cb.dataset.bk];
        const idx = Array.from({ length: 8 }, (_, j) => b.first + j).filter((i) => nameOf(st.inst, i));
        const all = idx.every((i) => st.sel.has(i));
        idx.forEach((i) => (all ? st.sel.delete(i) : st.sel.add(i)));
      }
      return render();
    }
  });
  wiz.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && wiz.classList.contains("show")) close();
  });
}
