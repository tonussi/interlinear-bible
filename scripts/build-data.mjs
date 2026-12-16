// Converts STEPBible TAHOT/TAGNT + TBESH/TBESG (CC BY 4.0, STEPBible.org / Tyndale House)
// into per-chapter JSON (data/chapters/<Book>/<n>.json), a book index (data/books.json)
// and lexicon chunks served to the browser (public/lex/<H12|G09>.json).
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data/raw");
const OUT = join(ROOT, "data");
const LEX_OUT = join(ROOT, "public/lex");

// prettier-ignore
const BOOKS = [
  ["Gen","Genesis"],["Exo","Exodus"],["Lev","Leviticus"],["Num","Numbers"],["Deu","Deuteronomy"],
  ["Jos","Joshua"],["Jdg","Judges"],["Rut","Ruth"],["1Sa","1 Samuel"],["2Sa","2 Samuel"],
  ["1Ki","1 Kings"],["2Ki","2 Kings"],["1Ch","1 Chronicles"],["2Ch","2 Chronicles"],["Ezr","Ezra"],
  ["Neh","Nehemiah"],["Est","Esther"],["Job","Job"],["Psa","Psalms"],["Pro","Proverbs"],
  ["Ecc","Ecclesiastes"],["Sng","Song of Songs"],["Isa","Isaiah"],["Jer","Jeremiah"],["Lam","Lamentations"],
  ["Ezk","Ezekiel"],["Dan","Daniel"],["Hos","Hosea"],["Jol","Joel"],["Amo","Amos"],["Oba","Obadiah"],
  ["Jon","Jonah"],["Mic","Micah"],["Nam","Nahum"],["Hab","Habakkuk"],["Zep","Zephaniah"],["Hag","Haggai"],
  ["Zec","Zechariah"],["Mal","Malachi"],
  ["Mat","Matthew"],["Mrk","Mark"],["Luk","Luke"],["Jhn","John"],["Act","Acts"],["Rom","Romans"],
  ["1Co","1 Corinthians"],["2Co","2 Corinthians"],["Gal","Galatians"],["Eph","Ephesians"],["Php","Philippians"],
  ["Col","Colossians"],["1Th","1 Thessalonians"],["2Th","2 Thessalonians"],["1Ti","1 Timothy"],["2Ti","2 Timothy"],
  ["Tit","Titus"],["Phm","Philemon"],["Heb","Hebrews"],["Jas","James"],["1Pe","1 Peter"],["2Pe","2 Peter"],
  ["1Jn","1 John"],["2Jn","2 John"],["3Jn","3 John"],["Jud","Jude"],["Rev","Revelation"],
];
const BOOK_IDS = new Set(BOOKS.map((b) => b[0]));
const WORD_LINE = /^([1-3]?[A-Za-z]{2,3})\.(\d+)\.(\d+)(?:\([^)]*\))?#(\d+)=([^\t]+)\t/;

/** chapters: Map<book, Map<chapter, Map<verse, Word[]>>> */
const chapters = new Map();
function push(book, ch, vs, word) {
  if (!chapters.has(book)) chapters.set(book, new Map());
  const b = chapters.get(book);
  if (!b.has(ch)) b.set(ch, new Map());
  const c = b.get(ch);
  if (!c.has(vs)) c.set(vs, []);
  c.get(vs).push(word);
}

const mainStrong = (s) => (s.match(/\{([HG]\d+[A-Za-z]?)\}/) || s.match(/([HG]\d+[A-Za-z]?)/) || [])[1] ?? "";

function parseHebrew(file) {
  for (const line of readFileSync(join(RAW, file), "utf8").split("\n")) {
    const m = WORD_LINE.exec(line);
    if (!m || !BOOK_IDS.has(m[1])) continue;
    const type = m[5];
    // L* = Leningrad Codex text, Q* = Qere (read form). Skip ketiv-only / other-manuscript lines.
    if (!/^[LQ]/.test(type)) continue;
    const f = line.split("\t");
    push(m[1], +m[2], +m[3], {
      t: f[1].replace(/[/\\]/g, ""),
      x: f[2].replace(/\//g, "").replace(/\./g, ""),
      g: f[3].replace(/\/\s*/g, " ").trim(),
      s: mainStrong(f[4]),
      m: f[5],
    });
  }
}

function parseGreek(file) {
  for (const line of readFileSync(join(RAW, file), "utf8").split("\n")) {
    const m = WORD_LINE.exec(line);
    if (!m || !BOOK_IDS.has(m[1])) continue;
    // N* = in the Nestle-Aland critical text (NA27/28).
    if (!m[5].startsWith("N")) continue;
    const f = line.split("\t");
    const tm = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(f[1].trim());
    const [sPart, morph = ""] = f[3].split("=");
    const strong = sPart.includes("«") ? sPart.split("«").pop() : sPart;
    push(m[1], +m[2], +m[3], {
      t: tm ? tm[1] : f[1].trim(),
      x: tm ? tm[2] : "",
      g: f[2].trim(),
      s: strong.trim(),
      m: morph.trim(),
    });
  }
}

const cleanDef = (html) =>
  html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

function parseLexicon(file, lex) {
  for (const line of readFileSync(join(RAW, file), "utf8").split("\n")) {
    if (!/^[HG]\d/.test(line)) continue;
    const f = line.split("\t");
    const id = f[1]?.split(/\s/)[0];
    if (!id || lex[id]) continue;
    lex[id] = { l: f[3], x: f[4], p: f[5], g: f[6], d: cleanDef(f[7] ?? "") };
  }
}

// ---- run ----
for (const f of ["TAHOT_Gen-Deu", "TAHOT_Jos-Est", "TAHOT_Job-Sng", "TAHOT_Isa-Mal"]) parseHebrew(`${f}.txt`);
for (const f of ["TAGNT_Mat-Jhn", "TAGNT_Act-Rev"]) parseGreek(`${f}.txt`);

rmSync(join(OUT, "chapters"), { recursive: true, force: true });
const index = [];
let words = 0;
for (const [id, name] of BOOKS) {
  const b = chapters.get(id);
  if (!b) throw new Error(`No data for ${id}`);
  const lang = BOOKS.findIndex((x) => x[0] === id) < 39 ? "he" : "gr";
  const nums = [...b.keys()].sort((a, c) => a - c);
  mkdirSync(join(OUT, "chapters", id), { recursive: true });
  for (const n of nums) {
    const verses = [...b.get(n).entries()].sort((a, c) => a[0] - c[0]).map(([v, w]) => ((words += w.length), { v, w }));
    writeFileSync(join(OUT, "chapters", id, `${n}.json`), JSON.stringify({ book: id, chapter: n, lang, verses }));
  }
  index.push({ id, name, lang, chapters: nums.length });
}
writeFileSync(join(OUT, "books.json"), JSON.stringify(index, null, 1));

const lex = {};
parseLexicon("TBESH.txt", lex);
parseLexicon("TBESG.txt", lex);
rmSync(LEX_OUT, { recursive: true, force: true });
mkdirSync(LEX_OUT, { recursive: true });
const chunks = {};
for (const [id, entry] of Object.entries(lex)) ((chunks[id.slice(0, 3)] ??= {})[id] = entry);
for (const [k, v] of Object.entries(chunks)) writeFileSync(join(LEX_OUT, `${k}.json`), JSON.stringify(v));

console.log(`books ${index.length}, chapters ${index.reduce((a, b) => a + b.chapters, 0)}, words ${words}, lexicon ${Object.keys(lex).length} entries in ${Object.keys(chunks).length} chunks`);
