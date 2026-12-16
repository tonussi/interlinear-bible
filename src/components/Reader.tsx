"use client";
import { Suspense, useState } from "react";
import type { Chapter, Word } from "@/lib/types";
import { useSettings, updateSettings, type Settings } from "@/lib/settings";
import { WordPanel } from "./WordPanel";

const CANTILLATION = /[֑-ֽ֯]/g;

export function Reader({ chapter }: { chapter: Chapter }) {
  const s = useSettings();
  const [selected, setSelected] = useState<{ word: Word; ref: string } | null>(null);
  const he = chapter.lang === "he";

  return (
    <div className="lg:grid lg:grid-cols-[1fr_22rem] lg:gap-8">
      <div>
        <Toolbar s={s} he={he} />
        <article
          dir={he ? "rtl" : "ltr"}
          lang={he ? "he" : "grc"}
          className={he ? "font-hebrew" : "font-greek"}
          style={{ ["--orig-size" as string]: `${s.size}rem` }}
        >
          {chapter.verses.map(({ v, w }) => (
            <p key={v} id={`v${v}`} className="verse">
              <a href={`#v${v}`} className="verse-num" dir="ltr">
                {v}
              </a>
              {w.map((word, i) => {
                const ref = `${chapter.book} ${chapter.chapter}:${v}`;
                const active = selected?.word === word;
                return (
                  <button
                    key={i}
                    type="button"
                    className="word"
                    aria-pressed={active}
                    onClick={() => setSelected(active ? null : { word, ref })}
                  >
                    <span className="orig">{he && !s.accents ? word.t.replace(CANTILLATION, "") : word.t}</span>
                    {s.translit && <span className="translit">{word.x}</span>}
                    {s.gloss && <span className="gloss">{word.g}</span>}
                    {s.strong && <span className="meta">{word.s}</span>}
                    {s.morph && <span className="meta">{word.m}</span>}
                  </button>
                );
              })}
            </p>
          ))}
        </article>
      </div>

      <aside className="word-panel">
        {selected ? (
          <Suspense fallback={<p className="text-sm text-muted">Loading lexicon…</p>}>
            <WordPanel word={selected.word} refLabel={selected.ref} he={he} onClose={() => setSelected(null)} />
          </Suspense>
        ) : (
          <p className="hidden text-sm text-muted lg:block">Select a word to see its lexicon entry.</p>
        )}
      </aside>
    </div>
  );
}

const TOGGLES: [keyof Settings, string][] = [
  ["translit", "Transliteration"],
  ["gloss", "Gloss"],
  ["strong", "Strong's"],
  ["morph", "Morphology"],
];

function Toolbar({ s, he }: { s: Settings; he: boolean }) {
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2 text-sm">
      {TOGGLES.map(([k, label]) => (
        <label key={k} className="chip">
          <input type="checkbox" checked={s[k] as boolean} onChange={(e) => updateSettings({ [k]: e.target.checked })} />
          {label}
        </label>
      ))}
      {he && (
        <label className="chip">
          <input type="checkbox" checked={s.accents} onChange={(e) => updateSettings({ accents: e.target.checked })} />
          Accents
        </label>
      )}
      <span className="ml-auto flex items-center gap-1">
        <button type="button" className="btn" aria-label="Smaller text" onClick={() => updateSettings({ size: Math.max(1, s.size - 0.2) })}>
          A−
        </button>
        <button type="button" className="btn" aria-label="Larger text" onClick={() => updateSettings({ size: Math.min(3, s.size + 0.2) })}>
          A+
        </button>
      </span>
    </div>
  );
}
