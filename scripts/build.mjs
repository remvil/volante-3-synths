// Build di Volante: unisce i file di src/ in un'unica pagina app/index.html.
//
// L'app deve restare un solo file perché Electron e Chrome la aprono come file
// locale (file://), e da lì il browser non permette di caricare altri script o
// file con import o fetch. Per questo il codice si scrive diviso in src/ e
// questo script lo rimette insieme.
//
// Segnaposto riconosciuti in src/index.html:
//   <!-- @css percorso -->            inserisce il contenuto di un file CSS
//   <!-- @raw percorso1 percorso2 --> inserisce uno o più file, uno di seguito all'altro
//   <!-- @module percorso -->         riunisce un modulo e tutto quello che importa
//                                     (import / export) in un solo script, con esbuild
//
// Uso:
//   npm run build            scrive app/index.html leggibile (con commenti e spazi): per lavorare e cercare errori
//   npm run build:min        scrive app/index.html compatto (senza commenti e spazi): per l'app da distribuire
//   npm run check            controlla che app/index.html leggibile sia aggiornato, senza scriverlo
//
// Nella versione compatta esbuild toglie commenti e spazi e accorcia i nomi.
// Tutto il codice dell'app è un unico gruppo di moduli (src/modules/main.js),
// quindi può accorciare anche i nomi che i moduli si scambiano. Dalla console e
// dai test si arriva all'app solo con window.volante (src/modules/console.js).

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { buildSync, transformSync } from "esbuild";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "app", "index.html");

const read = (rel) => readFileSync(join(SRC, rel), "utf8");

function minify(code, loader) {
  return transformSync(code, {
    loader,
    minifyWhitespace: true,
    minifySyntax: true,
    minifyIdentifiers: true,
    target: "chrome120",
    charset: "utf8",
    legalComments: "none",
  }).code;
}

function bundle(entry, min) {
  const out = buildSync({
    entryPoints: [join(SRC, entry)],
    bundle: true,
    format: "iife",
    write: false,
    target: "chrome120",
    charset: "utf8",
    legalComments: "none",
    minify: min,
  });
  return "\n" + out.outputFiles[0].text;
}

export function build({ min = false } = {}) {
  const template = read("index.html");
  return template.replace(/<!-- @(css|raw|module) ([^>]+?) -->/g, (_, kind, paths) => {
    if (kind === "module") return bundle(paths.trim(), min);
    const files = paths.trim().split(/\s+/);
    const code = files.map(read).join("");
    if (!min) return code;
    if (files.every((f) => f.endsWith(".js"))) return minify(code, "js");
    if (files.every((f) => f.endsWith(".css")) && !files.includes("css/caratteri.css")) return minify(code, "css");
    return code; // campioni (JSON) e caratteri incorporati restano come sono
  });
}

// Motion tracking: MediaPipe Hands cannot live inside the page (16 MB of model and wasm), so its
// files go next to it, in app/lib/hands/ (not in the repository).
const HANDS_FILES = [
  "hands.js",
  "hands.binarypb",
  "hand_landmark_full.tflite",
  "hands_solution_packed_assets.data",
  "hands_solution_packed_assets_loader.js",
  "hands_solution_simd_wasm_bin.js",
  "hands_solution_simd_wasm_bin.wasm",
];

function copyHandsLibrary() {
  const to = join(ROOT, "app", "lib", "hands");
  mkdirSync(to, { recursive: true });
  for (const f of HANDS_FILES) copyFileSync(join(ROOT, "node_modules", "@mediapipe", "hands", f), join(to, f));
}

const min = process.argv.includes("--min");
const html = build({ min });
if (process.argv.includes("--check")) {
  const current = readFileSync(OUT, "utf8");
  if (current !== html) {
    console.error("app/index.html non è aggiornato: esegui npm run build");
    process.exit(1);
  }
  console.log("app/index.html è aggiornato");
} else {
  writeFileSync(OUT, html);
  copyHandsLibrary();
  const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
  console.log(`app/index.html scritto, versione ${min ? "compatta" : "leggibile"} (${kb} KB)`);
}
