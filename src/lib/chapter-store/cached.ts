import "server-only";
import { readChapter } from "./read";

// Server build (cacheComponents on): cache the file read so chapter pages prerender fully.
export async function getChapter(bookId: string, chapter: number) {
  "use cache";
  return readChapter(bookId, chapter);
}
