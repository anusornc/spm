# Next.js 16 patterns (verified in this repo)

Read before adding pages or routes. Next 16 has breaking changes vs earlier versions; the full bundled docs live at `node_modules/next/dist/docs/`.

## Auth pages that must redirect before rendering

Use `export const instant = false` + `await connection()` (from `next/server`) at the top of the page — a blocking route (ƒ Dynamic). Do not combine `cacheComponents` with `dynamic = 'force-dynamic'`.

## Redirects: real 307 vs streamed

- A request-time `redirect()` inside a page is always **200 + streamed redirect** (RSC payload). The browser navigates itself; no protected content leaks. This is documented behavior (`loading.md`, Status codes).
- For a real HTTP 307 (gate guests before rendering), check in `src/proxy.ts` — Next 16 renamed `middleware` to `proxy`. Its matcher covers `/dashboard`, `/upload`, `/admin`.
- The proxy checks cookie presence only; real HMAC verification and account-status checks live in the guards (page/action layer).

## notFound in dynamic-param pages

`/projects/[id]` is Partial Prerender: a request-time `notFound()` yields **200 + streamed not-found + `<meta name="robots" content="noindex">`** (per `loading.md`). The download route returns a real 404 because route handlers are not prerendered.

## Other verified facts

- Page/route `params` are Promises — always `await` them.
- Native modules (`better-sqlite3`) must be listed in `serverExternalPackages` in `next.config.ts`.
- FTS5 trigram search syncs through DB triggers (`drizzle/0001_projects-fts.sql`): any new write path to `projects`/`project_authors` stays indexed automatically.
- `next dev`/`build` manages the `<!-- BEGIN:nextjs-agent-rules -->` block in `AGENTS.md`; content outside the markers is preserved. Never move scaffold files over `AGENTS.md`.