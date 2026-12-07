// ------------------------------------------------------------------------------------------------
// REC: records the final output with an AudioWorklet and saves a WAV file (in the Mac app in
// Music/Volante).
// ------------------------------------------------------------------------------------------------

import { audioCtx, initAudio, limiter, masterVolumeGain } from "./engine.js";
import { polyInit } from "../instruments/poly8/engine.js";
import { toast } from "../ui/toast.js";

export let recNode = null,
  recOn = false,
  recChunks = [],
  recT0 = 0,
  recTimer = null,
  recLen = 0;

export const REC_MAX = 10 * 60;

/** Draws every REC button: off, or the recording time. */
export function renderRecButton() {
  const sec = recOn ? Math.floor((performance.now() - recT0) / 1000) : 0,
    t = Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
  document.querySelectorAll(".recb").forEach((b) => {
    b.classList.toggle("on", recOn);
    b.textContent = recOn ? t : "REC";
    b.setAttribute("aria-label", recOn ? "Ferma la registrazione" : "Registra quello che suona");
  });
  if (recOn && sec >= REC_MAX) recStop();
}

/** Starts recording the final output. */
export async function recStart() {
  initAudio();
  await polyInit();
  if (!recNode) {
    try {
      recNode = new AudioWorkletNode(audioCtx, "volante-rec", {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });
      const z = audioCtx.createGain();
      z.gain.value = 0;
      recNode.connect(z);
      z.connect(audioCtx.destination);
      (limiter || masterVolumeGain).connect(recNode);
      recNode.port.onmessage = (e) => {
        const m = e.data;
        if (m.done) {
          recFinish();
          return;
        }
        recChunks.push(m);
        recLen += m.L.length;
      };
    } catch (e) {
      console.warn(e);
      toast("Il registratore non può partire in questo browser", 4000);
      return;
    }
  }
  recChunks = [];
  recLen = 0;
  recOn = true;
  recT0 = performance.now();
  recNode.port.postMessage({ on: true });
  renderRecButton();
  recTimer = setInterval(renderRecButton, 250);
  toast("Registrazione avviata: tocca di nuovo per fermare (massimo 10 minuti)", 3000);
}

/** Stops the recording; the worklet then sends the last data and recFinish saves. */
export function recStop() {
  if (!recOn) return;
  recOn = false;
  clearInterval(recTimer);
  renderRecButton();
  recNode.port.postMessage({ on: false });
}

/** A 32-bit float stereo WAV file from the recorded chunks. */
export function wavFile(chunks, len, sr) {
  const buf = new ArrayBuffer(44 + len * 4),
    v = new DataView(buf),
    w = (o, s) => {
      for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
    };
  w(0, "RIFF");
  v.setUint32(4, 36 + len * 4, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 2, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 4, true);
  v.setUint16(32, 4, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, len * 4, true);
  let o = 44;
  const q = (x) => {
    x = x < -1 ? -1 : x > 1 ? 1 : x;
    return x < 0 ? x * 32768 : x * 32767;
  };
  for (const c of chunks)
    for (let k = 0; k < c.L.length; k++) {
      v.setInt16(o, q(c.L[k]), true);
      v.setInt16(o + 2, q(c.R[k]), true);
      o += 4;
    }
  return new Uint8Array(buf);
}

export let crcTable = null;

/** CRC-32 of bytes u (for the ZIP). */
export function crc32(u) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < u.length; i++) c = crcTable[(c ^ u[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A ZIP file with one file, name, without compression. */
export function zipOne(name, data) {
  const nm = new TextEncoder().encode(name),
    crc = crc32(data),
    d = new Date(),
    dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
    tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const lh = new DataView(new ArrayBuffer(30));
  lh.setUint32(0, 0x04034b50, true);
  lh.setUint16(4, 20, true);
  lh.setUint16(10, tm, true);
  lh.setUint16(12, dt, true);
  lh.setUint32(14, crc, true);
  lh.setUint32(18, data.length, true);
  lh.setUint32(22, data.length, true);
  lh.setUint16(26, nm.length, true);
  const cd = new DataView(new ArrayBuffer(46));
  cd.setUint32(0, 0x02014b50, true);
  cd.setUint16(4, 20, true);
  cd.setUint16(6, 20, true);
  cd.setUint16(12, tm, true);
  cd.setUint16(14, dt, true);
  cd.setUint32(16, crc, true);
  cd.setUint32(20, data.length, true);
  cd.setUint32(24, data.length, true);
  cd.setUint16(28, nm.length, true);
  const off = 30 + nm.length + data.length,
    cdLen = 46 + nm.length,
    end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, 1, true);
  end.setUint16(10, 1, true);
  end.setUint32(12, cdLen, true);
  end.setUint32(16, off, true);
  return new Blob([lh.buffer, nm, data, cd.buffer, nm, end.buffer]);
}

/** Saves the recording as WAV (in the Mac app in Music/Volante, in the browser as a download). */
export async function recFinish() {
  if (!recLen) {
    toast("Registrazione vuota", 2500);
    return;
  }
  const D = new Date(),
    p2 = (x) => String(x).padStart(2, "0"),
    stamp =
      D.getFullYear() +
      "-" +
      p2(D.getMonth() + 1) +
      "-" +
      p2(D.getDate()) +
      "_" +
      p2(D.getHours()) +
      "-" +
      p2(D.getMinutes()),
    base = "volante-rec-" + stamp,
    secs = (recLen / audioCtx.sampleRate).toFixed(1);
  const wav = wavFile(recChunks, recLen, audioCtx.sampleRate);
  recChunks = [];
  let dl = null;
  try {
    if (window.claude && window.claude.use) dl = await window.claude.use("downloads");
  } catch (_) {}
  if (dl) {
    try {
      await dl.save({ filename: base + ".zip", data: zipOne(base + ".wav", wav) });
      toast("Registrazione salvata (" + secs + " s, WAV dentro uno zip)", 4000);
    } catch (e) {
      toast(
        e && e.code === "declined"
          ? "Download annullato: la registrazione è stata scartata"
          : "Non posso scaricare da qui: usa il file in Chrome",
        4500,
      );
    }
    return;
  }
  const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" })),
    a = document.createElement("a");
  a.href = url;
  a.download = base + ".wav";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  toast("Registrazione scaricata: " + secs + " s, WAV", 4000);
}

/** At start: wires the REC buttons. */
export function init() {
  document.querySelectorAll(".recb").forEach(
    (b) =>
      (b.onclick = () => {
        recOn ? recStop() : recStart();
      }),
  );
}
