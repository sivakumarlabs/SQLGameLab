# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

A free, open-source web app that teaches SQL through story games, drills, quizzes and a schema
playground. Real PostgreSQL runs in the browser via PGlite. License: AGPL-3.0.

## Stack and layout

- `web/`: Angular 22, standalone components, signals, Tailwind CSS 4, Vitest. Node 26 (`web/.nvmrc`).
- `api/`: ASP.NET Core + EF Core + PostgreSQL. Phase 2, not started (the folder does not exist yet).
- Phase 1 is browser-only: no server, progress in IndexedDB or local storage.

## Commands (run in `web/`)

- `npm start`, `npm test`, `npm run lint`, `npm run build`, `npm run format`
- One spec file: `npx ng test --watch=false --include src/app/core/levels/check-answer.spec.ts`
- `npm run ci` runs everything CI runs. Run it before pushing.

## How the SQL engine works

- PGlite runs in a Web Worker (`core/sql/sql.worker.ts`); its wasm and data files are copied to
  `/pglite/` by `angular.json` assets. `SqlEngine` is the only way the UI talks to it.
- `core/sql/run-sql.ts` (`runQuery`, `resetDatabase`, `pgliteParsers`) is shared by the worker and
  the content specs, which run PGlite directly in Node.
- Learner SQL runs inside a transaction that is always rolled back, so level data never changes.
- A level's expected result comes from running its `solutionSql`; `checkAnswer` compares rows
  (ignores column names, respects order only when `ordered: true`).
- Story content is typed TypeScript in `src/app/content/`, one file per chapter, listed in order in
  `content/chapters.ts` (`CHAPTERS`, `findLevel`, `nextStoryLevel`). `chapter-1.spec.ts` runs every
  chapter's solutions on real PostgreSQL and checks that `ships` and `harbor_log` match in every
  chapter's seed. Level ids are saved as progress: never change a released one.
- `shared/sql-puzzle.ts` is the workbench (brief, hints, editor, verdict) for story levels, drills
  and the daily puzzle. Change it once, not per page.

## Practice, quiz and daily

- Each practice topic has its own page at `/practice/<slug>` (`content/topics.ts`), with a search
  title, description and intro. The routes are generated from `TOPICS` and listed before
  `practice/:drillId`. Slugs are in URLs and the sitemap: never change one. Topic text must only
  name concepts that topic's drills cover.

- `content/drills.ts`, `content/daily-puzzles.ts` and `content/quizzes.ts` hold the content;
  `content/datasets.ts` holds the shared sample databases. `puzzles.spec.ts` and `quizzes.spec.ts`
  check every answer on real PostgreSQL. In quizzes the first option is the right one; the page
  shuffles them.
- Ids are saved in learners' browsers and used in URLs: never change a released id.
- The daily puzzle is picked from the learner's local date (`core/daily/daily.ts`), with no server.
  Day 1 is 23 December 2026 and the list repeats after the last puzzle. Only add at the end.

## Schema playground

- `core/playground/` holds pure functions (model, `generateDdl`, `addRelationship`,
  `generateSampleInserts`, templates) plus `PlaygroundStore` (signals, undo, autosave, share
  link in the URL hash). `playground.spec.ts` loads every template into real PostgreSQL.
- Playground queries run with `persist: true`, so inserts stay until the design changes.

## SQL tools

- `content/tools.ts` holds each tool's address and page text; `shared/tool-page.ts` is the layout.
  A new tool needs an entry there, a route, and a page in `pages/tools/`. Logic is in `core/tools/`.
- Tools run fully in the browser. Never upload or save what a visitor pastes.
- The CSV, Excel and JSON converters share `pages/tools/table-converter.ts`: `read-csv.ts`,
  `read-excel.ts` and `read-json.ts` make a data table, `table-to-sql.ts` writes it for each database.
- The query page (`pages/tools/query-page.ts`) loads files with COPY through
  `SqlEngine.importTable()`. It keeps up to a million result rows for downloads and shows 500.
  `describe-table.ts` writes the ready-made questions from the columns, with no AI.
- The online editor (`pages/tools/editor-page.ts`) keeps changes between runs. Its Stop button calls
  `SqlEngine.stop()`, which restarts PostgreSQL. Database ids in `content/editor-databases.ts` are
  in share links: never change them.
- SQL to ER diagram (`pages/tools/er-diagram-page.ts`): `core/tools/ddl-to-schema.ts` turns
  libpg-query's syntax tree into a playground `SchemaModel` (types mapped to the playground's few
  types, the written types kept in `typeLabels` for display). The page draws it with the
  playground's `ErCanvas` by providing `DIAGRAM_SOURCE`, so it never touches the learner's saved
  design. `diagram-svg.ts` makes the SVG and PNG downloads; "Open in the playground" uses
  `schemaShareHash`.
- EXPLAIN plan viewer (`pages/tools/explain-page.ts`): `core/tools/explain-plan.ts` reads text
  or JSON plans (psql header, `+` line ends and quoted GUI cells are stripped) and works out each
  step's own time (inclusive time × loops, minus children) and warnings. A wrong row estimate is
  flagged only at the lowest step where it starts. The spec checks text and JSON of the same
  plan on real PGlite. "Run on a sample database" runs `ANALYZE` then `EXPLAIN (ANALYZE, BUFFERS)`
  in one rolled-back run.
- The dev server excludes `libpg-query` from prebundling (`angular.json` serve options): the
  prebundled copy imports `node:fs` and fails in the browser.
- The syntax checker uses `libpg-query` (PostgreSQL 18's parser). Its wasm is copied to
  the site root, where the library looks for it. It reports positions in characters, not JavaScript string units.

## Hosting

- Cloudflare Workers static assets, configured in `web/wrangler.jsonc`; headers in
  `web/public/_headers`. `staging` and `main` deploy on push. Details: `docs/hosting.md`.
- `npm run build` saves every page as HTML (`outputMode: static`), then
  `scripts/finish-static-site.mjs` adds `404.html` and `sitemap.xml`. Unknown addresses return a
  real 404, so a new route with a parameter must list its values in `app/app.routes.server.ts`.
- `finish-static-site.mjs` fails the build if a page has no `<h1>` or its canonical link does not
  match its path.
- Link previews: `PageMeta.setShare` sets `og:url` and `og:image` per section from
  `public/share/*.png` (1200 x 630). The PNGs are committed; redraw them with
  `node scripts/make-share-images.mjs` (needs Chrome or Edge) and keep its card list in step with
  `SHARE_IMAGES` in `core/page-meta.ts`.
- Pages are first drawn in Node at build time, then hydrated. Use `afterNextRender` or
  `afterRenderEffect` for anything that needs a browser (workers, storage, today's date).
- Static files only: never add a Worker script, storage binding or paid Cloudflare feature
  without Siva's approval. Every built file must stay under 25 MiB.

## Conventions

- Standalone components only, no NgModules. Use signals and `input()`/`output()`.
- Inline templates for small components; move to `.html` when a template passes about 80 lines.
- One folder per route under `src/app/pages/`. Shared logic in `src/app/core/`.
- Every route sets `title` and `data.description` for SEO. Pages with a parameter also call
  `PageMeta.describe` with text about the item.
- Tailwind utility classes; brand colours are defined in `src/styles.css` under `@theme`.
- Accessibility: semantic elements, labels, keyboard support. ESLint template accessibility rules
  must pass.

## Hard rules

- **Dependencies must be free with permissive licenses** (MIT, Apache-2.0, BSD, ISC, PostgreSQL,
  0BSD; the full allow-list is the `license:check` script in `web/package.json`). Never add
  AutoMapper 15+, MediatR 13+, FluentAssertions 8+, AG Grid Enterprise, GoJS, JointJS+, Kendo or
  Highcharts. `npm run license:check` must pass.
- **No AI features** in the product for now.
- **Original content only**: no names, characters or themes from existing games.
- Git flow: `feature/*` -> `develop` -> `staging` -> `main`. Open PRs into `develop`.

## Legal and site pages

- About, Contact, Privacy, Terms and Licenses use `shared/text-page.ts`. The footer
  (`layout/footer.ts`) builds its columns from `NAV_ITEMS`, `TOOLS` and `SITE_PAGES`, so new
  screens, tools and pages appear there without another edit.
- Owner, brand (EvolveEagle, an unregistered trading name) and country live in
  `core/site-links.ts`; the Terms and footer read them from there.
- `pages/privacy/privacy.html` must stay true. When a change stores something new, calls an outside
  service or turns on a Cloudflare feature, update the page and its date in the same pull request.
- `npm run build` also writes `third-party-licenses.txt`. Add a new runtime dependency to
  `pages/licenses/licenses.ts`.
