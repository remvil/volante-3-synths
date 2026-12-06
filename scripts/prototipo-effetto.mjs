// ------------------------------------------------------------------------------------------------
// Costruisce la pagina di prova di un effetto: una sola pagina HTML con dentro il suo motore.
//
//   node scripts/prototipo-effetto.mjs r-echo        (oppure: npm run prototipo:r-echo)
//
// Legge  src/moduli/effetti/<nome>/prototipo/pagina.html  (con il segnaposto <!-- @motore -->)
// e scrive src/moduli/effetti/<nome>/prototipo/index.html  (non va nel repository).
// Il motore entra come script unico (esbuild, formato IIFE) con il nome globale scritto qui sotto.
// ------------------------------------------------------------------------------------------------
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const NOMI_GLOBALI = { "r-echo": "REcho", ensemble: "Ensemble", tamburo: "Tamburo" };

const nome = process.argv[2];
if (!NOMI_GLOBALI[nome]) {
  console.error("Effetto sconosciuto. Uno tra: " + Object.keys(NOMI_GLOBALI).join(", "));
  process.exit(1);
}
const cartella = join(dirname(fileURLToPath(import.meta.url)), "../src/moduli/effetti", nome);
const motore = buildSync({
  entryPoints: [join(cartella, "motore.js")],
  bundle: true, format: "iife", globalName: NOMI_GLOBALI[nome], write: false, target: "es2020",
}).outputFiles[0].text;
const pagina = readFileSync(join(cartella, "prototipo/pagina.html"), "utf8");
if (!pagina.includes("<!-- @motore -->")) throw new Error("manca il segnaposto <!-- @motore --> in pagina.html");
writeFileSync(join(cartella, "prototipo/index.html"), pagina.replace("<!-- @motore -->", () => motore.replace(/<\/script/gi, "<\\/script")));
console.log(`src/moduli/effetti/${nome}/prototipo/index.html pronto`);
