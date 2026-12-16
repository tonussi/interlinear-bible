import "server-only";
import booksJson from "../../data/books.json";
import type { Book } from "./types";

// Resolved to ./chapter-store/static.ts for the static export (see next.config.ts).
export { getChapter } from "./chapter-store/cached";

export const books = booksJson as Book[];
const byId = new Map(books.map((b) => [b.id, b]));

export const getBook = (id: string) => byId.get(id);

export function isValidChapter(bookId: string, chapter: number) {
  const b = byId.get(bookId);
  return !!b && Number.isInteger(chapter) && chapter >= 1 && chapter <= b.chapters;
}

/** Previous / next chapter, crossing book boundaries. */
export function neighbours(bookId: string, chapter: number) {
  const i = books.findIndex((b) => b.id === bookId);
  const prev =
    chapter > 1
      ? { book: bookId, chapter: chapter - 1 }
      : i > 0
        ? { book: books[i - 1].id, chapter: books[i - 1].chapters }
        : null;
  const next =
    chapter < books[i].chapters
      ? { book: bookId, chapter: chapter + 1 }
      : i < books.length - 1
        ? { book: books[i + 1].id, chapter: 1 }
        : null;
  return { prev, next };
}
