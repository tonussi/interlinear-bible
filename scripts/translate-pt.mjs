// Translates the STEPBible English word glosses and lexicon entries to Brazilian Portuguese with Claude,
// through the Message Batches API (asynchronous, 50% of the standard price).
//
//   node scripts/translate-pt.mjs glosses            # estimate only, spends nothing
//   node scripts/translate-pt.mjs glosses --yes      # submit the batch (or resume it) and save the results
//   node scripts/translate-pt.mjs lexicon --yes
//   node scripts/translate-pt.mjs glosses --yes --limit 300   # small trial run
//
// Results are merged into data/pt/glosses.json and data/pt/lexicon.json (committed to the repo), so every
// item is translated once. Re-running picks up whatever is still missing; an interrupted run resumes the
// batch recorded in data/pt/.batch-<kind>.json. Run `npm run data` afterwards to rebuild the chapters.
//
// Credentials come from the environment (ANTHROPIC_API_KEY or an `ant auth login` profile).
// TRANSLATE_MODEL picks the model (default claude-opus-5-5; claude-haiku-5-5 is far cheaper).
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { glossKey } from "./lib/gloss-key.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PT = join(ROOT, "data/pt");
const MODEL = process.env.TRANSLATE_MODEL || "claude-opus-5-5";
// $ per million tokens (input, output) at standard rates; batches cost half. Checked 2026-11.
const PRICES = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
  "claude-fable-5-2": [8, 40],
};

const [kind, ...flags] = process.argv.slice(2);
const YES = flags.includes("--yes");
const LIMIT = flags.includes("--limit") ? Number(flags[flags.indexOf("--limit") + 1]) : Infinity;
if (kind !== "glosses" && kind !== "lexicon") {
  console.error("usage: node scripts/translate-pt.mjs <glosses|lexicon> [--yes] [--limit N]");
  process.exit(1);
}

const readJson = (file, fallback) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback);
const sortKeys = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

// ---------- what each kind translates ----------

function loadLexicon() {
  const lex = {};
  const dir = join(ROOT, "public/lex");
  for (const f of readdirSync(dir)) Object.assign(lex, JSON.parse(readFileSync(join(dir, f), "utf8")));
  return lex;
}

/** Same fallback as src/lib/lexicon.ts: exact id, else a sibling with the same numeric base. */
function resolveLex(lex, byBase, strong) {
  if (lex[strong]) return strong;
  const base = strong.match(/^[HG]\d+/)?.[0];
  return base ? byBase.get(base) : undefined;
}

function* chapters() {
  const dir = join(ROOT, "data/chapters");
  if (!existsSync(dir)) throw new Error("data/chapters is missing: run `npm run data` first");
  for (const book of readdirSync(dir))
    for (const f of readdirSync(join(dir, book))) yield JSON.parse(readFileSync(join(dir, book, f), "utf8"));
}

const KINDS = {
  glosses: {
    file: join(PT, "glosses.json"),
    chunk: 60,
    outTokensPerItem: 16,
    schema: z.object({ items: z.array(z.object({ i: z.number(), pt: z.string() })) }),
    system: `You translate the English word glosses of a Hebrew/Greek interlinear Bible into Brazilian Portuguese. Each gloss sits under one original word in a reader used for Bible study, so it must be short and reflect that word's form, not read as a flowing sentence.

Each input item has: "i" (index), "en" (the English gloss to translate), "lemma" (dictionary form and its basic meaning), "m" (morphology code: ETCBC/OSHB style for Hebrew such as HVqp3ms = verb qal perfect 3rd masculine singular; Robinson style for Greek such as V-IAI-3S or N-DSF), and often "ctx" (the verse where the word occurs, from the Bíblia Livre translation).

Guidelines:
- Translate the gloss, keeping its meaning and its level of literalness. Use the morphology to choose gender, number, person and tense, which English leaves ambiguous ("they" is eles or elas, "you" is tu or vós, adjectives and participles agree with the form).
- When the verse is given, prefer the vocabulary it uses for this word, including the traditional Portuguese forms of proper names (Moisés, Jerusalém, Tiago), as long as it fits the gloss.
- Keep the source conventions exactly: text in [square brackets] is supplied by the translators and stays in brackets, translated; markers in <angle brackets> such as <obj.> stay as they are; keep hyphens, slashes and punctuation that structure the gloss; keep capitalization (God → Deus, the LORD → o SENHOR).
- Keep it as short as the English. No explanations, alternatives or notes.

Return every item you received, with its index "i" and the Portuguese gloss "pt".`,
    collect(done) {
      const lex = loadLexicon();
      const byBase = new Map();
      for (const id of Object.keys(lex)) {
        const base = id.match(/^[HG]\d+/)?.[0];
        if (base && !byBase.has(base)) byBase.set(base, id);
      }
      const items = new Map();
      for (const ch of chapters())
        for (const v of ch.verses)
          for (const w of v.w) {
            const key = glossKey(w);
            if (done[key] !== undefined || items.has(key) || !w.g) continue;
            const e = lex[resolveLex(lex, byBase, w.s)];
            const item = { en: w.g, m: w.m };
            if (e) item.lemma = `${e.l} (${e.g})`;
            if (v.p) item.ctx = v.p;
            items.set(key, item);
          }
      return items;
    },
    store(done, key, out) {
      if (out.pt.trim()) done[key] = out.pt.trim();
    },
  },
  lexicon: {
    file: join(PT, "lexicon.json"),
    chunk: 12,
    outTokensPerItem: 130,
    schema: z.object({ items: z.array(z.object({ i: z.number(), g: z.string(), d: z.string() })) }),
    system: `You write Brazilian Portuguese entries for a Hebrew/Greek Bible lexicon shown in a study reader, from the English entries of the STEPBible brief lexicon.

Each input item has: "i" (index), "lemma" (the Hebrew or Greek word), "pos" (part of speech code), "g" (short English gloss) and "d" (the English definition, sometimes long, with numbered senses).

For each item return:
- "g": the short gloss in Portuguese, as brief as the English one.
- "d": a definition in Portuguese that a reader can take in at a glance. Give the main senses in order of importance, separated by semicolons or short numbered lines, in at most about 60 words. Keep information that changes the meaning (verb stems such as qal/piel/hifil with their sense, "figurative", proper-name identifications such as "son of Jacob"); leave out exhaustive sub-sense lists and bibliographic abbreviations. Use the traditional Portuguese forms of biblical names.

Stay faithful to the English entry: do not add senses it does not have. Return every item you received, with its index "i".`,
    collect(done) {
      const lex = loadLexicon();
      const byBase = new Map();
      for (const id of Object.keys(lex)) {
        const base = id.match(/^[HG]\d+/)?.[0];
        if (base && !byBase.has(base)) byBase.set(base, id);
      }
      const items = new Map();
      for (const ch of chapters())
        for (const v of ch.verses)
          for (const w of v.w) {
            const id = resolveLex(lex, byBase, w.s);
            if (!id || done[id] !== undefined || items.has(id)) continue;
            const e = lex[id];
            items.set(id, { lemma: e.l, pos: e.p, g: e.g, d: e.d });
          }
      return items;
    },
    store(done, key, out) {
      if (out.g.trim()) done[key] = { g: out.g.trim(), d: out.d.trim() };
    },
  },
};

// ---------- run ----------

const cfg = KINDS[kind];
const stateFile = join(PT, `.batch-${kind}.json`);
mkdirSync(PT, { recursive: true });
const done = readJson(cfg.file, {});
// one entry per line and sorted keys, so later corrections show up as small git diffs
const save = () => writeFileSync(cfg.file, JSON.stringify(sortKeys(done), null, 1) + "\n");

let state = readJson(stateFile, null);

if (!state) {
  const pending = [...cfg.collect(done)].slice(0, LIMIT);
  console.log(`${kind}: ${Object.keys(done).length} already translated, ${pending.length} to translate`);
  if (pending.length === 0) process.exit(0);

  // chunk → one request each; custom_id maps back to the keys through the state file
  const chunks = [];
  for (let i = 0; i < pending.length; i += cfg.chunk) chunks.push(pending.slice(i, i + cfg.chunk));
  const payload = (chunk) => JSON.stringify(chunk.map(([, item], i) => ({ i, ...item })));

  const inChars = chunks.reduce((n, c) => n + payload(c).length + cfg.system.length, 0);
  // Rough: ~3.2 characters per token; output per item plus ~40% for JSON overhead and thinking.
  const inTok = inChars / 3.2;
  const outTok = pending.length * cfg.outTokensPerItem * 1.4;
  console.log(`requests: ${chunks.length} (${cfg.chunk} items each), model: ${MODEL}`);
  console.log(`rough size: ${(inTok / 1e6).toFixed(1)}M input tokens, ${(outTok / 1e6).toFixed(1)}M output tokens`);
  for (const [model, [pi, po]] of Object.entries(PRICES)) {
    const cost = ((inTok * pi + outTok * po) / 1e6) * 0.5;
    console.log(`  ${model === MODEL ? "→" : " "} ${model.padEnd(18)} ~US$ ${cost.toFixed(2)} (batch price)`);
  }
  console.log("These figures are estimates; the real bill depends on the model's tokenizer and thinking.");
  if (!YES) {
    console.log("\nNothing was sent. Add --yes to submit the batch (use --limit N for a small trial first).");
    process.exit(0);
  }

  const client = new Anthropic();
  const batch = await client.messages.batches.create({
    requests: chunks.map((chunk, n) => ({
      custom_id: `${kind}-${n}`,
      params: {
        model: MODEL,
        max_tokens: 16000,
        // Short, mechanical translations: low effort keeps thinking (and cost) small.
        output_config: { effort: "low", format: zodOutputFormat(cfg.schema) },
        system: [{ type: "text", text: cfg.system, cache_control: { type: "ephemeral" } }],
        messages: [{ role: "user", content: payload(chunk) }],
      },
    })),
  });
  state = { id: batch.id, model: MODEL, chunks: Object.fromEntries(chunks.map((c, n) => [`${kind}-${n}`, c.map(([k]) => k)])) };
  writeFileSync(stateFile, JSON.stringify(state));
  console.log(`\nbatch ${batch.id} submitted. You can stop this script and run it again later to collect the results.`);
} else {
  console.log(`resuming batch ${state.id} (${Object.keys(state.chunks).length} requests, model ${state.model})`);
  if (!YES) {
    console.log("Add --yes to wait for it and save the results.");
    process.exit(0);
  }
}

const client = new Anthropic();
let batch;
try {
  for (;;) {
    batch = await client.messages.batches.retrieve(state.id);
    if (batch.processing_status === "ended") break;
    const c = batch.request_counts;
    console.log(`  ${batch.processing_status}: ${c.processing} processing, ${c.succeeded} done, ${c.errored} errors`);
    await new Promise((r) => setTimeout(r, 60_000));
  }
} catch (err) {
  if (err instanceof Anthropic.NotFoundError) {
    // Batch results are kept for 29 days; after that, start over with what is still missing.
    rmSync(stateFile);
    console.error(`batch ${state.id} no longer exists; state cleared, run again to submit a new one.`);
    process.exit(1);
  }
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("No valid credentials: set ANTHROPIC_API_KEY (or run `ant auth login`) and run again.");
    process.exit(1);
  }
  if (err instanceof Anthropic.APIConnectionError || err instanceof Anthropic.APIError) {
    console.error(`API error (${err.status ?? "network"}): ${err.message}\nThe batch keeps running; run again to resume.`);
    process.exit(1);
  }
  throw err;
}

let saved = 0;
let failed = 0;
for await (const r of await client.messages.batches.results(state.id)) {
  const keys = state.chunks[r.custom_id];
  if (!keys) continue;
  if (r.result.type !== "succeeded" || r.result.message.stop_reason !== "end_turn") {
    // errored / expired / canceled / refusal / max_tokens: leave these items for the next run
    failed += keys.length;
    continue;
  }
  const text = r.result.message.content.find((b) => b.type === "text")?.text ?? "";
  let parsed;
  try {
    parsed = cfg.schema.parse(JSON.parse(text));
  } catch {
    failed += keys.length;
    continue;
  }
  for (const out of parsed.items) {
    const key = keys[out.i];
    if (key === undefined) continue;
    cfg.store(done, key, out);
    saved++;
  }
}
save();
rmSync(stateFile);
console.log(`saved ${saved} ${kind} to ${cfg.file}${failed ? `; ${failed} failed and stay pending (run again to retry them)` : ""}`);
console.log("Run `npm run data` to rebuild the chapters with the Portuguese text.");
