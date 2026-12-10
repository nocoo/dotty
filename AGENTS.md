# Dotty

Pixel-brutalist React dashboard template (Vite, Tailwind/Radix, i18next, Recharts) hosted as a static SPA at `https://dotty.hexly.ai`.
Docs: [README](README.md) · [Accessibility Audit](docs/accessibility-audit.md) · [CHANGELOG](CHANGELOG.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Local dev: `https://dotty.dev.hexly.ai` (`127.0.0.1:7002`, not `7017`) via `bun run dev` or `cf dev`; no `.env` or backend credentials required.
- `bun run build` (`cf build`) emits Build Output v1 to `.cloudflare/output/v1/workers/default/` (including `assets/api/live.json`); `bun run typecheck` (`cf workers types && tsc`) alone does not build the SPA.
- `bun run cf:typegen` runs `cf workers types` into `.cloudflare/types/index.d.ts`; `bun run deploy:check` runs `cf deploy --prebuilt --dry-run` against `.cloudflare/output`.
- `bun run test:e2e` runs Playwright smoke checks against `.cloudflare/output` via `vite preview`; run `bun run build` first.

## Invariants

- Static SPA backed by `src/data/mock.ts` with no D1, backend, or real auth; never describe demo forms as production login.
- `package.json` `version` is authoritative, injected as `__APP_VERSION__` in Vite and Vitest (`vite.config.ts`, `vitest.config.ts`).
- `/api/live` runs via Vite middleware in dev and `assets/api/live.json` via `worker.js` in prod; preserve `{ status, version }` and `Cache-Control: no-store`.
- Cloudflare Worker `theme-dotty` (`cloudflare.config.ts`) serves Build Output v1 assets (`.cloudflare/output`) with SPA fallback (`runWorkerFirst: ["/api/live"]`).
- MVVM boundary: `src/viewmodels/` has no View/DOM imports and `src/pages/` stays thin; `src/models/`, `src/viewmodels/`, `src/lib/` hold logic.
- Preserve the cold-gray palette, squared frame/rounded-card hierarchy, pixel charts, and bilingual EN/ZH copy (`src/i18n/locales/`).
- Releases deploy only via [pipeline.yml](.github/workflows/pipeline.yml) (`deploy-cli: cf`, `B1` artifact `.cloudflare/output`) after `quality / Z1: Gate` passes; never run local `cf deploy`.
- Release authorization requires bumping `package.json` and `CHANGELOG.md`, pushing to `main`, and confirming `GET https://dotty.hexly.ai/api/live`.

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)).

- `L2 Runtime`: `N/A` (static assets on Cloudflare Worker); `L3 Integration`: `planned` (`/api/live` HTTP).
- `L1 Unit` enforces 90/90/90/85% on `src/models/`, `src/viewmodels/`, `src/lib/` (excl. `src/models/types.ts`) and rejects skipped/focused/empty runs.
