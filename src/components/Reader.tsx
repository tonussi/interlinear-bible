"use client";
import { Suspense, useState } from "react";
import type { Chapter, Word } from "@/lib/types";
import { useSettings, updateSettings, type Settings } from "@/lib/settings";
import { WordPanel } from "./WordPanel";

const CANTILLATION = /[֑-ֽ֯]/g;

export function Reader({
  chapter,
  bookName,
}: {
  chapter: Chapter;
  bookName: string;
}) {
  const s = useSettings();
  const [selected, setSelected] = useState<{ word: Word; ref: string } | null>(
    null,
  );
  const he = chapter.lang === "he";
  // Portuguese glosses only exist after scripts/translate-pt.mjs has been run.
  const hasPt = chapter.verses.some((v) => v.w.some((w) => w.p));

  return (
    <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:gap-8">
      <div>
        <Toolbar s={s} he={he} hasPt={hasPt} />
        <article
          dir={he ? "rtl" : "ltr"}
          lang={he ? "he" : "grc"}
          className={he ? "font-hebrew" : "font-greek"}
          style={{ ["--orig-size" as string]: `${s.size}rem` }}
        >
          {chapter.verses.map(({ v, w, p }) => (
            <div key={v} id={`v${v}`} className="verse-block">
              <p className="verse">
                <a href={`#v${v}`} className="verse-num" dir="ltr">
                  {v}
                </a>
                {w.map((word, i) => {
                  const ref = `${bookName} ${chapter.chapter}:${v}`;
                  const active = selected?.word === word;
                  return (
                    <button
                      key={i}
                      type="button"
                      className="word"
                      aria-pressed={active}
                      onClick={() => setSelected(active ? null : { word, ref })}
                    >
                      <span className="orig">
                        {he && !s.accents
                          ? word.t.replace(CANTILLATION, "")
                          : word.t}
                      </span>
                      {s.translit && <span className="translit">{word.x}</span>}
                      {s.gloss && (
                        <span className="gloss">
                          {(s.pt && word.p) || word.g}
                        </span>
                      )}
                      {s.strong && <span className="meta">{word.s}</span>}
                      {s.morph && <span className="meta">{word.m}</span>}
                    </button>
                  );
                })}
              </p>
              {s.verse && p && (
                <p className="verse-pt" dir="ltr" lang="pt-BR">
                  {p}
                </p>
              )}
            </div>
          ))}
        </article>
      </div>

      <aside className="word-panel">
        {selected ? (
          <Suspense
            fallback={<p className="text-sm text-muted">Carregando léxico…</p>}
          >
            <WordPanel
              word={selected.word}
              refLabel={selected.ref}
              he={he}
              onClose={() => setSelected(null)}
            />
          </Suspense>
        ) : (
          <p className="hidden text-sm text-muted lg:block">
            Selecione uma palavra para ver o léxico.
          </p>
        )}
      </aside>
    </div>
  );
}

const TOGGLES: [keyof Settings, string][] = [
  ["translit", "Transliteração"],
  ["gloss", "Tradução"],
  ["pt", "Em português"],
  ["verse", "Versículo"],
  ["strong", "Strong"],
  ["morph", "Morfologia"],
];

function Toolbar({
  s,
  he,
  hasPt,
}: {
  s: Settings;
  he: boolean;
  hasPt: boolean;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2 text-sm">
      {TOGGLES.filter(([k]) => k !== "pt" || hasPt).map(([k, label]) => (
        <label key={k} className="chip">
          <input
            type="checkbox"
            checked={s[k] as boolean}
            onChange={(e) => updateSettings({ [k]: e.target.checked })}
          />
          {label}
        </label>
      ))}
      {he && (
        <label className="chip">
          <input
            type="checkbox"
            checked={s.accents}
            onChange={(e) => updateSettings({ accents: e.target.checked })}
          />
          Acentos
        </label>
      )}
      <span className="ml-auto flex items-center gap-1">
        <button
          type="button"
          className="btn"
          aria-label="Diminuir texto"
          onClick={() => updateSettings({ size: Math.max(1, s.size - 0.2) })}
        >
          A−
        </button>
        <button
          type="button"
          className="btn"
          aria-label="Aumentar texto"
          onClick={() => updateSettings({ size: Math.min(3, s.size + 0.2) })}
        >
          A+
        </button>
      </span>
    </div>
  );
}
