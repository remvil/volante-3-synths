// Costruisce il prototipo di R-ECHO: una sola pagina HTML con dentro il modulo audio di Volante.
//   npm run prototipo:r-echo        → prototipi/r-echo/index.html (non va nel repository)
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const qui = dirname(fileURLToPath(import.meta.url));
const modulo = buildSync({
  entryPoints: [join(qui, "../../src/moduli/audio/r-echo.js")],
  bundle: true, format: "iife", globalName: "REcho", write: false, target: "es2020",
}).outputFiles[0].text;
const pagina = readFileSync(join(qui, "pagina.html"), "utf8");
if (!pagina.includes("<!-- @r-echo -->")) throw new Error("manca il segnaposto <!-- @r-echo --> in pagina.html");
writeFileSync(join(qui, "index.html"), pagina.replace("<!-- @r-echo -->", () => modulo.replace(/<\/script/gi, "<\\/script")));
console.log("prototipi/r-echo/index.html pronto");
