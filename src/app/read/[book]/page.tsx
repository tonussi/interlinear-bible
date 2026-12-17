import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { books, getBook } from "@/lib/bible";
import { Mosaic } from "@/components/Mosaic";

export async function generateStaticParams() {
  return books.map((b) => ({ book: b.id }));
}

export async function generateMetadata({ params }: PageProps<"/read/[book]">): Promise<Metadata> {
  const { book } = await params;
  return { title: `${getBook(book)?.name ?? book} — Bíblia Interlinear` };
}

// params are read inside <Suspense> so every book link shares one prefetched App Shell (instant navigation).
export default function BookPage({ params }: PageProps<"/read/[book]">) {
  return (
    <Suspense fallback={<main className="mx-auto w-full max-w-7xl px-6 py-16 text-muted">Carregando…</main>}>
      <BookView params={params} />
    </Suspense>
  );
}

async function BookView({ params }: { params: PageProps<"/read/[book]">["params"] }) {
  const { book } = await params;
  const meta = getBook(book);
  if (!meta) notFound();

  const tone = meta.lang === "he" ? "ot" : "nt";
  const tiles = Array.from({ length: meta.chapters }, (_, i) => ({
    id: `${meta.id}.${i + 1}`,
    href: `/read/${meta.id}/${i + 1}`,
    label: String(i + 1),
    tone,
  }) as const);

  return (
    <main className="mx-auto w-full max-w-7xl px-6">
      <section className="py-16">
        <Link href={meta.lang === "he" ? "/#ot" : "/#nt"} className="btn mb-10">← Livros</Link>
        <p className="eyebrow mb-4">{meta.lang === "he" ? "Antigo Testamento · hebraico" : "Novo Testamento · grego"}</p>
        <h1 className="hero-title">{meta.name}</h1>
        <p className="mt-4 text-lg text-muted">
          {meta.chapters} {meta.chapters === 1 ? "capítulo" : "capítulos"}
        </p>
      </section>
      <Mosaic tiles={tiles} />
    </main>
  );
}
