"use client";
import { use, useState } from "react";
import { lookup } from "@/lib/lexicon";
import { glossKey } from "@/lib/gloss-key";
import { clearFlags, exportFlags, removeFlag, setFlag, useFlags } from "@/lib/flags";
import type { Word } from "@/lib/types";

interface Props {
  word: Word;
  refLabel: string;
  he: boolean;
  onClose: () => void;
}

export function WordPanel({ word, refLabel, he, onClose }: Props) {
  const entry = use(lookup(word.s));

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className={`text-3xl ${he ? "font-hebrew" : "font-greek"}`} dir={he ? "rtl" : "ltr"}>
            {word.t}
          </div>
          <div className="text-sm text-muted">
            {word.x} · {refLabel}
          </div>
        </div>
        <button type="button" className="btn" onClick={onClose} aria-label="Fechar">
          ✕
        </button>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {word.p && (
          <>
            <dt className="text-muted">Tradução</dt>
            <dd>{word.p}</dd>
          </>
        )}
        <dt className="text-muted">{word.p ? "Inglês" : "Tradução (inglês)"}</dt>
        <dd>{word.g}</dd>
        <dt className="text-muted">Strong</dt>
        <dd className="font-mono">{word.s || "—"}</dd>
        <dt className="text-muted">Morfologia</dt>
        <dd className="font-mono">{word.m}</dd>
      </dl>

      {/* keyed so the correction field resets when another word is selected */}
      <FlagBox key={glossKey(word)} word={word} refLabel={refLabel} />

      {entry ? (
        <section className="border-t border-(--border) pt-4">
          <h3 className="flex items-baseline gap-2">
            <span className={`text-2xl ${he ? "font-hebrew" : "font-greek"}`}>{entry.l}</span>
            <span className="text-sm text-muted">{entry.x}</span>
            <span className="ml-auto text-xs text-muted">{entry.p}</span>
          </h3>
          <p className="font-medium">{entry.gp ?? entry.g}</p>
          {entry.dp ? (
            <>
              <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{entry.dp}</p>
              <details className="mt-3 text-sm">
                <summary className="cursor-pointer text-muted">Definição original (inglês)</summary>
                <p className="mt-2 font-medium">{entry.g}</p>
                <p className="mt-1 max-h-[40vh] overflow-y-auto leading-relaxed whitespace-pre-line">{entry.d}</p>
              </details>
            </>
          ) : (
            <p className="mt-2 max-h-[50vh] overflow-y-auto text-sm leading-relaxed whitespace-pre-line">{entry.d}</p>
          )}
        </section>
      ) : (
        <p className="text-sm text-muted">Sem entrada no léxico para esta palavra.</p>
      )}
    </div>
  );
}

/** Review tool: mark this word's translation as wrong (stored on the device, exported as JSON). */
function FlagBox({ word, refLabel }: { word: Word; refLabel: string }) {
  const flags = useFlags();
  const key = glossKey(word);
  const flag = flags[key];
  const count = Object.keys(flags).length;
  const [fix, setFix] = useState(flag?.fix ?? "");

  const save = (nextFix: string) =>
    setFlag({ key, ref: refLabel, word: word.t, en: word.g, pt: word.p, fix: nextFix.trim() || undefined });

  return (
    <div className="space-y-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn"
          aria-pressed={!!flag}
          onClick={() => (flag ? removeFlag(key) : save(fix))}
        >
          {flag ? "⚑ Marcada como errada" : "⚐ Marcar tradução como errada"}
        </button>
        {count > 0 && (
          <span className="ml-auto flex items-center gap-2 text-xs text-muted">
            {count} {count === 1 ? "marcação" : "marcações"}
            <button type="button" className="underline underline-offset-2" onClick={exportFlags}>
              Exportar
            </button>
            <button
              type="button"
              className="underline underline-offset-2"
              onClick={() => confirm("Apagar todas as marcações deste aparelho?") && clearFlags()}
            >
              Limpar
            </button>
          </span>
        )}
      </div>
      {flag && (
        <input
          className="w-full rounded-xl border border-(--border) bg-background px-3 py-2"
          placeholder="Sugestão de tradução correta (opcional)"
          aria-label="Sugestão de tradução correta"
          value={fix}
          onChange={(e) => {
            setFix(e.target.value);
            save(e.target.value);
          }}
        />
      )}
    </div>
  );
}
