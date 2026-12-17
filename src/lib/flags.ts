"use client";
import { useSyncExternalStore } from "react";

/** A word translation the reader marked as wrong, kept on this device until exported. */
export interface Flag {
  /** key in data/pt/glosses.json: Strong's | English gloss | morphology */
  key: string;
  ref: string;
  word: string;
  en: string;
  pt?: string;
  /** optional correction suggested by the reader */
  fix?: string;
}

const KEY = "interlinear:flags";
const EMPTY: Record<string, Flag> = {};
const listeners = new Set<() => void>();
let current: Record<string, Flag> | null = null;

function read() {
  if (current) return current;
  try {
    current = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Flag>;
  } catch {
    current = {};
  }
  return current;
}

function write(next: Record<string, Flag>) {
  current = next;
  localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export function setFlag(flag: Flag) {
  write({ ...read(), [flag.key]: flag });
}

export function removeFlag(key: string) {
  const next = { ...read() };
  delete next[key];
  write(next);
}

export function clearFlags() {
  write({});
}

export function useFlags(): Record<string, Flag> {
  return useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
    () => EMPTY,
  );
}

/** Downloads the flags as JSON (works in the browser and in the Tauri webview). */
export function exportFlags() {
  const blob = new Blob([JSON.stringify(Object.values(read()), null, 1)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "interlinear-marcacoes.json";
  a.click();
  URL.revokeObjectURL(a.href);
}
