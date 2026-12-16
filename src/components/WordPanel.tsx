"use client";
import { use } from "react";
import { lookup } from "@/lib/lexicon";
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
        <button type="button" className="btn" onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-muted">Gloss</dt>
        <dd>{word.g}</dd>
        <dt className="text-muted">Strong&apos;s</dt>
        <dd className="font-mono">{word.s || "—"}</dd>
        <dt className="text-muted">Morph</dt>
        <dd className="font-mono">{word.m}</dd>
      </dl>

      {entry ? (
        <section className="border-t border-(--border) pt-4">
          <h3 className="flex items-baseline gap-2">
            <span className={`text-2xl ${he ? "font-hebrew" : "font-greek"}`}>{entry.l}</span>
            <span className="text-sm text-muted">{entry.x}</span>
            <span className="ml-auto text-xs text-muted">{entry.p}</span>
          </h3>
          <p className="font-medium">{entry.g}</p>
          <p className="mt-2 max-h-[50vh] overflow-y-auto text-sm leading-relaxed whitespace-pre-line">{entry.d}</p>
        </section>
      ) : (
        <p className="text-sm text-muted">No lexicon entry for this word.</p>
      )}
    </div>
  );
}
