// ------------------------------------------------------------------------------------------------
// BACKUP and IMPORT choosing what: Synth, Poli 8, Drumpad, Bass, LIVE, MIDI, settings, samples.
// ------------------------------------------------------------------------------------------------

import { openSampleDb } from "../instruments/drumpad/samples.js";
import { b64dec, b64enc, flushSaves, idbAll } from "./backup.js";
import { toast } from "../ui/toast.js";

export let vBackup;

/** At start: replaces BACKUP and IMPORTA with a window to choose what to export or import. */
export function init() {
  const GR = [
    ["synth", "Synth · suono, sequencer, banchi mono", ["v3state", "v3monoBanks", "v3giro"]],
    ["poly", "Poli 8 · programmi e banchi", ["v3poly", "v3polyView"]],
    ["pads", "Drumpad · pad e programmi", ["v3pads"]],
    ["bass", "Basso", ["v3bass"]],
    ["fx", "Effetti · R-ECHO e TAMBURO", ["v3fx"]],
    ["live", "LIVE · pannelli e posti", ["v3live", "v3lock", "v3lvShow"]],
    [
      "midi",
      "MIDI · mappature, tastiere, SL 49, tasti e ruote",
      ["v3midi", "v3mpk", "v3kb3", "v3route", "v3slk", "v3slt", "v3tg", "v3wh", "v3flt"],
    ],
    ["set", "Impostazioni · lingua, volume master, posizione finestre", ["v3lang", "v3mv", "v3winpos"]],
  ];
  const OTHER = ["other", "Altro (dati non classificati)"];
  const css = document.createElement("style");
  css.textContent =
    "#bkOv{position:fixed;inset:0;z-index:99999;background:#000b;display:flex;align-items:center;justify-content:center;font-family:Oswald,sans-serif}" +
    "#bkOv .bk{background:#1b1612;border:1px solid #6a5a48;border-radius:10px;padding:20px 24px;min-width:340px;max-width:520px;color:#efe8d8;box-shadow:0 10px 40px #000}" +
    "#bkOv h3{margin:0 0 4px;letter-spacing:.12em;font-size:15px;color:#ffb35a}#bkOv p{margin:0 0 12px;font-size:12px;opacity:.75}" +
    "#bkOv label{display:flex;gap:10px;align-items:center;padding:6px 0;font-size:14px;cursor:pointer}#bkOv label small{opacity:.55;margin-left:auto}" +
    "#bkOv .row{display:flex;gap:8px;margin-top:14px;justify-content:flex-end;flex-wrap:wrap}";
  document.head.appendChild(css);
  async function all() {
    try {
      if (typeof flushSaves === "function") flushSaves();
    } catch (_) {}
    const o = {};
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.indexOf("v3") === 0) o[k] = localStorage.getItem(k);
      }
    } catch (_) {}
    try {
      if (typeof idbAll === "function") {
        const raw = await idbAll();
        for (const k in raw) if (raw[k]) o["idb:" + k] = b64enc(raw[k]);
      }
    } catch (_) {}
    return o;
  }
  function groups(data) {
    const used = new Set();
    const res = [];
    GR.forEach(([id, name, keys]) => {
      const ks = keys.filter((k) => k in data);
      ks.forEach((k) => used.add(k));
      if (ks.length) res.push({ id, name, keys: ks });
    });
    const idbK = Object.keys(data).filter((k) => k.indexOf("idb:") === 0);
    idbK.forEach((k) => used.add(k));
    if (idbK.length) res.push({ id: "idb", name: "Campioni audio · suoni caricati nei pad", keys: idbK });
    const rest = Object.keys(data).filter((k) => !used.has(k));
    if (rest.length) res.push({ id: OTHER[0], name: OTHER[1], keys: rest });
    return res;
  }
  function dlg(title, sub, gs, okLabel, onOk) {
    const ov = document.createElement("div");
    ov.id = "bkOv";
    ov.innerHTML =
      '<div class="bk"><h3></h3><p></p><div class="lst"></div><div class="row"><button class="btn" data-a="all">TUTTO</button><button class="btn" data-a="none">NIENTE</button><button class="btn" data-a="x">ANNULLA</button><button class="btn" data-a="ok"></button></div></div>';
    ov.querySelector("h3").textContent = title;
    ov.querySelector("p").textContent = sub;
    ov.querySelector("[data-a=ok]").textContent = okLabel;
    const l = ov.querySelector(".lst");
    gs.forEach((g, i) => {
      const lb = document.createElement("label");
      lb.innerHTML =
        '<input type="checkbox" checked data-i="' + i + '"><span></span><small>' + g.keys.length + "</small>";
      lb.querySelector("span").textContent = g.name;
      l.appendChild(lb);
    });
    const cb = () => [...ov.querySelectorAll("input")];
    ov.onclick = (e) => {
      const a = e.target.dataset && e.target.dataset.a;
      if (e.target === ov || a === "x") {
        ov.remove();
        return;
      }
      if (a === "all") cb().forEach((c) => (c.checked = true));
      if (a === "none") cb().forEach((c) => (c.checked = false));
      if (a === "ok") {
        const sel = cb()
          .filter((c) => c.checked)
          .map((c) => gs[+c.dataset.i]);
        if (!sel.length) {
          toast("Seleziona almeno una voce", 1800);
          return;
        }
        ov.remove();
        onOk(sel);
      }
    };
    document.body.appendChild(ov);
  }
  async function exportar() {
    const data = await all();
    const gs = groups(data);
    if (!gs.length) {
      toast("Nessuna impostazione da esportare", 2200);
      return;
    }
    dlg("ESPORTA BACKUP", "Scegli cosa salvare nel file.", gs, "ESPORTA", (sel) => {
      const out = {};
      sel.forEach((g) => g.keys.forEach((k) => (out[k] = data[k])));
      const d = new Date(),
        p = (n) => String(n).padStart(2, "0");
      const name =
        "volante-backup-" + d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + ".json";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob(
          [JSON.stringify({ app: "volante3", format: 1, date: d.toISOString(), data: out }, null, 1)],
          { type: "application/json" },
        ),
      );
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(a.href);
      }, 1500);
      toast("Backup esportato: " + name, 3000);
    });
  }
  function importar() {
    const inp = document.createElement("input");
    inp.type = "file";
    inp.accept = ".json,application/json";
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        let j;
        try {
          j = JSON.parse(r.result);
        } catch (_) {
          toast("File non valido", 3000);
          return;
        }
        // accetta sia il formato del backup sia un semplice oggetto chiave/valore (esportato da console)
        let data = j && j.app === "volante3" && j.data ? j.data : j;
        if (j && j.app === "volante" && j.ls) {
          data = Object.assign({}, j.ls);
          Object.keys(j.idb || {}).forEach((k) => {
            data["idb:" + k] = j.idb[k];
          });
        }
        const clean = {};
        if (data && typeof data === "object")
          Object.keys(data).forEach((k) => {
            if ((k.indexOf("v3") === 0 || k.indexOf("idb:") === 0) && typeof data[k] === "string")
              clean[k] = data[k];
          });
        const gs = groups(clean);
        if (!gs.length) {
          toast("Nessuna impostazione di Volante nel file", 3200);
          return;
        }
        dlg(
          "IMPORTA BACKUP",
          "Scegli cosa ripristinare: le voci scelte sostituiscono quelle attuali. L’app si ricarica.",
          gs,
          "IMPORTA",
          async (sel) => {
            try {
              const ls = [],
                ib = [];
              sel.forEach((g) => g.keys.forEach((k) => (k.indexOf("idb:") === 0 ? ib : ls).push(k)));
              ls.forEach((k) => localStorage.setItem(k, clean[k]));
              if (ib.length) {
                const d = await openSampleDb();
                await new Promise((res, rej) => {
                  const tx = d.transaction("s", "readwrite"),
                    st = tx.objectStore("s");
                  ib.forEach((k) => st.put(b64dec(clean[k]), k.slice(4)));
                  tx.oncomplete = res;
                  tx.onerror = () => rej(tx.error);
                });
              }
              // da qui in poi l'app non deve riscrivere i vecchi dati prima del ricaricamento
              const orig = Storage.prototype.setItem;
              Storage.prototype.setItem = function (k, v) {
                if (String(k).indexOf("v3") === 0) return;
                return orig.call(this, k, v);
              };
            } catch (e) {
              console.warn(e);
              toast("Importazione non riuscita: " + ((e && e.message) || e), 5000);
              return;
            }
            toast("Importato. Ricarico…", 1500);
            setTimeout(() => location.reload(), 700);
          },
        );
      };
      r.readAsText(f);
    };
    inp.click();
  }
  vBackup = { exp: exportar, imp: importar };
  const mk = (t, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn";
    b.textContent = t;
    b.onclick = (e) => {
      e.stopPropagation();
      fn();
    };
    return b;
  };
  // dopo l'accensione: pulsante BACKUP accanto a SYNTH · PAD · POLI 8 · BASSO in ogni schermata.
  // Apre una piccola finestra con ESPORTA e IMPORTA (le stesse della schermata iniziale).
  const bkCss = document.createElement("style");
  bkCss.textContent =
    ".bkHead{margin-left:8px;align-self:center;font-size:11px;padding:4px 9px;letter-spacing:.08em}" +
    "#bkMenu{position:fixed;inset:0;z-index:99998;background:#0009;display:flex;align-items:center;justify-content:center;font-family:Oswald,sans-serif}" +
    "#bkMenu .bk{background:#1b1612;border:1px solid #6a5a48;border-radius:10px;padding:18px 22px;color:#efe8d8;box-shadow:0 10px 40px #000;text-align:center}" +
    "#bkMenu h3{margin:0 0 12px;letter-spacing:.12em;font-size:15px;color:#ffb35a}" +
    "#bkMenu .row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}";
  document.head.appendChild(bkCss);
  function backupMenu() {
    if (document.getElementById("bkMenu")) return;
    const ov = document.createElement("div");
    ov.id = "bkMenu";
    ov.innerHTML = '<div class="bk"><h3>BACKUP</h3><div class="row"></div></div>';
    const row = ov.querySelector(".row"),
      close = () => ov.remove();
    row.appendChild(mk("⬇ ESPORTA", () => (close(), exportar())));
    row.appendChild(mk("⬆ IMPORTA", () => (close(), importar())));
    row.appendChild(mk("CHIUDI", close));
    ov.onclick = (e) => {
      if (e.target === ov) close();
    };
    document.body.appendChild(ov);
  }
  ["#toSynth", "#yToSynth", "#bToSynth", "header .navseg"].forEach((sel) => {
    const el = document.querySelector(sel),
      seg = el && (el.classList.contains("seg") ? el : el.closest(".seg"));
    if (!seg || (seg.nextElementSibling && seg.nextElementSibling.classList.contains("bkHead"))) return;
    const b = mk("BACKUP", backupMenu);
    b.classList.add("bkHead");
    seg.insertAdjacentElement("afterend", b);
  });
  // i vecchi pulsanti nel pannello Ritmo del Synth usano anch'essi la scelta di cosa salvare
  const oldExp = document.getElementById("bkExp"),
    oldImp = document.getElementById("bkImp");
  if (oldExp) oldExp.onclick = exportar;
  if (oldImp) oldImp.onclick = importar;
  // pulsanti nel pannello ? e nella schermata iniziale
  let n = 0;
  const t = setInterval(() => {
    n++;
    const c = document.getElementById("kmClose");
    if (c && !document.getElementById("bkxA")) {
      const a = mk("BACKUP", exportar),
        b = mk("IMPORTA", importar);
      a.id = "bkxA";
      b.id = "bkxB";
      c.insertAdjacentElement("beforebegin", b);
      b.insertAdjacentElement("beforebegin", a);
    }
    const st = document.querySelector("#start .lang");
    if (st && !document.getElementById("bkxC")) {
      const w = document.createElement("div");
      w.style.cssText = "display:flex;gap:8px;margin-top:10px;justify-content:center";
      const a = mk("BACKUP", exportar),
        b = mk("IMPORTA", importar);
      a.id = "bkxC";
      w.appendChild(a);
      w.appendChild(b);
      st.insertAdjacentElement("afterend", w);
    }
    if ((document.getElementById("bkxA") && document.getElementById("bkxC")) || n > 100) clearInterval(t);
  }, 300);
}
