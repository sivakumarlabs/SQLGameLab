# Contributing to SQLGameLab

Thanks for your interest! The project is in early development.

## Workflow

1. Branch from `develop`: `git checkout -b feature/<short-name> develop`.
2. Run `npm run ci` in `web/` before pushing. It runs lint, format check, tests, build and the
   license check.
3. Open a pull request into `develop` with a short description and screenshots for UI changes.

## Rules

- **Only permissively licensed dependencies** (MIT, Apache-2.0, BSD, ISC, PostgreSQL). Do not add
  packages with commercial or copyleft licenses. Check with `npm run license:check`.
- **Original content only.** Story text, level names, datasets and art must be your own or from
  public-domain or CC0 sources, credited in the PR.
- **No AI features** for now.
- Keep pages accessible: semantic HTML, labels on controls, keyboard support. ESLint checks the
  basics.

## Contributor agreement

Outside contributions will require a short contributor license agreement, so the maintainer can
keep offering the project under AGPL-3.0 and other licenses. It will be added before the first
outside pull request is accepted.
