# SQLGameLab

**Learn SQL by playing.** Story games, practice drills, quizzes and a schema playground on real
PostgreSQL, running entirely in your browser. Free, open source, no sign-up.

> Status: early development. Chapters 1 to 7 of the story (70 levels), 40 practice drills, 4
> quizzes, the daily puzzle and the schema playground are ready. See the [roadmap](#roadmap).

## Why SQLGameLab

Most SQL games are short one-off stories, and most practice sites are paid interview question
banks. SQLGameLab aims to be different:

- **Real PostgreSQL in the browser** via [PGlite](https://github.com/electric-sql/pglite), so you
  practise the dialect used at work (CTEs, window functions, JSONB, `EXPLAIN`).
- **Visual query execution** that shows rows flowing through `FROM`, `JOIN`, `WHERE`, `GROUP BY`
  and `SELECT`.
- **Row-by-row answer diff** that shows exactly which rows or columns are wrong. No AI needed.
- **Schema playground** to design tables, draw relationships and query your own schema.
- **Game modes** beyond quizzes: fix the broken query, beat the query planner, daily challenge.

## Tech stack

| Area | Choice |
| --- | --- |
| Frontend | Angular 22 (standalone components, signals), Tailwind CSS 4 |
| SQL engine | PGlite (PostgreSQL compiled to WebAssembly) |
| Tests | Vitest (unit), Playwright (end-to-end, planned) |
| Backend (phase 2) | ASP.NET Core Web API, EF Core, PostgreSQL |
| CI | GitHub Actions: lint, format, test, build, license check |

Every dependency must use a permissive license (MIT, Apache-2.0, BSD, ISC, PostgreSQL). CI fails
otherwise.

## Getting started

Requires Node.js 26 (see `web/.nvmrc`).

```bash
cd web
npm install
npm start          # http://localhost:4200
```

| Command | What it does |
| --- | --- |
| `npm start` | Dev server with live reload |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | ESLint with Angular and accessibility rules |
| `npm run build` | Production build to `web/dist` |
| `npm run license:check` | Fails if any production dependency has a non-permissive license |
| `npm run ci` | Everything CI runs, in one command |

## Project structure

```
web/                 Angular app
  src/app/content/   Story levels, drills, quizzes, daily puzzles, sample data (original content)
  src/app/core/sql/  PGlite worker, SQL engine service, query runner
  src/app/core/levels/ Answer checker, level types, local progress
  src/app/core/playground/ Schema model, DDL generator, sample data, templates
  src/app/shared/    SQL editor, result table, schema browser
  src/app/layout/    Header and footer
  src/app/pages/     One folder per route
api/                 .NET API (phase 2, not started)
```

## Branches

| Branch | Purpose | Deploys to |
| --- | --- | --- |
| `main` | Released code | sqlgamelab.com |
| `staging` | Release candidate for testing | staging.sqlgamelab.com |
| `develop` | Integration branch; feature branches merge here | Not deployed |

Work on `feature/<name>` branches and open pull requests into `develop`.
Hosting setup and the release steps are in [docs/hosting.md](docs/hosting.md).

## Roadmap

1. App shell, CI and tooling (done)
2. SQL engine: PGlite in a Web Worker, SQL editor, results grid (done)
3. Level engine: answer checker with row diff, hints, local progress (done)
4. Story chapters 1 (SELECT to NULL), 2 (JOINs), 3 (GROUP BY), 4 (subqueries, CTEs, UNION) 5 (window functions), 6 (cleaning and formatting data) and 7 (INSERT, UPDATE, DELETE): 70 levels done; chapter 8 next
5. Schema playground: table editor, ER canvas, relationships, live DDL, query your schema, share links (done)
6. Practice drills, quizzes and daily challenge (done)
7. Visual execution, free static deploy
8. Phase 2: .NET API, PostgreSQL, optional free accounts

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[GNU AGPL-3.0](LICENSE). Copyright (c) 2026 Siva Kumar.
