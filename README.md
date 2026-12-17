# Interlinear Bible

Word-by-word reader for the whole Bible: Hebrew OT (Leningrad Codex, with Qere) and Greek NT (Nestle-Aland text),
with transliteration, word glosses, extended Strong's numbers, morphology and a lexicon panel.
The interface is in Portuguese, with the Bíblia Livre verse under each interlinear line.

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

## Portuguese

- **Interface and book names** are in Portuguese; URLs keep the STEPBible book ids (`/read/Gen/1`).
- **Parallel verse**: `fetch-data.sh` also downloads the Bíblia Livre (eBible `porbr2018`, CC BY 3.0 BR) and
  `build-data.mjs` attaches each verse (`p`) to the chapter JSON. Psalm titles (verse 0) have no parallel text, and
  verses that the Nestle-Aland text omits (e.g. Mark 16:9-20) are not shown.
- **Word glosses and lexicon**: no openly licensed Portuguese interlinear glosses exist, so they are machine-translated
  from the STEPBible English ones with Claude, once, and stored in `data/pt/glosses.json` / `data/pt/lexicon.json`
  (meant to be committed). Until those files exist the app shows the English glosses.

```bash
npm run translate:glosses                 # estimate only: item count and rough cost per model, sends nothing
npm run translate:glosses -- --yes --limit 300   # small trial
npm run translate:glosses -- --yes        # ~117k glosses in one Message Batch (50% price), resumable
npm run translate:lexicon -- --yes        # ~17k lexicon entries
npm run data                              # rebuild chapters with the Portuguese text
```

The script reads credentials from the environment (`ANTHROPIC_API_KEY`). `TRANSLATE_MODEL` selects the model
(default `claude-opus-5-5`; `claude-haiku-5-5` costs a small fraction). A gloss is keyed by
`Strong's|English gloss|morphology`, so the translation can follow gender, number and person.

**Review**: in the word panel, "Marcar tradução como errada" stores a flag (and an optional correction) on the
device; "Exportar" downloads them as JSON. `node scripts/apply-flags.mjs <file>` writes the corrections into
`data/pt/glosses.json`.

## Layout

- `src/app/read/[book]/[chapter]/page.tsx`: chapter page (static params for every chapter)
- `src/components/Reader.tsx`: interlinear word stacks, display toggles, selection
- `src/components/WordPanel.tsx`: lexicon panel (sticky column on desktop, bottom sheet on mobile)
- `src/lib/bible.ts`: server-side data access, `src/lib/lexicon.ts`: client lexicon cache
- `src-tauri/`: Tauri desktop shell (window config in `tauri.conf.json`)

## Data licence

Hebrew and Greek texts, glosses and lexicons: [STEPBible.org](https://github.com/STEPBible/STEPBible-Data)
(Tyndale House, Cambridge), CC BY 4.0. Portuguese verse text: [Bíblia Livre](https://ebible.org/details.php?id=porbr2018)
(Diego Santos, Mario Sérgio, Marco Teles), CC BY 3.0 BR. Both attributions are shown in the site footer and must stay.
