# Coding Standards

Read by the reviewer (`/code-review` picks this file up by name). Judgement-call rules of this repo; the mechanical half already has deterministic checks: `npm run check:text` (foreign characters), ESLint, `tsc`, Vitest — the pre-commit hook runs them all.

## Server actions

- Mutations return result objects: `{ ok: true, … } | { ok: false, error | errors }` with Thai messages. Authenticated queries throw `AuthError`.
- Authorization is checked in the action itself (`requireUser`/`requireAdmin` + ownership). UI guards and `proxy.ts` are extra layers, never the only layer.
- File writes: validate first, save new files, run the DB transaction, then delete old files from disk only after the transaction commits. A failed transaction removes the newly written files.

## Tests (single seam: server actions / route handlers)

- Real temp SQLite + temp uploads per test (the harness provides them). Never mock the database or filesystem.
- Name session state explicitly with the harness helpers: `asGuest()`, `asStudent()`, `asAdmin()`. A guest assertion follows `asGuest()` — `register()` auto-logs-in, so a lingering session silently turns "guest" tests into student tests.
- Test external behavior (input → observable result/state), not implementation details like SQL shape or internal helpers.

## Domain facts

- File-kind facts (label, extension, MIME, size limit, required) live only in `FILE_RULES` (`src/lib/projects/validation.ts`); UI derives them through `src/lib/labels.ts`. Adding a kind is a one-place edit.
- All user-facing text is Thai. `check:text` blocks CJK/Kana/Hangul/Vietnamese-range characters from tracked files.

## Next.js 16

- Read `docs/next16-patterns.md` before adding pages or routes.