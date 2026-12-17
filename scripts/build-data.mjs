// Converts STEPBible TAHOT/TAGNT + TBESH/TBESG (CC BY 4.0, STEPBible.org / Tyndale House)
// into per-chapter JSON (data/chapters/<Book>/<n>.json), a book index (data/books.json)
// and lexicon chunks served to the browser (public/lex/<H12|G09>.json).
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { glossKey } from "./lib/gloss-key.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const RAW = join(ROOT, "data/raw");
const OUT = join(ROOT, "data");
const LEX_OUT = join(ROOT, "public/lex");

// prettier-ignore
// [STEPBible id, English name, Portuguese name]. Order matches the Bíblia Livre VPL file.
const BOOKS = [
  ["Gen","Genesis","Gênesis"],["Exo","Exodus","Êxodo"],["Lev","Leviticus","Levítico"],["Num","Numbers","Números"],
  ["Deu","Deuteronomy","Deuteronômio"],["Jos","Joshua","Josué"],["Jdg","Judges","Juízes"],["Rut","Ruth","Rute"],
  ["1Sa","1 Samuel","1 Samuel"],["2Sa","2 Samuel","2 Samuel"],["1Ki","1 Kings","1 Reis"],["2Ki","2 Kings","2 Reis"],
  ["1Ch","1 Chronicles","1 Crônicas"],["2Ch","2 Chronicles","2 Crônicas"],["Ezr","Ezra","Esdras"],
  ["Neh","Nehemiah","Neemias"],["Est","Esther","Ester"],["Job","Job","Jó"],["Psa","Psalms","Salmos"],
  ["Pro","Proverbs","Provérbios"],["Ecc","Ecclesiastes","Eclesiastes"],["Sng","Song of Songs","Cânticos"],
  ["Isa","Isaiah","Isaías"],["Jer","Jeremiah","Jeremias"],["Lam","Lamentations","Lamentações"],
  ["Ezk","Ezekiel","Ezequiel"],["Dan","Daniel","Daniel"],["Hos","Hosea","Oseias"],["Jol","Joel","Joel"],
  ["Amo","Amos","Amós"],["Oba","Obadiah","Obadias"],["Jon","Jonah","Jonas"],["Mic","Micah","Miqueias"],
  ["Nam","Nahum","Naum"],["Hab","Habakkuk","Habacuque"],["Zep","Zephaniah","Sofonias"],["Hag","Haggai","Ageu"],
  ["Zec","Zechariah","Zacarias"],["Mal","Malachi","Malaquias"],
  ["Mat","Matthew","Mateus"],["Mrk","Mark","Marcos"],["Luk","Luke","Lucas"],["Jhn","John","João"],
  ["Act","Acts","Atos"],["Rom","Romans","Romanos"],["1Co","1 Corinthians","1 Coríntios"],
  ["2Co","2 Corinthians","2 Coríntios"],["Gal","Galatians","Gálatas"],["Eph","Ephesians","Efésios"],
  ["Php","Philippians","Filipenses"],["Col","Colossians","Colossenses"],["1Th","1 Thessalonians","1 Tessalonicenses"],
  ["2Th","2 Thessalonians","2 Tessalonicenses"],["1Ti","1 Timothy","1 Timóteo"],["2Ti","2 Timothy","2 Timóteo"],
  ["Tit","Titus","Tito"],["Phm","Philemon","Filemom"],["Heb","Hebrews","Hebreus"],["Jas","James","Tiago"],
  ["1Pe","1 Peter","1 Pedro"],["2Pe","2 Peter","2 Pedro"],["1Jn","1 John","1 João"],["2Jn","2 John","2 João"],
  ["3Jn","3 John","3 João"],["Jud","Jude","Judas"],["Rev","Revelation","Apocalipse"],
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

/** Bíblia Livre (CC BY 3.0 BR) verse-per-line file: "GEN 1:1 text". Books come in canonical order. */
function parsePortuguese(file) {
  const verses = new Map();
  const codes = [];
  for (const line of readFileSync(join(RAW, file), "utf8").split("\n")) {
    const m = /^(\S+) (\d+):(\d+) (.*)$/.exec(line.trim());
    if (!m) continue;
    if (codes.at(-1) !== m[1]) codes.push(m[1]);
    verses.set(`${BOOKS[codes.length - 1][0]}.${m[2]}.${m[3]}`, m[4].trim());
  }
  if (codes.length !== BOOKS.length) throw new Error(`Bíblia Livre: expected ${BOOKS.length} books, got ${codes.length}`);
  return verses;
}

const readJson = (file) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {});

// ---- run ----
for (const f of ["TAHOT_Gen-Deu", "TAHOT_Jos-Est", "TAHOT_Job-Sng", "TAHOT_Isa-Mal"]) parseHebrew(`${f}.txt`);
for (const f of ["TAGNT_Mat-Jhn", "TAGNT_Act-Rev"]) parseGreek(`${f}.txt`);

const ptVerses = parsePortuguese("porbr2018/porbr2018_vpl.txt");
// Portuguese word glosses / lexicon, generated once by scripts/translate-pt.mjs and committed (data/pt/).
const ptGloss = readJson(join(OUT, "pt/glosses.json"));
const ptLex = readJson(join(OUT, "pt/lexicon.json"));

rmSync(join(OUT, "chapters"), { recursive: true, force: true });
const index = [];
let words = 0;
let ptWords = 0;
let noPtVerse = 0;
const usedPt = new Set();
for (const [id, en, name] of BOOKS) {
  const b = chapters.get(id);
  if (!b) throw new Error(`No data for ${id}`);
  const lang = BOOKS.findIndex((x) => x[0] === id) < 39 ? "he" : "gr";
  const nums = [...b.keys()].sort((a, c) => a - c);
  mkdirSync(join(OUT, "chapters", id), { recursive: true });
  for (const n of nums) {
    const verses = [...b.get(n).entries()]
      .sort((a, c) => a[0] - c[0])
      .map(([v, w]) => {
        words += w.length;
        for (const word of w) {
          const p = ptGloss[glossKey(word)];
          if (p) {
            word.p = p;
            ptWords++;
          }
        }
        const key = `${id}.${n}.${v}`;
        const p = ptVerses.get(key);
        if (p) usedPt.add(key);
        else noPtVerse++;
        return p ? { v, p, w } : { v, w };
      });
    writeFileSync(join(OUT, "chapters", id, `${n}.json`), JSON.stringify({ book: id, chapter: n, lang, verses }));
  }
  index.push({ id, name, en, lang, chapters: nums.length });
}
writeFileSync(join(OUT, "books.json"), JSON.stringify(index, null, 1));

const lex = {};
parseLexicon("TBESH.txt", lex);
parseLexicon("TBESG.txt", lex);
rmSync(LEX_OUT, { recursive: true, force: true });
mkdirSync(LEX_OUT, { recursive: true });
const chunks = {};
let ptEntries = 0;
for (const [id, entry] of Object.entries(lex)) {
  const pt = ptLex[id];
  if (pt) {
    entry.gp = pt.g;
    entry.dp = pt.d;
    ptEntries++;
  }
  (chunks[id.slice(0, 3)] ??= {})[id] = entry;
}
for (const [k, v] of Object.entries(chunks)) writeFileSync(join(LEX_OUT, `${k}.json`), JSON.stringify(v));

console.log(
  `portuguese: ${usedPt.size} verses matched, ${noPtVerse} original verses without Bíblia Livre text, ` +
    `${ptVerses.size - usedPt.size} Bíblia Livre verses unused; glosses ${ptWords}/${words} words, lexicon ${ptEntries} entries`,
);
console.log(`books ${index.length}, chapters ${index.reduce((a, b) => a + b.chapters, 0)}, words ${words}, lexicon ${Object.keys(lex).length} entries in ${Object.keys(chunks).length} chunks`);
