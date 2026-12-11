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

JSA is one unified Next.js 16 application with a public marketing and documentation site and a local-first analytics workspace. The public site lives under `src/app/(site)`; the workspace lives under `src/app/app` and is served at `/app`. Both surfaces share one design system, one theme provider, and one deployment. The repository root is the application; there are no `jsa-v*` version directories.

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

- `src/app/(site)/` — public pages, docs index, docs article, and public layout.
- `src/app/app/` — workspace routes, including datasets, clean, analysis, visualizations, insights, reports, and settings.
- `src/app/layout.tsx` — root metadata, theme bootstrap, provider tree.
- `src/app/(site)/layout.tsx` — public header, footer, skip link, and main landmark.
- `src/app/app/layout.tsx` — workspace shell.
- `src/components/site/` — public header, footer, docs navigation/article, marketing sections, and CTA.
- `src/components/shell/AppShell.tsx` — workspace navigation, dataset switcher, export, theme toggle.
- `src/components/<feature>/` — workspace feature Client Components.
- `src/components/settings/SettingsPage.tsx` — theme controls and local workspace summary.
- `src/components/ui/primitives.tsx` — shared UI primitives.
- `src/components/ui/ButtonLink.tsx` — typed link styled as a button for public pages.
- `src/components/ui/ThemeToggle.tsx` — shared theme toggle.
- `src/lib/site/content.ts` — typed public copy, navigation, features, examples, changelog, roadmap.
- `src/lib/site/metadata.ts` — canonical and social metadata helper.
- `src/lib/site/docs/` — typed documentation modules and helpers.
- `src/lib/analytics/numiq.ts` — the only Numiq integration layer.
- `src/lib/analytics/numvizConfig.ts` — Numviz chart configuration.
- `src/lib/analytics/chartData.ts` — turns analytical results into `ChartData`.
- `src/lib/analytics/insights.ts` — insight rules.
- `src/lib/engine/` — local dataset model, pipeline, filters, report/dashboard schema.
- `src/lib/providers/WorkspaceProvider.tsx` — workspace state and IndexedDB persistence.
- `src/lib/storage/idb.ts` — IndexedDB adapter.
- `src/components/charts/ChartView.tsx` — Numviz `Chart` wrapper.
- `src/components/charts/DataTableView.tsx` — Numviz `DataTable` wrapper.
- `src/components/charts/KpiCard.tsx` — Numviz `Metric` wrapper.

## Conventions

- TypeScript strict mode; avoid `any`.
- Server Components by default; `"use client"` only for state, effects, browser APIs, `usePathname`, or Numviz.
- Do not import Numviz from a Server Component.
- Use `next/link` and `next/navigation`.
- Public pages use `pageMetadata()` and the `site-` CSS classes.
- Workspace routes use the `/app` prefix and the existing app shell.
- Add legacy URL redirects in `next.config.ts`.
- Use existing primitives and CSS variables.
- Keep the original imported dataset immutable; cleaning steps return new datasets.
- Persist through `WorkspaceProvider` methods.
- Every interactive control must work.
- Test light and dark themes and 390 px / 1440 px layouts.
- Keep public content in `src/lib/site/content.ts` and `src/lib/site/docs/` in sync with `README.md` and `docs/`.

## Verification notes

- Vitest runs in Node with `vitest.config.mts`.
- Unit suite: 4 files, 22 tests.
- Production build: 37 pages across public, docs, and workspace routes.
- Browser checks are run with Chromium/Playwright against the production server; the script is not committed.
- Browser checks cover all public and workspace routes, redirects, 404, docs search, themes, mobile navigation, and sample-data import.
- `npm audit` reports 0 vulnerabilities after upgrading Vitest to 5.x.

## Known limitations

- Data is local to the browser origin; no sync or accounts.
- Report HTML export is a static Numviz-rendered snapshot; it does not include interactive filters or client-side recalculation.
- React rendering is not covered by the Vitest suite.
- Numviz determines supported chart types; do not add another chart library.
