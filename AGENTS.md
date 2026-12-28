# Dotty

Pixel-brutalist React dashboard template (Vite, Tailwind/Radix, i18next, Recharts) hosted as a static SPA at `https://dotty.hexly.ai`.
Docs: [README](README.md) · [Accessibility Audit](docs/accessibility-audit.md) · [CHANGELOG](CHANGELOG.md) · [Retrospective](Retrospective.md)

## Commands & Pitfalls

- Local dev: `https://dotty.dev.hexly.ai` (`127.0.0.1:7002`, not `7017`) via `bun run dev` or `cf dev`; no `.env` or backend credentials required.
- `bun run build` (`cf build`) emits Build Output v1 to `.cloudflare/output/v1/workers/default/` (including `assets/live.json`, `_headers`, and `_redirects`); `bun run typecheck` (`cf workers types && bun check --no-script -p tsconfig.app.json && bun check --no-script -p tsconfig.node.json && bun check --no-script -p tsconfig.test.json`) alone does not build the SPA.
- `bun run check` runs `bun fmt --check --no-script`, `bun lint --no-script --max-warnings=0`, and `bun run typecheck`.
- `bun run test` / `bun run test:coverage` run `bun test` with `jsdom` preloaded in `src/test/setup.ts` (`root = "./src/test"` keeps `tests/e2e/` out of unit runs); `src/test/setup.ts` sets `document.visibilityState = "visible"` and stubs `window.matchMedia`.
- `bun run cf:typegen` runs `cf workers types` into `.cloudflare/types/index.d.ts`; `bun run deploy:check` runs `cf deploy --prebuilt --dry-run` against `.cloudflare/output`.
- `bun run test:e2e` runs Playwright smoke checks against `.cloudflare/output` via `vite preview`; run `bun run build` first.

## Invariants

- Static SPA backed by `src/data/mock.ts` with no D1, backend, or real auth; never describe demo forms as production login.
- `package.json` `version` is authoritative, injected as `__APP_VERSION__` in Vite (`vite.config.ts`).
- For `/live.json` and monitoring setup, use `system1-live`. Static `assets/live.json` is served directly by Cloudflare Static Assets (0 Worker invocation, no Worker entrypoint) with `Cache-Control: no-store` and `X-Robots-Tag: noindex`; legacy `/api/live` returns `301 -> /live.json` via `public/_redirects`.
- Cloudflare Static Assets app `theme-dotty` (`cloudflare.config.ts`) serves Build Output v1 assets (`.cloudflare/output`) with SPA fallback.
- MVVM boundary: `src/viewmodels/` has no View/DOM imports and `src/pages/` stays thin; `src/models/`, `src/viewmodels/`, `src/lib/` hold logic.
- Preserve the cold-gray palette, squared frame/rounded-card hierarchy, pixel charts, and bilingual EN/ZH copy (`src/i18n/locales/`).
- Releases deploy only via [pipeline.yml](.github/workflows/pipeline.yml) (`deploy-cli: cf`, `B1` artifact `.cloudflare/output`) after `quality / Z1: Gate` passes; never run local `cf deploy`.
- Release authorization requires bumping `package.json` and `CHANGELOG.md`, pushing to `main`, and confirming `GET https://dotty.hexly.ai/live.json` (`200`) and `GET https://dotty.hexly.ai/api/live` (`301 -> /live.json`).

## Quality Exceptions

Follows `system1-quality` ([quality-slots.yml](.github/workflows/quality-slots.yml)).

- `L2 Runtime`: `N/A` (static assets on Cloudflare Worker); `L3 Integration`: `planned` (`/api/live` HTTP).
- `L1 Unit` uses `base-ci` `bun-test` (`lcov_gate.ts`) to enforce aggregate 90% lines / 90% functions on `src/models/`, `src/viewmodels/`, `src/lib/` (excl. `src/models/types.ts`) with unimported-file detection; Bun 1.5 `lcov.info` emits no `BRF/BRH` branch records and ignores `/* v8 ignore */`.
- `bun lint` replaces Biome (`biome.json`) without Biome's CSS/HTML lint rules or `performance/noDelete`; secret scanning (`security/noSecrets`) is handled by G1 `gitleaks`. `S2` runs `bun-lint-fmt` with `install-deps: "false"`, and `.githooks/pre-commit` enforces `gitleaks`, `bun fmt --staged`, `bun lint --staged`, and index-snapshot `bun check -b` + `test:coverage`.
