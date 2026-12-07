import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
// Calcola, per ogni file di src/js, cosa definisce, cosa usa dagli altri e cosa cambia.
// Scrive il risultato in dipendenze.json, che usa intestazioni.py.
const repo = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const { jsFiles } = await import(repo + "/scripts/rinomina.mjs");
const espree = await import(repo + "/node_modules/espree/dist/espree.cjs");
const eslintScope = await import(repo + "/node_modules/eslint-scope/dist/eslint-scope.cjs");
const BUILTIN = new Set(Object.getOwnPropertyNames(globalThis).concat(["window","document","navigator","localStorage","innerWidth","innerHeight","matchMedia","requestAnimationFrame","cancelAnimationFrame","devicePixelRatio","performance","indexedDB","AudioContext","webkitAudioContext","OfflineAudioContext","AudioWorkletNode","Blob","URL","FileReader","alert","confirm","prompt","location","getComputedStyle","addEventListener","removeEventListener","MutationObserver","ResizeObserver","HTMLElement","Event","CustomEvent","KeyboardEvent","PointerEvent","Image","Audio","File","MediaRecorder","speechSynthesis","Notification","history","screen","scrollTo","print","open","close","atob","btoa","fetch","crypto","DOMParser","XMLSerializer","Element","Node","NodeList","CSS","visualViewport","IntersectionObserver","structuredClone","queueMicrotask","setTimeout","clearTimeout","setInterval","clearInterval","console","TextEncoder","TextDecoder","WeakRef","AbortController","Option","navigation","self","globalThis","electronAPI","require","module","process"]));
const info = {};
const declaredBy = {};
for (const f of jsFiles()) {
  const src = readFileSync(f, "utf8");
  const sourceType = f.includes("/src/modules/") ? "module" : "script";
  const ast = espree.parse(src, { ecmaVersion: "latest", range: true, sourceType });
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType });
  // nei moduli le dichiarazioni stanno nell'ambito del modulo; quello che il ponte pubblica
  // su globalThis vale come definito dal modulo che lo esporta
  const g = sourceType === "module" ? sm.globalScope.childScopes[0] : sm.globalScope;
  const decl = g.variables.filter((v) => v.defs.length).map((v) => v.name);
  decl.forEach((n) => (declaredBy[n] ||= f));
  const used = new Set(), written = new Set();
  const scan = (refs) => refs.forEach((r) => { const n = r.identifier.name; if (decl.includes(n) || BUILTIN.has(n)) return; used.add(n); if (r.isWrite()) written.add(n); });
  scan(sm.globalScope.through);
  info[f] = { decl, used: [...used], written: [...written] };
}
const short = (f) => (f.includes("/src/js/") ? f.split("/src/js/")[1] : "../" + f.split("/src/")[1]);
const out = {};
for (const [f, i] of Object.entries(info)) {
  const from = {};
  for (const n of i.used) { const d = declaredBy[n]; if (!d) continue; (from[short(d)] ||= []).push(n); }
  out[short(f)] = { definisce: i.decl, usa: from, modifica: i.written.filter((n) => declaredBy[n]).sort(), sconosciuti: i.used.filter((n) => !declaredBy[n]) };
}
writeFileSync(join(dirname(fileURLToPath(import.meta.url)), "dipendenze.json"), JSON.stringify(out, null, 1));
for (const [f, o] of Object.entries(out)) console.log(f, "| def", o.definisce.length, "| usa", Object.values(o.usa).flat().length, "| modifica:", o.modifica.join(","), o.sconosciuti.length ? "| ??" + o.sconosciuti.join(",") : "");
