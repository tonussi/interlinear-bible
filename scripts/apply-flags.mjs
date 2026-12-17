// Applies the corrections exported from the app ("Exportar" in the word panel) to data/pt/glosses.json.
//   node scripts/apply-flags.mjs ~/Downloads/interlinear-marcacoes.json
// Flags that carry a suggested translation ("fix") replace the gloss; flags without one are listed so
// they can be corrected by hand. Run `npm run data` afterwards.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const file = join(dirname(fileURLToPath(import.meta.url)), "../data/pt/glosses.json");
const input = process.argv[2];
if (!input) {
  console.error("usage: node scripts/apply-flags.mjs <interlinear-marcacoes.json>");
  process.exit(1);
}
const glosses = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
let applied = 0;
const open = [];
for (const flag of JSON.parse(readFileSync(input, "utf8"))) {
  if (flag.fix) {
    glosses[flag.key] = flag.fix;
    applied++;
  } else open.push(flag);
}
const sorted = Object.fromEntries(Object.entries(glosses).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
writeFileSync(file, JSON.stringify(sorted, null, 1) + "\n");
console.log(`applied ${applied} corrections to ${file}`);
if (open.length) {
  console.log(`${open.length} flags without a suggestion (edit these keys by hand):`);
  for (const f of open) console.log(`  ${f.ref}  ${f.word}  "${f.en}" → "${f.pt ?? "(sem tradução)"}"   key: ${f.key}`);
}
