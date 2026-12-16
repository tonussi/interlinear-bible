import Link from "next/link";
import { books } from "@/lib/bible";
import { Mosaic, type Tile } from "@/components/Mosaic";

const tiles = (lang: "he" | "gr"): Tile[] =>
  books
    .filter((b) => b.lang === lang)
    .map((b) => ({
      id: b.id,
      href: `/read/${b.id}`,
      label: b.name,
      sub: `${b.chapters}`,
      tone: lang === "he" ? "ot" : "nt",
    }));

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6">
      <section className="flex min-h-[62vh] flex-col items-center justify-center py-20 text-center">
        <p className="eyebrow mb-6">Hebraico · Grego · Palavra por palavra</p>
        <h1 className="hero-title max-w-4xl">Bíblia Interlinear</h1>
        <p className="mt-6 max-w-xl text-lg text-muted">
          Leia o texto original com transliteração, tradução de cada palavra, número Strong e morfologia.
          Os quadrados crescem conforme você os usa.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/read/Gen/1" className="btn btn-primary">Começar em Gênesis</Link>
          <Link href="/read/Jhn/1" className="btn">Começar em João</Link>
          <Link href="/read/Psa/23" className="btn">Salmo 23</Link>
        </div>
      </section>

      <section id="ot" className="scroll-mt-20 py-10">
        <div className="mb-6 flex items-baseline gap-3">
          <h2 className="section-title">Antigo Testamento</h2>
          <span className="text-sm text-muted">hebraico · 39 livros</span>
        </div>
        <Mosaic tiles={tiles("he")} />
      </section>

      <section id="nt" className="scroll-mt-20 py-10">
        <div className="mb-6 flex items-baseline gap-3">
          <h2 className="section-title">Novo Testamento</h2>
          <span className="text-sm text-muted">grego · 27 livros</span>
        </div>
        <Mosaic tiles={tiles("gr")} />
      </section>
    </main>
  );
}
