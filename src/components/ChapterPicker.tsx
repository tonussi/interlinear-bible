"use client";
import { useRouter } from "next/navigation";
import type { Book } from "@/lib/types";

export function ChapterPicker({ books, book, chapter }: { books: Book[]; book: string; chapter: number }) {
  const router = useRouter();
  const current = books.find((b) => b.id === book)!;

  return (
    <div className="flex gap-2">
      <select
        aria-label="Livro"
        className="select"
        value={book}
        onChange={(e) => router.push(`/read/${e.target.value}/1`)}
      >
        <optgroup label="Antigo Testamento">
          {books.filter((b) => b.lang === "he").map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </optgroup>
        <optgroup label="Novo Testamento">
          {books.filter((b) => b.lang === "gr").map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </optgroup>
      </select>
      <select
        aria-label="Capítulo"
        className="select"
        value={chapter}
        onChange={(e) => router.push(`/read/${book}/${e.target.value}`)}
      >
        {Array.from({ length: current.chapters }, (_, i) => (
          <option key={i + 1} value={i + 1}>{i + 1}</option>
        ))}
      </select>
    </div>
  );
}
