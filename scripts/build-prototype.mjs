// ------------------------------------------------------------------------------------------------
// Builds the test page of an effect: one HTML page with its engine inside.
//
//   node scripts/build-prototype.mjs r-echo        (or: npm run prototype:r-echo)
//
// Reads    src/modules/effects/<dir>/prototype/page.html   (with the placeholder <!-- @engine -->)
// and writes src/modules/effects/<dir>/prototype/index.html   (not committed to the repository).
// The engine is bundled as a single script (esbuild, IIFE format) under the global name below.
// ------------------------------------------------------------------------------------------------
import { buildSync } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const EFFECTS = {
  "r-echo": { dir: "echo/r-echo", global: "REcho" },
  "drum-echo": { dir: "echo/drum-echo", global: "DrumEcho" },
  ensemble: { dir: "modulation/ensemble", global: "Ensemble" },
};

const name = process.argv[2];
if (!EFFECTS[name]) {
  console.error("Unknown effect. Choose one of: " + Object.keys(EFFECTS).join(", "));
  process.exit(1);
}
const folder = join(dirname(fileURLToPath(import.meta.url)), "../src/modules/effects", EFFECTS[name].dir);
const engine = buildSync({
  entryPoints: [join(folder, "engine.js")],
  bundle: true, format: "iife", globalName: EFFECTS[name].global, write: false, target: "es2020",
}).outputFiles[0].text;
const page = readFileSync(join(folder, "prototype/page.html"), "utf8");
if (!page.includes("<!-- @engine -->")) throw new Error("missing placeholder <!-- @engine --> in page.html");
writeFileSync(join(folder, "prototype/index.html"), page.replace("<!-- @engine -->", () => engine.replace(/<\/script/gi, "<\\/script")));
console.log(`src/modules/effects/${EFFECTS[name].dir}/prototype/index.html ready`);
