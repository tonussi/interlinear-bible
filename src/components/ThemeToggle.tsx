"use client";
import { useSyncExternalStore } from "react";

import { THEME_KEY } from "@/lib/theme";

type Theme = "light" | "dark";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function current(): Theme {
  const set = document.documentElement.getAttribute("data-theme");
  if (set === "light" || set === "dark") return set;
  return media().matches ? "dark" : "light";
}

function subscribe(cb: () => void) {
  const mq = media();
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  mq.addEventListener("change", cb);
  return () => {
    obs.disconnect();
    mq.removeEventListener("change", cb);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore<Theme | null>(subscribe, current, () => null);
  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className="btn"
      aria-label={next === "dark" ? "Mudar para tema escuro" : "Mudar para tema claro"}
      title={next === "dark" ? "Tema escuro" : "Tema claro"}
      onClick={() => {
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem(THEME_KEY, next);
      }}
    >
      {/* invisible until hydrated so the icon never mismatches */}
      <span style={{ visibility: theme ? "visible" : "hidden" }}>{theme === "dark" ? "☀️" : "🌙"}</span>
    </button>
  );
}
