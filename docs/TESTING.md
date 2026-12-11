# Testing and verification

JSA uses Vitest for pure-logic tests and browser checks for rendering, navigation, documentation search, and responsive behaviour. The public site and workspace are verified together because they ship as one application.

## Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Unit suite

The Vitest configuration is `vitest.config.mts`. Tests run in a Node environment with the `@` alias mapped to `src`. The include pattern is `src/**/*.test.ts`.

Current suite:

| File | Tests | Covers |
| --- | --- | --- |
| `src/lib/engine/__tests__/analytics.test.ts` | 10 | Descriptive profiles, grouping and aggregation, filtered/sorted/limited analyses, ratio KPIs, Pearson correlation, date bucketing, IQR outlier flags, chart data, shared Numviz config mapping, evidence-based insights |
| `src/lib/engine/__tests__/pipeline.test.ts` | 6 | Row filtering, median fill, calculated columns, deduplication, sorting with missing values, per-step pipeline reporting |
| `src/lib/engine/__tests__/dashboard.test.ts` | 3 | Non-overlapping placement, component addition and validation, rejection of components without required references |
| `src/lib/analytics/__tests__/numiq.test.ts` | 3 | CSV parsing into a typed dataset, CSV round-trip, JSON row-object export |

Latest verification: **4 files passed, 22 tests passed**.

The tests use the real Numiq package. They do not mock the analytical engine.

## Type checking

`npm run typecheck` runs `tsc --noEmit`. The project uses strict mode, `noImplicitOverride`, `noFallthroughCasesInSwitch`, and `forceConsistentCasingInFileNames`.

## Linting

`npm run lint` runs ESLint 9 with `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`. The configuration also rejects `any` and unused variables.

## Production build

`npm run build` runs the Next.js production build with Turbopack. The latest verification produced:

- 43 generated pages across public, documentation, and workspace routes.
- Static public pages and static documentation articles.
- Dynamic workspace routes for dataset-specific pages.
- No type errors.
- No build errors.

Routes in the build output:

```text
○ /
○ /_not-found
○ /about
○ /app
○ /app/analysis
ƒ /app/analysis/[id]
○ /app/clean
ƒ /app/clean/[id]
○ /app/datasets
ƒ /app/datasets/[id]
○ /app/insights
ƒ /app/insights/[id]
○ /app/reports
ƒ /app/reports/[id]
○ /app/settings
○ /app/visualizations
ƒ /app/visualizations/[id]
○ /app/visualizations/builder
ƒ /app/visualizations/builder/[id]
○ /changelog
○ /contact
○ /contributing
○ /docs
● /docs/[slug]
○ /examples
○ /features
○ /icon.svg
○ /opengraph-image
○ /pricing
○ /roadmap
○ /robots.txt
○ /sitemap.xml
```

The documentation route prerenders every slug listed in `src/lib/site/docs/`.

## Browser verification

Browser checks are run against the production server with Chromium and a temporary Playwright script. The script is not committed as an automated end-to-end suite.

The checks cover:

- Direct navigation to every public route and every workspace route.
- Page titles for every route.
- Public navigation, active route states, and mobile navigation.
- Documentation search, grouped navigation, mobile docs disclosure, previous/next links, direct article URLs, tutorial articles, core concepts, and on-page tables of contents.
- Legacy redirects: `/dataset` → `/app/datasets`, `/releases` → `/changelog`, `/docs/charts` → `/docs/visualizations`, `/docs/dashboards` → `/docs/reports`.
- The shared 404 page for unknown routes.
- Workspace empty states for `/app/datasets`, `/app/clean`, `/app/analysis`, `/app/visualizations`, `/app/insights`, and `/app/reports`.
- Unknown dataset identifiers in dynamic workspace routes.
- No horizontal overflow at 390 × 844 and 1440 × 1000.
- Light and dark theme persistence, including the themed scrollbar color and thin scrollbar width.
- Sample-data import and navigation through the main workspace routes.
- No browser console errors on the tested routes, apart from the expected 404 response for the unknown-route check.

The final run should be repeated after any route, metadata, documentation, or package change.

## What is not covered

- React component rendering is not covered by the Vitest suite. The suite runs in Node and tests pure logic.
- There is no automated end-to-end test suite in the repository.
- Coverage is not measured.
- IndexedDB quota exhaustion and private-mode restrictions are handled in code but not simulated in tests.
- Numviz visual regression is not tested. Chart rendering is verified by the presence of SVG output and by browser inspection.
- Public site copy is verified by route rendering and manual review, not by snapshot tests.

## Adding tests

1. Put pure-logic tests next to the module under `__tests__/`.
2. Use the `@` alias for imports.
3. Prefer real datasets and the real Numiq package over mocks.
4. Keep tests deterministic: no timers, no network, no IndexedDB unless the test is explicitly about persistence.
5. Run `npx vitest run <file>` while iterating.

Example:

```ts
import { describe, expect, it } from "vitest";
import { aggregate } from "@/lib/analytics/numiq";
import { createDataset } from "@/lib/engine/dataset";

describe("aggregate", () => {
  it("sums a numeric column by group", () => {
    const dataset = createDataset({
      name: "test",
      header: ["region", "revenue"],
      rows: [
        ["North", 100],
        ["South", 200],
        ["North", 300],
      ],
    });

    const result = aggregate(dataset, {
      groupBy: [dataset.columns[0].id],
      measures: [{ column: dataset.columns[1].id, op: "sum" }],
    });

    expect(result.rows).toHaveLength(2);
  });
});
```

## Verifying a release

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

Then open the production server and check:

- Public home, features, docs index, a docs article, examples, changelog, roadmap, about, contact, pricing, and contributing.
- Docs search and mobile docs navigation.
- Workspace home import and sample data.
- Dataset explorer.
- Clean pipeline preview and apply.
- Analysis profiles, grouping, and KPI.
- Visualization builder and saved charts.
- Insights actions.
- Report add/edit, JSON export/import, standalone HTML export, and print.
- Light and dark themes.
- Mobile navigation at a narrow viewport.
- Legacy redirects and the shared 404 page.
