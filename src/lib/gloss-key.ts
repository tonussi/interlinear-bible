import type { Word } from "./types";

/** Same key as scripts/lib/gloss-key.mjs (data/pt/glosses.json). */
export const glossKey = (w: Word) => `${w.s}|${w.g}|${w.m}`;
