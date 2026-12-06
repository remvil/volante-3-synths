// Costruisce il prototipo di TAMBURO: una sola pagina HTML con dentro il modulo audio di Volante.
//   npm run prototipo:tamburo        → prototipi/tamburo/index.html (non va nel repository)
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const qui = dirname(fileURLToPath(import.meta.url));
const modulo = buildSync({
  entryPoints: [join(qui, "../../src/moduli/audio/tamburo.js")],
  bundle: true, format: "iife", globalName: "Tamburo", write: false, target: "es2020",
}).outputFiles[0].text;
const pagina = readFileSync(join(qui, "pagina.html"), "utf8");
if (!pagina.includes("<!-- @tamburo -->")) throw new Error("manca il segnaposto <!-- @tamburo --> in pagina.html");
writeFileSync(join(qui, "index.html"), pagina.replace("<!-- @tamburo -->", () => modulo.replace(/<\/script/gi, "<\\/script")));
console.log("prototipi/tamburo/index.html pronto");
