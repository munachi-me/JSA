# Testing and verification

JSA uses Vitest for pure-logic tests and manual browser checks for rendering, navigation, and responsive behaviour.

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

Result during the migration verification: **4 files passed, 22 tests passed**.

The tests use the real Numiq package. They do not mock the analytical engine.

## Type checking

`npm run typecheck` runs `tsc --noEmit`. The project uses strict mode, `noImplicitOverride`, `noFallthroughCasesInSwitch`, and `forceConsistentCasingInFileNames`.

## Linting

`npm run lint` runs ESLint 9 with `eslint-config-next/core-web-vitals` and `eslint-config-next/typescript`. The configuration also rejects `any` and unused variables.

## Production build

`npm run build` runs the Next.js production build with Turbopack. The migration verification produced:

- 13 static routes generated.
- Dynamic routes for dataset-specific pages.
- No type errors.
- No build errors.

Routes in the build output:

```text
○ /
○ /_not-found
○ /analysis
ƒ /analysis/[id]
○ /chart-builder
ƒ /chart-builder/[id]
○ /charts
ƒ /charts/[id]
○ /clean
ƒ /clean/[id]
○ /dashboards
ƒ /dashboards/[id]
○ /dataset
ƒ /dataset/[id]
○ /icon.svg
○ /insights
ƒ /insights/[id]
○ /robots.txt
○ /sitemap.xml
```

## Browser verification

Browser checks were run against the development server with Chromium. They covered:

- Direct navigation to every route, including dynamic routes with unknown dataset ids.
- Page titles for every route.
- No horizontal overflow at 390 × 844 and 1440 × 900.
- Mobile navigation drawer open/close and navigation to Analysis.
- Light and dark theme toggle.
- File import of a small CSV.
- Clean pipeline step (filter rows) with a condition.
- CSV export of the cleaned dataset, including row count.
- Chart builder live preview rendering SVG output.
- Insights generation with findings.
- Dashboard creation, adding a chart component, and rendering the chart.
- No browser console errors on the tested routes. The only observed error was the expected 404 response for an unknown URL.

These browser checks were executed manually with a temporary Playwright script and are not committed as an automated end-to-end suite.

## What is not covered

- React component rendering is not covered by the Vitest suite. The suite runs in Node and tests pure logic.
- There is no automated end-to-end test suite in the repository.
- Coverage is not measured.
- IndexedDB quota exhaustion and private-mode restrictions are handled in code but not simulated in tests.
- Numviz visual regression is not tested. Chart rendering is verified by the presence of SVG output and by browser inspection.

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

- Home import and sample data.
- Dataset explorer.
- Clean pipeline preview and apply.
- Analysis profiles, grouping, and KPI.
- Chart builder and saved charts.
- Insights actions.
- Dashboard add/edit, JSON export/import, standalone HTML export, and print.
- Light and dark themes.
- Mobile navigation at a narrow viewport.
