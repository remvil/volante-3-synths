// =============== BACKUP: esporta / importa tutto ===============
// ------------------------------------------------------------------------------------------------
// Prima versione del backup: esporta e importa tutte le impostazioni e i campioni. La scelta di
// cosa salvare è in estensioni/13-backup-scegliendo-cosa.js.
//
// Definisce: flushSaves, b64enc, b64dec, idbAll, backupExport, bkIn.
//
// Usa da altri file:
//   core/01-stato.js: seqSettings, steps, synthParams.
//   core/02-audio.js: masterVolume.
//   core/05-interfaccia.js: $.
//   core/06-drumpad.js: drumPrograms, openSampleDb.
//   core/08-midi.js: midiMap, toast.
//   core/09-poli8.js: polyState.
//   core/11-basso.js: bassState.
// ------------------------------------------------------------------------------------------------
function flushSaves() {
  try {
    localStorage.setItem("v3pads", JSON.stringify(drumPrograms));
    localStorage.setItem("v3poly", JSON.stringify(polyState));
    localStorage.setItem("v3state", JSON.stringify({ P: synthParams, R: seqSettings, steps }));
    localStorage.setItem("v3midi", JSON.stringify(midiMap));
    localStorage.setItem("v3mv", masterVolume);
    localStorage.setItem("v3bass", JSON.stringify(bassState));
  } catch (_) {}
}
const b64enc = (ab) => {
  const u = new Uint8Array(ab);
  let s = "";
  for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
  return btoa(s);
};
const b64dec = (b) => {
  const bin = atob(b),
    u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
};
async function idbAll() {
  const out = {};
  try {
    const d = await openSampleDb();
    await new Promise((res, rej) => {
      const tx = d.transaction("s"),
        rq = tx.objectStore("s").openCursor();
      rq.onsuccess = () => {
        const c = rq.result;
        if (c) {
          out[c.key] = c.value;
          c.continue();
        }
      };
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
  } catch (e) {
    console.warn(e);
  }
  return out;
}
async function backupExport() {
  flushSaves();
  const ls = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith("v3")) ls[k] = localStorage.getItem(k);
  }
  const raw = await idbAll(),
    idbB = {};
  for (const k in raw) if (raw[k]) idbB[k] = b64enc(raw[k]);
  const blob = new Blob(
      [JSON.stringify({ app: "volante", v: 1, date: new Date().toISOString(), ls, idb: idbB })],
      { type: "application/json" },
    ),
    url = URL.createObjectURL(blob);
  const name = "volante-backup-" + new Date().toISOString().slice(0, 10) + ".json",
    info = Object.keys(ls).length + " blocchi di impostazioni, " + Object.keys(idbB).length + " campioni";
  let dl = null;
  try {
    if (window.claude && window.claude.use) dl = await window.claude.use("downloads");
  } catch (_) {}
  if (dl) {
    try {
      await dl.save({ filename: name, data: blob });
      toast("Backup salvato: " + info, 4000);
    } catch (e) {
      toast(
        e && e.code === "declined"
          ? "Backup annullato"
          : "Il backup non si può scaricare da qui: usa il file in Chrome",
        4500,
      );
    }
    return;
  }
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast("Backup scaricato: " + info, 4000);
}
const bkIn = document.createElement("input");
bkIn.type = "file";
bkIn.accept = ".json,application/json";
bkIn.style.display = "none";
document.body.appendChild(bkIn);
bkIn.onchange = async () => {
  const f = bkIn.files[0];
  bkIn.value = "";
  if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    if (!j || j.app !== "volante" || !j.ls) throw new Error("formato");
    const keep = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("v3")) keep.push(k);
    }
    keep.forEach((k) => localStorage.removeItem(k));
    for (const k in j.ls) localStorage.setItem(k, j.ls[k]);
    const d = await openSampleDb();
    await new Promise((res, rej) => {
      const tx = d.transaction("s", "readwrite"),
        st = tx.objectStore("s");
      st.clear();
      for (const k in j.idb || {}) st.put(b64dec(j.idb[k]), k);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    const orig = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k, v) {
      if (String(k).startsWith("v3")) return;
      return orig.call(this, k, v);
    };
    toast("Backup importato: ricarico Volante…", 2000);
    setTimeout(() => location.reload(), 600);
  } catch (e) {
    console.warn(e);
    toast("Questo file non è un backup di Volante", 4000);
  }
};
$("#bkExp").onclick = backupExport;
$("#bkImp").onclick = () => bkIn.click();
