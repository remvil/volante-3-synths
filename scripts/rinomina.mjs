// Rinomina in sicurezza variabili e funzioni globali in src/js.
//
// Uso:
//   node scripts/rinomina.mjs vecchioNome nuovoNome [altroVecchio altroNuovo ...]
//   node scripts/rinomina.mjs --mappa nomi.json      (oggetto {"vecchio": "nuovo", ...})
//   aggiungi --prova per vedere cosa cambierebbe senza scrivere
//
// Cosa fa:
// - analizza gli ambiti (scope) di ogni file: cambia solo i riferimenti alla
//   variabile globale; una variabile locale con lo stesso nome resta com'è;
// - nelle scritture brevi come { P, R } mette { P: nuovoNome, ... }, così le
//   chiavi dei dati salvati (localStorage, backup) non cambiano (tranne in
//   src/modules/bridge.js, dove il nome pubblicato deve cambiare con il resto);
// - comprende i moduli di src/moduli (import ed export si rinominano insieme);
// - si ferma se il nuovo nome esiste già, o se il vecchio nome compare come
//   window.nome o dentro src/index.html (lì non può cambiarlo da solo).
//
// Dopo una rinomina: npm run build && npm test

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as espree from "espree";
import * as eslintScope from "eslint-scope";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const JS = join(ROOT, "src", "js");

const MODULI = join(ROOT, "src", "moduli");

// tutti i file .js di una cartella e delle sue sottocartelle, in ordine
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith(".js") ? [join(dir, e.name)] : []));
}

export function jsFiles() {
  return [...walk(join(JS, "core")), ...walk(join(JS, "estensioni")), ...walk(MODULI)];
}

const isModule = (f) => f && f.startsWith(MODULI);

function analyze(src, file) {
  const sourceType = isModule(file) ? "module" : "script";
  const ast = espree.parse(src, { ecmaVersion: "latest", range: true, sourceType });
  const sm = eslintScope.analyze(ast, { ecmaVersion: 2022, sourceType });
  // nei moduli le dichiarazioni stanno nell'ambito del modulo, non in quello globale
  const top = sourceType === "module" ? sm.globalScope.childScopes[0] : sm.globalScope;
  return { ast, sm, top };
}

// Tutti i nomi usati in un file, in qualunque ambito, e i riferimenti globali.
function namesIn(src, file) {
  const { sm } = analyze(src, file);
  const names = new Set();
  for (const s of sm.scopes) {
    for (const v of s.variables) names.add(v.name);
    for (const r of s.through) names.add(r.identifier.name);
  }
  return names;
}

export function renameSource(src, map, file) {
  const { ast, sm, top } = analyze(src, file);
  const g = top;
  const targets = new Map(); // inizio -> nodo Identifier
  const add = (id) => map[id.name] && targets.set(id.range[0], id);
  for (const v of g.variables) {
    if (!map[v.name]) continue;
    v.identifiers.forEach(add);
    v.references.forEach((r) => add(r.identifier));
  }
  for (const r of sm.globalScope.through) add(r.identifier);

  // proprietà scritte in forma breve: { P } -> { P: nuovo }
  const shorthand = new Set();
  (function walk(n) {
    if (!n || typeof n.type !== "string") return;
    if (n.type === "Property" && n.shorthand && n.value.type === "Identifier") shorthand.add(n.value.range[0]);
    for (const k in n) {
      const c = n[k];
      if (Array.isArray(c)) c.forEach(walk);
      else if (c && typeof c.type === "string" && k !== "parent") walk(c);
    }
  })(ast);

  let out = src;
  for (const start of [...targets.keys()].sort((a, b) => b - a)) {
    const id = targets.get(start);
    // nel ponte il nome pubblicato deve cambiare insieme al resto: niente { vecchio: nuovo }
    const keepKey = shorthand.has(start) && !String(file || "").endsWith("bridge.js");
    const repl = keepKey ? `${id.name}: ${map[id.name]}` : map[id.name];
    out = out.slice(0, id.range[0]) + repl + out.slice(id.range[1]);
  }
  return { out, count: targets.size };
}

function main() {
  const args = process.argv.slice(2);
  const dry = args.includes("--prova");
  const rest = args.filter((a) => a !== "--prova");
  let map = {};
  if (rest[0] === "--mappa") map = JSON.parse(readFileSync(rest[1], "utf8"));
  else for (let i = 0; i + 1 < rest.length; i += 2) map[rest[i]] = rest[i + 1];
  if (!Object.keys(map).length) {
    console.error("Indica almeno una coppia: vecchioNome nuovoNome");
    process.exit(2);
  }

  const files = jsFiles();
  const sources = Object.fromEntries(files.map((f) => [f, readFileSync(f, "utf8")]));
  const template = readFileSync(join(ROOT, "src", "index.html"), "utf8");
  const used = new Set();
  for (const f of files) namesIn(sources[f], f).forEach((n) => used.add(n));

  const problems = [];
  for (const [from, to] of Object.entries(map)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(to)) problems.push(`"${to}" non è un nome valido`);
    if (used.has(to)) problems.push(`"${to}" è già usato nel codice`);
    const re = new RegExp(`(window|globalThis|self)\\s*\\.\\s*${from.replace(/\$/g, "\\$")}\\b`);
    for (const f of files) if (re.test(sources[f])) problems.push(`"${from}" è usato come window.${from} in ${f}`);
    if (new RegExp(`\\b${from.replace(/\$/g, "\\$")}\\s*\\(`).test(template.replace(/<script[\s\S]*?<\/script>/g, "")))
      problems.push(`"${from}" compare in src/index.html`);
  }
  if (problems.length) {
    console.error("Rinomina annullata:\n- " + problems.join("\n- "));
    process.exit(1);
  }

  let total = 0;
  for (const f of files) {
    const { out, count } = renameSource(sources[f], map, f);
    if (!count) continue;
    total += count;
    console.log(`${String(count).padStart(5)}  ${f.slice(ROOT.length + 1)}`);
    if (!dry) writeFileSync(f, out);
  }
  console.log(`${dry ? "Cambierebbero" : "Cambiati"} ${total} punti.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
