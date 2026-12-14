// ------------------------------------------------------------------------------------------------
// Moving and copying programs and banks by dragging them (Synth and Poli 8).
// ------------------------------------------------------------------------------------------------

import { yProgOps } from "../instruments/poly8/programs.js";
import { monoBank } from "../instruments/synth/banks.js";
import { createHook } from "../core/hooks.js";
import { askLearnConfirm } from "../midi/learn.js";
import { learnMode } from "../midi/map.js";
import { toast } from "../ui/toast.js";
import { t } from "../../i18n/index.js";

const dropped = createHook();

/**
 * fn(kind, i, element) is asked first where a dragged program is left (kind "mono" or "poly");
 * it returns true when it took it.
 */
export const interceptProgramDrop = (fn) => dropped.add(fn);

/**
 * At start: lets programs and banks of the Synth and of the Poli 8 be moved or copied by dragging
 * them.
 */
export function init() {
  const css = document.createElement("style");
  css.textContent =
    ".pdghost{position:fixed;z-index:99998;pointer-events:none;background:linear-gradient(#ffb066,#e08a2c);color:#1f0e02;padding:5px 12px;border-radius:6px;font:600 12px Oswald,sans-serif;letter-spacing:.06em;box-shadow:0 4px 14px #000a;white-space:nowrap}" +
    ".pdover{outline:2px dashed #ffb35a;outline-offset:1px}body.pdrag,body.pdrag *{cursor:grabbing!important;user-select:none!important}";
  document.head.appendChild(css);
  const OPS = (k) => (k === "poly" ? yProgOps : monoBank && monoBank.ops);
  const BSEL = ".ybanks button,.yp5bk .btn,.mbk button";
  const slotOf = (e) => (e && e.closest ? e.closest("[data-pk][data-pi]") : null);
  const bankOf = (e) => {
    const b = e && e.closest ? e.closest(BSEL) : null;
    if (!b) return null;
    const kind = b.closest(".mbk") ? "mono" : "poly";
    return { el: b, kind, k: Array.prototype.indexOf.call(b.parentElement.children, b) };
  };
  let d = null,
    sup = 0,
    over = null,
    dwell = null;
  const clr = () => {
    if (over) {
      over.classList.remove("pdover");
      over = null;
    }
    clearTimeout(dwell);
    dwell = null;
  };
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.pointerType === "touch" || (typeof learnMode !== "undefined" && learnMode))
        return;
      const s = slotOf(e.target),
        b = s ? null : bankOf(e.target);
      if (s)
        d = {
          t: "s",
          kind: s.dataset.pk,
          i: +s.dataset.pi,
          x: e.clientX,
          y: e.clientY,
          on: false,
          label: (s.textContent || "").replace(/\s+/g, " ").trim(),
        };
      else if (b)
        d = {
          t: "b",
          kind: b.kind,
          i: b.k,
          x: e.clientX,
          y: e.clientY,
          on: false,
          label: "BANCO " + (b.k + 1),
        };
    },
    true,
  );
  document.addEventListener(
    "pointermove",
    (e) => {
      if (!d) return;
      if (!d.on) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return;
        d.on = true;
        document.body.classList.add("pdrag");
        d.g = document.createElement("div");
        d.g.className = "pdghost";
        document.body.appendChild(d.g);
      }
      d.g.textContent = (e.altKey || d.t === "b" ? "⧉ " : "⇄ ") + d.label;
      d.g.style.left = e.clientX + 14 + "px";
      d.g.style.top = e.clientY + 10 + "px";
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const s = d.t === "s" ? slotOf(el) : null,
        b = bankOf(el);
      let tgt = null;
      if (s && s.dataset.pk === d.kind && +s.dataset.pi !== d.i) tgt = s;
      else if (d.t === "b" && b && b.kind === d.kind && b.k !== d.i) tgt = b.el;
      else if (d.t === "s") tgt = el && el.closest("[data-live-drop]");
      if (tgt !== over) {
        clr();
        over = tgt;
        if (over) over.classList.add("pdover");
      }
      // passando su un tasto banco per un attimo si cambia banco (per scegliere dove lasciare il programma)
      if (d.t === "s" && b && b.kind === d.kind) {
        if (d.dk !== b.k) {
          clearTimeout(dwell);
          dwell = null;
          d.dk = b.k;
          if (d.sw !== b.k) {
            const kk = b.k;
            dwell = setTimeout(() => {
              dwell = null;
              if (!d) return;
              d.sw = kk;
              const o = OPS(d.kind);
              if (o) o.bank(kk);
            }, 450);
          }
        }
      } else if (d.dk != null || dwell) {
        clearTimeout(dwell);
        dwell = null;
        d.dk = null;
      }
    },
    true,
  );
  document.addEventListener(
    "pointerup",
    (e) => {
      if (!d) return;
      const x = d;
      d = null;
      if (!x.on) return;
      document.body.classList.remove("pdrag");
      x.g && x.g.remove();
      sup = performance.now();
      const el = document.elementFromPoint(e.clientX, e.clientY),
        o = OPS(x.kind);
      clr();
      if (x.t === "s" && dropped.handled(x.kind, x.i, el)) return;
      if (!o) return;
      if (x.t === "s") {
        const s = slotOf(el);
        if (!s || s.dataset.pk !== x.kind) return;
        const j = +s.dataset.pi;
        if (j === x.i) return;
        // an operation that refuses (a locked classic) returns false and says why itself
        if (e.altKey) {
          if (o.copy(x.i, j) === false) return;
          toast(t("fmt.programCopied", o.name(x.i), Math.floor(j / 8) + 1 + "·" + ((j % 8) + 1)));
        } else {
          const a = o.name(x.i);
          const r = o.swap(x.i, j);
          if (r === false) return;
          // a classic dragged onto an own slot is copied, not swapped
          if (r === "copied")
            return toast(t("fmt.programCopied", a, Math.floor(j / 8) + 1 + "·" + ((j % 8) + 1)));
          toast(t("fmt.programsSwapped", o.name(x.i), o.name(j)));
        }
      } else {
        const b = bankOf(el);
        if (!b || b.kind !== x.kind || b.k === x.i) return;
        const msg = t("fmt.copyBankAsk", x.i + 1, o.bankName(x.i), b.k + 1, o.bankName(b.k));
        askLearnConfirm(
          msg,
          () => {
            if (o.copyBank(x.i, b.k) === false) return;
            toast(t("fmt.bankCopied", x.i + 1, b.k + 1));
          },
          () => toast(t("live.cancelled")),
        );
      }
    },
    true,
  );
  document.addEventListener(
    "pointercancel",
    () => {
      if (d && d.g) d.g.remove();
      document.body.classList.remove("pdrag");
      clr();
      d = null;
    },
    true,
  );
  // il clic che segue il trascinamento non deve caricare il programma
  document.addEventListener(
    "click",
    (e) => {
      if (performance.now() - sup < 120) {
        e.stopPropagation();
        e.preventDefault();
      }
    },
    true,
  );
}
