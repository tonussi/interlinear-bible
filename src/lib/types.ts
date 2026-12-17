export type Lang = "he" | "gr";

export interface Book {
  id: string;
  /** Portuguese name */
  name: string;
  /** English name */
  en: string;
  lang: Lang;
  chapters: number;
}

/** One original-language word. Keys are short to keep chapter JSON small. */
export interface Word {
  /** original text */
  t: string;
  /** transliteration */
  x: string;
  /** English gloss */
  g: string;
  /** Portuguese gloss (present once data/pt/glosses.json has been generated) */
  p?: string;
  /** extended Strong's number, e.g. H1254A / G3056 */
  s: string;
  /** morphology code */
  m: string;
}

export interface Verse {
  v: number;
  /** Portuguese verse text (Bíblia Livre) */
  p?: string;
  w: Word[];
}

export interface Chapter {
  book: string;
  chapter: number;
  lang: Lang;
  verses: Verse[];
}

export interface LexEntry {
  /** lemma */
  l: string;
  /** transliteration */
  x: string;
  /** part of speech */
  p: string;
  /** short gloss */
  g: string;
  /** definition (plain text) */
  d: string;
  /** Portuguese short gloss / definition (present once data/pt/lexicon.json has been generated) */
  gp?: string;
  dp?: string;
}
