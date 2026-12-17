"use client";
import { useSyncExternalStore } from "react";

export interface Settings {
  translit: boolean;
  gloss: boolean;
  /** prefer the Portuguese gloss when one exists (falls back to English) */
  pt: boolean;
  /** show the Portuguese verse (Bíblia Livre) under each verse */
  verse: boolean;
  strong: boolean;
  morph: boolean;
  /** show Hebrew cantillation marks (vowels are always shown) */
  accents: boolean;
  /** original-text size in rem */
  size: number;
}

const DEFAULTS: Settings = { translit: true, gloss: true, pt: true, verse: true, strong: false, morph: false, accents: true, size: 1.6 };
const KEY = "interlinear:settings";
const listeners = new Set<() => void>();
let current: Settings | null = null;

function read(): Settings {
  if (current) return current;
  try {
    current = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    current = DEFAULTS;
  }
  return current!;
}

export function updateSettings(patch: Partial<Settings>) {
  current = { ...read(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(current));
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
    () => DEFAULTS,
  );
}
