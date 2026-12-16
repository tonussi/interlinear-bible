import "server-only";
import { readChapter } from "./read";

// Static export (Tauri desktop): everything runs at build time, no cache directive needed
// (and "use cache" is not allowed without cacheComponents). Aliased in next.config.ts.
export const getChapter = (bookId: string, chapter: number) => readChapter(bookId, chapter);
