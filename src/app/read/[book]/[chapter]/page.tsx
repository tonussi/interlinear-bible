import { Suspense, ViewTransition } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { books, getBook, getChapter, isValidChapter, neighbours } from "@/lib/bible";
import { Reader } from "@/components/Reader";
import { ChapterPicker } from "@/components/ChapterPicker";

export async function generateStaticParams() {
  return books.flatMap((b) => Array.from({ length: b.chapters }, (_, i) => ({ book: b.id, chapter: String(i + 1) })));
}

export async function generateMetadata({ params }: PageProps<"/read/[book]/[chapter]">): Promise<Metadata> {
  const { book, chapter } = await params;
  return { title: `${getBook(book)?.name ?? book} ${chapter} — Bíblia Interlinear` };
}

// params are read inside <Suspense> so every chapter link shares one prefetched App Shell (instant navigation).
export default function ChapterPage({ params }: PageProps<"/read/[book]/[chapter]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-7xl px-6 py-10 text-muted">Carregando…</main>}>
      <ChapterView params={params} />
    </Suspense>
  );
}

async function ChapterView({ params }: { params: PageProps<"/read/[book]/[chapter]">["params"] }) {
  const { book, chapter: chapterParam } = await params;
  const n = Number(chapterParam);
  if (!isValidChapter(book, n)) notFound();

  const chapter = await getChapter(book, n);
  const meta = getBook(book)!;
  const { prev, next } = neighbours(book, n);

  return (
    <main className="mx-auto w-full max-w-7xl px-6">
      <nav className="flex flex-wrap items-end gap-4 pt-10 pb-8">
        <div className="mr-auto">
          <p className="eyebrow mb-2">{meta.lang === "he" ? "Antigo Testamento · hebraico" : "Novo Testamento · grego"}</p>
          <h1 className="text-4xl font-normal tracking-tight sm:text-5xl">
            <Link href={`/read/${book}`} className="hover:text-accent">{meta.name}</Link>{" "}
            <span className="text-muted">{n}</span>
          </h1>
        </div>
        <ChapterPicker books={books} book={book} chapter={n} />
        <div className="flex gap-2">
          {prev ? <Link className="btn" href={`/read/${prev.book}/${prev.chapter}`} aria-label="Capítulo anterior">←</Link> : null}
          {next ? <Link className="btn" href={`/read/${next.book}/${next.chapter}`} aria-label="Próximo capítulo">→</Link> : null}
        </div>
      </nav>

      <ViewTransition key={`${book}.${n}`} enter="fade-in" exit="fade-out" default="none">
        <Reader chapter={chapter} bookName={meta.name} />
      </ViewTransition>
    </main>
  );
}
