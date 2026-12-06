// Costruisce il prototipo di ENSEMBLE: una sola pagina HTML con dentro il modulo audio di Volante.
//   npm run prototipo:ensemble        → prototipi/ensemble/index.html (non va nel repository)
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const qui = dirname(fileURLToPath(import.meta.url));
const modulo = buildSync({
  entryPoints: [join(qui, "../../src/moduli/audio/ensemble.js")],
  bundle: true, format: "iife", globalName: "Ensemble", write: false, target: "es2020",
}).outputFiles[0].text;
const pagina = readFileSync(join(qui, "pagina.html"), "utf8");
if (!pagina.includes("<!-- @ensemble -->")) throw new Error("manca il segnaposto <!-- @ensemble --> in pagina.html");
writeFileSync(join(qui, "index.html"), pagina.replace("<!-- @ensemble -->", () => modulo.replace(/<\/script/gi, "<\\/script")));
console.log("prototipi/ensemble/index.html pronto");
