import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Chapter } from "../types";

export async function readChapter(bookId: string, chapter: number): Promise<Chapter> {
  const file = path.join(process.cwd(), "data/chapters", bookId, `${chapter}.json`);
  return JSON.parse(await readFile(file, "utf8")) as Chapter;
}
