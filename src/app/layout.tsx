import type { Metadata } from "next";
import Link from "next/link";
import { Outfit, Noto_Serif_Hebrew, Gentium_Book_Plus } from "next/font/google";
import { ThemeToggle } from "@/components/ThemeToggle";
import { InlineScript } from "@/components/InlineScript";
import { themeScript } from "@/lib/theme";
import "./globals.css";

const outfit = Outfit({ variable: "--font-outfit", subsets: ["latin"] });
const hebrew = Noto_Serif_Hebrew({ variable: "--font-noto-hebrew", subsets: ["hebrew"] });
const greek = Gentium_Book_Plus({ variable: "--font-gentium", subsets: ["greek-ext", "latin"], weight: ["400", "700"] });

export const metadata: Metadata = {
  title: "Bíblia Interlinear",
  description: "Leia a Bíblia inteira de forma interlinear: Antigo Testamento em hebraico e Novo Testamento em grego, palavra por palavra.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${outfit.variable} ${hebrew.variable} ${greek.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <InlineScript html={themeScript} />
      </head>
      <body className="flex min-h-full flex-col">
        <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-md">
          <div className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-3">
            <Link href="/" className="text-[1.05rem] font-medium tracking-tight">
              Bíblia Interlinear
            </Link>
            <nav className="hidden items-center gap-5 text-sm text-muted sm:flex">
              <Link href="/#ot" className="hover:text-foreground">Antigo Testamento</Link>
              <Link href="/#nt" className="hover:text-foreground">Novo Testamento</Link>
            </nav>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/read/Gen/1" className="btn hidden sm:inline-flex">Gênesis 1</Link>
              <Link href="/read/Jhn/1" className="btn hidden sm:inline-flex">João 1</Link>
              <ThemeToggle />
            </div>
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="mt-16 px-6 py-8 text-center text-xs text-muted">
          Hebraico, grego, glosas e léxicos:{" "}
          <a className="underline underline-offset-2" href="https://github.com/STEPBible/STEPBible-Data">STEPBible.org</a>{" "}
          (Tyndale House, Cambridge), licença{" "}
          <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
          Texto em português:{" "}
          <a className="underline underline-offset-2" href="https://ebible.org/details.php?id=porbr2018">Bíblia Livre</a>{" "}
          (Diego Santos, Mario Sérgio e Marco Teles), licença{" "}
          <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by/3.0/br/">CC BY 3.0 BR</a>.
          Glosas e definições em português, quando presentes, são traduções automáticas das do STEPBible.
        </footer>
      </body>
    </html>
  );
}
