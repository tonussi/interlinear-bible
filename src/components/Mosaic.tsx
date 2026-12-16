"use client";
import Link from "next/link";
import { useClicks, recordClick } from "@/lib/clicks";

export interface Tile {
  /** click-count key, e.g. "Gen" or "Gen.1" */
  id: string;
  href: string;
  label: string;
  sub?: string;
  tone: "ot" | "nt";
}

const MAX_SPAN = 4;

/** 0 clicks → 1×1, 1 → 2×2, 3 → 3×3, 7+ → 4×4 */
const spanFor = (clicks: number) => Math.min(MAX_SPAN, 1 + Math.floor(Math.log2(clicks + 1)));

export function Mosaic({ tiles }: { tiles: Tile[] }) {
  const clicks = useClicks();

  return (
    <ul className="mosaic">
      {tiles.map((t) => {
        const n = clicks[t.id] ?? 0;
        const span = spanFor(n);
        return (
          <li key={t.id} style={{ gridColumn: `span ${span}`, gridRow: `span ${span}` }}>
            <Link
              href={t.href}
              onClick={() => recordClick(t.id)}
              className={`tile tile-${t.tone}`}
              data-span={span}
              data-long={Math.max(...t.label.split(" ").map((w) => w.length)) >= 10 || undefined}
              title={n ? `${t.label} · ${n} ${n === 1 ? "clique" : "cliques"}` : t.label}
            >
              <span className="tile-label">{t.label}</span>
              {t.sub && <span className="tile-sub">{t.sub}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
