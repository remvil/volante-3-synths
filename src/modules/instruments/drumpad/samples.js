// ------------------------------------------------------------------------------------------------
// Pad samples: IndexedDB store, decoding, embedded demo samples, loading the buffers of a program.
// ------------------------------------------------------------------------------------------------

import { audioCtx } from "../../audio/engine.js";
import { renderPad } from "./edit.js";
import { drumPrograms } from "./programs.js";

export let sampleDb = null;

export function openSampleDb() {
  return new Promise((res, rej) => {
    if (sampleDb) return res(sampleDb);
    if (!window.indexedDB) return rej("no-idb");
    const r = indexedDB.open("volante3", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("s");
    r.onsuccess = () => {
      sampleDb = r.result;
      res(sampleDb);
    };
    r.onerror = () => rej(r.error);
  });
}

export const sampleDbOp = (mode, fn) =>
  openSampleDb()
    .then(
      (d) =>
        new Promise((res, rej) => {
          const tx = d.transaction("s", mode),
            rq = fn(tx.objectStore("s"));
          tx.oncomplete = () => res(rq && rq.result);
          tx.onerror = () => rej(tx.error);
        }),
    )
    .catch((e) => {
      console.warn(e);
      return null;
    });

export const sampleDbPut = (k, v) => sampleDbOp("readwrite", (s) => s.put(v, k));

export const sampleDbGet = (k) => sampleDbOp("readonly", (s) => s.get(k));

export const sampleDbDelete = (k) => sampleDbOp("readwrite", (s) => s.delete(k));

// --- buffer ---
export const padBuffers = {},
  demoBufs = [],
  revCache = new WeakMap();

export const padBufferKey = (p, i) => p + "-" + i;

export function getPadBuffer(pi, i, rev) {
  const p = drumPrograms.progs[pi].pads[i],
    b = p.emb
      ? embeddedBuffers[p.emb]
      : p.demo
        ? demoBufs[p.demoIdx != null ? p.demoIdx : i]
        : padBuffers[padBufferKey(pi, i)];
  if (!b || !rev) return b || null;
  let r = revCache.get(b);
  if (!r) {
    r = audioCtx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) {
      const s = b.getChannelData(c),
        d = r.getChannelData(c);
      for (let k = 0, n = s.length; k < n; k++) d[k] = s[n - 1 - k];
    }
    revCache.set(b, r);
  }
  return r;
}

export let embeddedSamples = null;

export const embeddedBuffers = {};

export async function loadEmbeddedSample(k) {
  if (embeddedBuffers[k] || !audioCtx) return;
  try {
    if (!embeddedSamples) embeddedSamples = JSON.parse(document.getElementById("embSamples").textContent);
    const e = embeddedSamples[k];
    if (!e) return;
    const bin = atob(e.b64),
      u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    embeddedBuffers[k] = await audioCtx.decodeAudioData(u.buffer);
  } catch (err) {
    console.warn(err);
  }
}

export async function loadProgramBuffers(pi) {
  if (!audioCtx) return;
  const pads = drumPrograms.progs[pi].pads;
  for (const p of pads) if (p.emb) await loadEmbeddedSample(p.emb);
  for (let i = 0; i < 8; i++) {
    const p = pads[i],
      k = padBufferKey(pi, i);
    if (!p.demo && p.file && !padBuffers[k]) {
      const d = await sampleDbGet(k);
      if (d) {
        try {
          padBuffers[k] = await audioCtx.decodeAudioData(d.slice(0));
        } catch (e) {
          console.warn(e);
        }
      }
    }
  }
  renderPad();
}
