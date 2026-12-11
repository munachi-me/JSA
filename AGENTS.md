<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# JSA project notes

## What this repository is

JSA is a local-first analytics workspace built with Next.js 16 (App Router), React 19, and TypeScript strict mode. The repository root is the application. There are no `jsa-v*` version directories.

The analytical engine is `@munachi-me/numiq` 2.0.3. The visualization engine is `@munachi-me/numviz` 1.0.2. Do not add a second analytics or charting implementation.

## Commands

```bash
npm run dev
npm run build
npm run start
npm run lint
npm run typecheck
npm test
```

Run typecheck, lint, tests, and build before reporting completion.

## Architecture map

- `src/app/**/page.tsx` — thin Server Components with metadata.
- `src/app/layout.tsx` — root metadata, theme bootstrap, provider tree.
- `src/components/shell/AppShell.tsx` — navigation, dataset switcher, export, theme toggle.
- `src/components/<feature>/` — feature Client Components.
- `src/components/ui/primitives.tsx` — shared UI primitives.
- `src/lib/analytics/numiq.ts` — the only Numiq integration layer.
- `src/lib/analytics/chartData.ts` — turns analytical results into `ChartData`.
- `src/lib/analytics/insights.ts` — insight rules.
- `src/lib/engine/` — local dataset model, pipeline, filters, dashboard schema.
- `src/lib/providers/WorkspaceProvider.tsx` — workspace state and IndexedDB persistence.
- `src/lib/storage/idb.ts` — IndexedDB adapter.
- `src/components/charts/ChartView.tsx` — Numviz `Chart` wrapper.
- `src/components/charts/DataTableView.tsx` — Numviz `DataTable` wrapper.
- `src/components/charts/KpiCard.tsx` — Numviz `Metric` wrapper.

## Conventions

- TypeScript strict mode; avoid `any`.
- Server Components by default; `"use client"` only for state, effects, browser APIs, or Numviz.
- Do not import Numviz from a Server Component.
- Use `next/link` and `next/navigation`.
- Use existing primitives and CSS variables.
- Keep the original imported dataset immutable; cleaning steps return new datasets.
- Persist through `WorkspaceProvider` methods.
- Every interactive control must work.
- Test light and dark themes and 390 px / 1440 px layouts.

## Verification notes

- Vitest runs in Node with `vitest.config.mts`.
- Unit suite: 4 files, 22 tests.
- Browser checks were run with Chromium/Playwright against the dev server; the script is not committed.
- `npm audit` reports 0 vulnerabilities after upgrading Vitest to 5.x.

## Known limitations

- Data is local to the browser origin; no sync or accounts.
- Dashboard HTML export is a static Numviz-rendered snapshot; it does not include interactive filters or client-side recalculation.
- React rendering is not covered by the Vitest suite.
- Numviz determines supported chart types; do not add another chart library.
