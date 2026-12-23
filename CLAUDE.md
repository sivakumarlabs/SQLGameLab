# SQLGameLab: notes for Claude

A free, open-source web app that teaches SQL through story games, drills, quizzes and a schema
playground. Real PostgreSQL runs in the browser via PGlite. License: AGPL-3.0.

## Stack and layout

- `web/`: Angular 22, standalone components, signals, Tailwind CSS 4, Vitest. Node 26.
- `api/`: ASP.NET Core + EF Core + PostgreSQL. Phase 2, not started.
- Phase 1 is browser-only: no server, progress in IndexedDB or local storage.

## Commands (run in `web/`)

- `npm start`, `npm test`, `npm run lint`, `npm run build`
- `npm run ci` runs everything CI runs. Run it before pushing.

## How the SQL engine works

- PGlite runs in a Web Worker (`core/sql/sql.worker.ts`); its wasm and data files are copied to
  `/pglite/` by `angular.json` assets. `SqlEngine` is the only way the UI talks to it.
- Learner SQL runs inside a transaction that is always rolled back, so level data never changes.
- A level's expected result comes from running its `solutionSql`; `checkAnswer` compares rows
  (ignores column names, respects order only when `ordered: true`).
- Story content is typed TypeScript in `src/app/content/`. `chapter-1.spec.ts` runs every
  solution on real PostgreSQL; add new chapters to that test.
- `shared/sql-puzzle.ts` is the workbench (brief, hints, editor, verdict) for story levels, drills
  and the daily puzzle. Change it once, not per page.

## Practice, quiz and daily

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
- The syntax checker uses `libpg-query` (PostgreSQL 18's parser). Its wasm is copied to
  the site root, where the library looks for it. It reports positions in characters, not JavaScript string units.

## Hosting

- Cloudflare Workers static assets, configured in `web/wrangler.jsonc`; headers in
  `web/public/_headers`. `staging` and `main` deploy on push. Details: `docs/hosting.md`.
- `npm run build` saves every page as HTML (`outputMode: static`), then
  `scripts/finish-static-site.mjs` adds `404.html` and `sitemap.xml`. Unknown addresses return a
  real 404, so a new route with a parameter must list its values in `app/app.routes.server.ts`.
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
  0BSD). Never add AutoMapper 15+, MediatR 13+, FluentAssertions 8+, AG Grid Enterprise, GoJS,
  JointJS+, Kendo or Highcharts. `npm run license:check` must pass.
- **No AI features** in the product for now.
- **Original content only**: no names, characters or themes from existing games.
- Git flow: `feature/*` -> `develop` -> `staging` -> `main`. Open PRs into `develop`.

## Legal and site pages

- About, Contact, Privacy, Terms and Licenses use `shared/text-page.ts`; the footer lists them from
  `core/site-links.ts`.
- `pages/privacy/privacy.html` must stay true. When a change stores something new, calls an outside
  service or turns on a Cloudflare feature, update the page and its date in the same pull request.
- `npm run build` also writes `third-party-licenses.txt`. Add a new runtime dependency to
  `pages/licenses/licenses.ts`.
