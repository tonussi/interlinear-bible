"use client";
import { useSyncExternalStore } from "react";

/** Click counts per mosaic tile ("Gen", "Gen.1", …), kept in localStorage. */
type Counts = Record<string, number>;

const KEY = "interlinear:clicks";
const EMPTY: Counts = {};
const listeners = new Set<() => void>();
let current: Counts | null = null;

function read(): Counts {
  if (current) return current;
  try {
    current = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Counts;
  } catch {
    current = {};
  }
  return current;
}

export function recordClick(key: string) {
  const c = read();
  current = { ...c, [key]: (c[key] ?? 0) + 1 };
  localStorage.setItem(KEY, JSON.stringify(current));
  listeners.forEach((l) => l());
}

export function useClicks(): Counts {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
    () => EMPTY,
  );
}
