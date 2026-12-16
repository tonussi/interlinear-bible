import type { LexEntry } from "./types";

// Lexicon is split into chunks by the first three characters of the Strong's id (H12 → H1200–H1299).
const chunks = new Map<string, Promise<Record<string, LexEntry>>>();

function loadChunk(key: string) {
  let p = chunks.get(key);
  if (!p) {
    p = fetch(`/lex/${key}.json`).then((r) => (r.ok ? r.json() : {}));
    chunks.set(key, p);
  }
  return p;
}

const entries = new Map<string, Promise<LexEntry | null>>();

/** Stable promise per Strong's id, suitable for React's `use()`. */
export function lookup(strong: string): Promise<LexEntry | null> {
  let p = entries.get(strong);
  if (!p) {
    p = strong
      ? loadChunk(strong.slice(0, 3)).then((chunk) => {
          if (chunk[strong]) return chunk[strong];
          // Fall back to a sibling disambiguation (H0430J → H0430G, G3700H → G3700).
          const base = strong.match(/^[HG]\d+/)?.[0] ?? strong;
          const key = Object.keys(chunk).find((k) => k === base || k.startsWith(base));
          return key ? chunk[key] : null;
        })
      : Promise.resolve(null);
    entries.set(strong, p);
  }
  return p;
}
