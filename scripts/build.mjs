// Build di Volante 3: unisce i file di src/ in un'unica pagina app/index.html.
//
// L'app deve restare un solo file perché Electron e Chrome la aprono come file
// locale (file://), e da lì il browser non permette di caricare altri script o
// file con import o fetch. Per questo il codice si scrive diviso in src/ e
// questo script lo rimette insieme.
//
// Segnaposto riconosciuti in src/index.html:
//   <!-- @css percorso -->            inserisce il contenuto di un file CSS
//   <!-- @raw percorso1 percorso2 --> inserisce uno o più file, uno di seguito all'altro
//
// Uso:
//   npm run build            scrive app/index.html
//   npm run build -- --check controlla che app/index.html sia aggiornato, senza scriverlo

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src");
const OUT = join(ROOT, "app", "index.html");

const read = (rel) => readFileSync(join(SRC, rel), "utf8");

export function build() {
  const template = read("index.html");
  return template.replace(/<!-- @(css|raw) ([^>]+?) -->/g, (_, _kind, paths) =>
    paths.trim().split(/\s+/).map(read).join("")
  );
}

const html = build();
if (process.argv.includes("--check")) {
  const current = readFileSync(OUT, "utf8");
  if (current !== html) {
    console.error("app/index.html non è aggiornato: esegui npm run build");
    process.exit(1);
  }
  console.log("app/index.html è aggiornato");
} else {
  writeFileSync(OUT, html);
  console.log(`app/index.html scritto (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
}
