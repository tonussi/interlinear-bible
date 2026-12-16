# Interlinear Bible

Word-by-word reader for the whole Bible: Hebrew OT (Leningrad Codex, with Qere) and Greek NT (Nestle-Aland text),
with transliteration, English gloss, extended Strong's numbers, morphology and a lexicon panel.

Stack: React 19.3 (React Compiler, `<ViewTransition>`, `use()`), Next.js 16 App Router with Cache Components,
Tailwind CSS 4. All 1,189 chapters are prerendered at build time.

## Run

```bash
npm install
npm run dev        # downloads + builds the data on first run, then starts the dev server
npm run build      # production build (all chapters static)
```

## Desktop app (Tauri 2)

The desktop build packages a static export of the site (`out/`) in a native window: no server, works offline.

Prerequisites: [Rust](https://rustup.rs) and the Tauri system dependencies for your OS
(<https://v2.tauri.app/start/prerequisites/>; on Debian/Ubuntu: `libwebkit2gtk-4.1-dev`, `build-essential`,
`libssl-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`).

```bash
npm run desktop:dev     # native window on top of `next dev` (hot reload)
npm run desktop:build   # static export + release binary and installers in src-tauri/target/release/bundle/
npm run tauri build -- --bundles deb   # only one installer type (deb, rpm, appimage, msi, nsis, dmg, app)
```

`npm run build:static` sets `STATIC_EXPORT=1`, which makes `next.config.ts` switch to `output: "export"`
(+ `trailingSlash`). Cache Components and Partial Prefetching are not supported by static export yet, so they are
turned off for that build, and the chapter loader is aliased from `chapter-store/cached.ts` (`"use cache"`) to
`chapter-store/static.ts`. Installers are built per OS (build Windows/macOS on those systems or in CI).
App icon source: `assets/app-icon.svg` (regenerate with `npx tauri icon assets/app-icon.svg`).

## Data pipeline

`npm run data` re-runs the pipeline on its own:

1. `scripts/fetch-data.sh` downloads STEPBible TAHOT/TAGNT + TBESH/TBESG into `data/raw/` (skips files already there).
2. `scripts/build-data.mjs` writes `data/books.json`, `data/chapters/<Book>/<n>.json` (read on the server at build time)
   and `public/lex/<H12|G09>.json` lexicon chunks (fetched by the browser on word click).

All generated data is git-ignored.

## Layout

- `src/app/read/[book]/[chapter]/page.tsx`: chapter page (static params for every chapter)
- `src/components/Reader.tsx`: interlinear word stacks, display toggles, selection
- `src/components/WordPanel.tsx`: lexicon panel (sticky column on desktop, bottom sheet on mobile)
- `src/lib/bible.ts`: server-side data access, `src/lib/lexicon.ts`: client lexicon cache
- `src-tauri/`: Tauri desktop shell (window config in `tauri.conf.json`)

## Data licence

Hebrew and Greek texts, glosses and lexicons: [STEPBible.org](https://github.com/STEPBible/STEPBible-Data)
(Tyndale House, Cambridge), CC BY 4.0. Attribution is shown in the site footer and must stay.
