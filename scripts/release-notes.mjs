// Prints the CHANGELOG.md section of a version: the notes of its GitHub release.
import { readFileSync } from "node:fs";

const version = process.argv[2];
const lines = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8").split("\n");
const isHeading = (line) => line.startsWith("## ");
const start = lines.findIndex((line) => isHeading(line) && line.split(" ")[1] === "V" + version);
if (start < 0) {
  console.error("CHANGELOG.md has no section for version " + version);
  process.exit(1);
}
const end = lines.findIndex((line, i) => i > start && isHeading(line));
console.log(
  lines
    .slice(start + 1, end < 0 ? undefined : end)
    .join("\n")
    .trim(),
);
