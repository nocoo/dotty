# Dotty

Pixel-brutalist React dashboard template (Vite, Tailwind/Radix, i18next, Recharts) hosted as a static SPA at `https://dotty.hexly.ai`.
Docs: [README](README.md) · [Accessibility Audit](docs/accessibility-audit.md) · [CHANGELOG](CHANGELOG.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Local dev: `https://dotty.dev.hexly.ai` (`127.0.0.1:7002`, not `7017`); no `.env` or backend credentials required.
- `bun run build` emits `dist/` including `api/live.json`; `bun run typecheck` alone does not build the SPA.
- `bun run test:e2e` runs Playwright smoke checks against `dist/`; run `bun run build` first.

## Invariants

- Static SPA backed by `src/data/mock.ts` with no D1, backend, or real auth; never describe demo forms as production login.
- `package.json` `version` is authoritative, injected as `__APP_VERSION__` in Vite and Vitest (`vite.config.ts`, `vitest.config.ts`).
- `/api/live` runs via Vite middleware in dev and `dist/api/live.json` via `worker.js` in prod; preserve `{ status, version }` and `Cache-Control: no-store`.
- Cloudflare Worker `theme-dotty` (`wrangler.toml`) serves `./dist` with SPA fallback (`run_worker_first = ["/api/live"]`).
- MVVM boundary: `src/viewmodels/` has no View/DOM imports and `src/pages/` stays thin; `src/models/`, `src/viewmodels/`, `src/lib/` hold logic.
- Preserve the cold-gray palette, squared frame/rounded-card hierarchy, pixel charts, and bilingual EN/ZH copy (`src/i18n/locales/`).
- Releases deploy only via [pipeline.yml](.github/workflows/pipeline.yml) after `quality / Z1: Gate` passes; never run local `wrangler deploy`.
- Release authorization requires bumping `package.json` and `CHANGELOG.md`, pushing to `main`, and confirming `GET https://dotty.hexly.ai/api/live`.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)).

- `L2 Runtime`: `N/A` (static assets on Cloudflare Worker); `L3 Integration`: `planned` (`/api/live` HTTP).
- `L1 Unit` enforces 90/90/90/85% on `src/models/`, `src/viewmodels/`, `src/lib/` (excl. `src/models/types.ts`) and rejects skipped/focused/empty runs.
