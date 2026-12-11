# Architecture

JSA is a Next.js App Router application with a local-first data model. The browser owns the data; the server renders the application shell and route metadata. There is no JSA backend API and no file upload endpoint.

## Runtime shape

```text
Browser
  ├── Next.js App Router (React Server Components + Client Components)
  ├── WorkspaceProvider (React state + IndexedDB)
  ├── Numiq integration layer (analytics)
  └── Numviz React components (charts, tables, metrics)

Next.js server
  ├── Root layout, metadata, fonts, theme bootstrap script
  └── Static route shells and dynamic route parameters
```

The server does not read datasets. Dataset identifiers in URLs are browser-local keys. A dynamic route such as `/analysis/ds_abc123` is rendered as a shell; the client resolves the dataset from IndexedDB. If the identifier is unknown, the feature component renders an empty state rather than crashing.

## App Router structure

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `src/app/page.tsx` | Home, import, sample data, recent datasets, workflow links |
| `/dataset` | `src/app/dataset/page.tsx` | Dataset library and import |
| `/dataset/[id]` | `src/app/dataset/[id]/page.tsx` | Column profiles, type overrides, row preview |
| `/clean` | `src/app/clean/page.tsx` | Cleaning pipeline entry point |
| `/clean/[id]` | `src/app/clean/[id]/page.tsx` | Step builder and transformation flow |
| `/analysis` | `src/app/analysis/page.tsx` | Analysis workspace entry point |
| `/analysis/[id]` | `src/app/analysis/[id]/page.tsx` | Profiles, correlations, grouped analysis, KPIs |
| `/charts` | `src/app/charts/page.tsx` | Saved chart library |
| `/charts/[id]` | `src/app/charts/[id]/page.tsx` | Chart library for one dataset |
| `/chart-builder` | `src/app/chart-builder/page.tsx` | Chart builder entry point |
| `/chart-builder/[id]` | `src/app/chart-builder/[id]/page.tsx` | Chart builder for one dataset |
| `/insights` | `src/app/insights/page.tsx` | Insights entry point |
| `/insights/[id]` | `src/app/insights/[id]/page.tsx` | Rule-based findings for one dataset |
| `/dashboards` | `src/app/dashboards/page.tsx` | Dashboard library |
| `/dashboards/[id]` | `src/app/dashboards/[id]/page.tsx` | Dashboard canvas for one dataset |

Route-level conventions:

- Each `page.tsx` exports `metadata` for the page title and description.
- `src/app/layout.tsx` owns the root metadata, font, theme bootstrap, and provider tree.
- `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, and `src/app/not-found.tsx` provide the loading, recoverable error, fatal error, and 404 experiences.
- The list routes (`/dataset`, `/clean`, `/analysis`, `/charts`, `/chart-builder`, `/insights`, `/dashboards`) render an empty state when no dataset exists.
- Dynamic routes use the browser-local dataset identifier and fall back to the same empty state when the identifier is unknown.

## Server and Client Components

**Server Components**

- `src/app/layout.tsx` — metadata, viewport, theme bootstrap, provider composition.
- All `src/app/**/page.tsx` files — metadata and feature-component composition.
- `src/app/not-found.tsx`, `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`.

**Client Components**

Every feature component that uses state, effects, browser APIs, IndexedDB, or Numviz is marked with `"use client"`:

- `src/components/shell/AppShell.tsx` — navigation, dataset switcher, theme toggle, export menu.
- `src/components/brand/Logo.tsx` — theme-aware logo mark and sidebar lockup.
- `src/components/home/HomePage.tsx` — file input, drag-and-drop, sample loading.
- `src/components/dataset/DatasetPage.tsx` — profiling and preview tables.
- `src/components/clean/*` — pipeline editor and step forms.
- `src/components/analysis/*` — analysis builder, KPI editor, correlation.
- `src/components/charts/*` — Numviz chart, table, and metric wrappers.
- `src/components/insights/*` — insight cards and actions.
- `src/components/dashboards/*` — dashboard grid and widget configuration.
- `src/lib/providers/*` — workspace, theme, dialog, and toast providers.

The boundary is deliberately conservative: the server renders the shell and metadata, while data-dependent work happens on the client. This keeps the first paint fast without shipping data-processing code that cannot run on the server.

## Application layers

```text
Presentation
  src/components/**
  src/app/**

State and orchestration
  src/lib/providers/WorkspaceProvider.tsx
  src/lib/providers/ThemeProvider.tsx
  src/lib/providers/ToastProvider.tsx
  src/lib/providers/DialogProvider.tsx

Analytics integration
  src/lib/analytics/numiq.ts
  src/lib/analytics/insights.ts
  src/lib/analytics/numvizConfig.ts
  src/lib/analytics/dashboardExport.ts

Local domain engine
  src/lib/engine/dataset.ts
  src/lib/engine/pipeline.ts
  src/lib/engine/steps.ts
  src/lib/engine/filters.ts
  src/lib/analytics/chartData.ts
  src/lib/engine/types.ts

Visualization wrappers
  src/components/charts/ChartView.tsx
  src/components/charts/DataTableView.tsx
  src/components/charts/KpiCard.tsx
  src/components/charts/MiniCharts.tsx

Persistence
  src/lib/storage/idb.ts
```

The domain engine is deliberately thin. It owns JSA-specific concepts that Numiq does not model directly: stable column identifiers, the cleaning-step registry, the chart specification, dashboard layout, and the workspace document shape. It delegates statistical work and rendering to the published packages.

## Data flow

```text
File or sample data
      │
      ▼
parseTextToDataset()  ── Numiq parseDelimited / parseJSON
      │
      ▼
WorkspaceEntry (source dataset + pipeline + saved work)
      │
      ├── runPipeline() ── local immutable cleaning steps
      │        │
      │        ▼
      │   WorkspaceDataset (cleaned columns and rows)
      │
      ├── describeColumn() / aggregate() / runAnalysis() / computeKpi()
      │        │
      │        ▼
      │   Numiq Dataset, describe(), groupBy().aggregate(), correlation
      │
      ├── buildChartData()
      │        │
      │        ▼
      │   ChartData (points, series, table rows, KPI value)
      │
      ├── buildInsights()
      │        │
      │        ▼
      │   Insight[] with evidence and limitations
      │
      └── buildDashboardHtml()
               │
               ▼
          Standalone HTML (Numviz SVG charts, tables, metric cards)
```

`WorkspaceProvider` converts a stored source dataset and its pipeline into a `WorkspaceDataset` on every relevant change. Feature components consume that derived object. Saved analyses, KPIs, charts, dashboards, and insights are stored alongside the pipeline in the same workspace entry.

## Numiq integration

`src/lib/analytics/numiq.ts` is the only module that imports Numiq. It provides:

- `toNumiqDataset(dataset)` — converts JSA's columnar `Dataset` into a Numiq `Dataset`, cached in a `WeakMap` per dataset object. It uses `createDataset(rows, { columns, name, normalization: { inferTypes: false } })` so JSA's inferred types are preserved.
- `parseTextToDataset(text, name, format)` — uses `parseDelimited` or `parseJSON`, maps Numiq warnings into JSA warnings, and returns a JSA dataset.
- `describeColumn`, `describeCategorical`, `modeOfColumn` — use Numiq's `describe()` profile.
- `aggregate` — uses `groupBy(...).aggregate(...)` with Numiq aggregate specifications.
- `runAnalysis` — combines grouping, aggregation, sorting, and limits.
- `computeKpi` — evaluates numerator and denominator parts and formats the ratio.
- `correlation` — uses `pearsonCorrelation` and `tCdf` for the two-tailed p-value.
- `periodKeys` — uses `periodStart` and `periodLabel`.
- `flagOutlierValues` — uses `detectOutliers` with the IQR method.
- `datasetToCsv`, `datasetToJson`, `datasetToObjects` — use `toCSV` and `toObjects`.

The integration layer exposes JSA types, not Numiq internals, so feature components do not depend on package internals. If Numiq changes an internal API, only this file changes.

## Numviz integration

`src/lib/analytics/numvizConfig.ts` translates a JSA `ChartSpec` plus `ChartData` into a Numviz `ChartConfig`. `src/components/charts/ChartView.tsx` renders `<Chart {...config} />` from `@munachi-me/numviz/react`. The mapping covers these JSA chart types:

| JSA type | Numviz type |
| --- | --- |
| `bar` | `bar` |
| `hbar` | `horizontal-bar` |
| `line` | `line` |
| `area` | `area` |
| `pie` | `pie` |
| `donut` | `doughnut` |
| `stacked` | `stacked-bar` |
| `grouped` | `grouped-bar` |
| `scatter` | `scatter` |
| `histogram` | `histogram` |

The wrapper passes theme mode, palette, legend, labels, tooltip, animation, height, axis titles, and an accessible label. `DataTableView` wraps Numviz `DataTable` and `KpiCard` wraps Numviz `Metric`.

Numviz is imported only in Client Components. The package is browser-oriented and must not be pulled into a Server Component.

## How analytical results reach visualization

1. A feature component calls the Numiq integration layer with a `WorkspaceDataset`.
2. Numiq returns plain values: descriptive profiles, grouped rows, correlation coefficients, KPI values, or insight evidence.
3. The local `chartData` module converts those values into a `ChartData` union (`points`, `multi`, `scatter`, `histogram`, `table`, or `kpi`).
4. `ChartView` converts `ChartData` plus `ChartSpec` into a Numviz `ChartConfig`.
5. Numviz renders the SVG chart or HTML table.
6. Dashboard widgets reuse the same `ChartView`, `DataTableView`, and `KpiCard` components, so a chart looks and calculates the same in the library and on a dashboard.

This is why charts and KPI cards always show calculated values rather than hard-coded placeholders.

## Persistence

`src/lib/storage/idb.ts` provides an IndexedDB adapter with an idempotent object store. `WorkspaceProvider`:

- Opens the store in an effect.
- Loads saved entries and marks the workspace ready.
- Debounces writes for normal edits.
- Persists imports and sample loads immediately so a fast refresh does not lose the new dataset.
- Reports storage failures through a banner instead of silently discarding work.

Data is keyed to the browser origin. A different host or port is a different origin and will not see the same datasets.

## Fonts

The root layout loads Inter with `next/font/google`, exposes it as the `--font-inter` CSS variable, and `globals.css` uses it through `--font-sans`. This provides self-hosted font files with `display: swap`, avoids layout shift, and keeps the chart typography consistent.

## Theming and hydration

`src/app/layout.tsx` includes a small inline script that applies the stored theme before paint. The `<html>` element uses `suppressHydrationWarning` because the script sets `data-theme` and `color-scheme` before React hydrates. `ThemeProvider` reads the resolved theme after mount and keeps the toggle in sync. This avoids a flash of the wrong theme and avoids hydration mismatches.

## Error handling

- Route-level `error.tsx` catches render errors in the app shell and offers a retry.
- `global-error.tsx` handles failures in the root layout.
- `not-found.tsx` handles unknown routes.
- Feature-level errors are shown with `InlineAlert` and toast notifications.
- Storage failures are shown in a persistent banner with the underlying message.
- Unknown dataset identifiers render a clear empty state with an import action.

## Design constraints

- No second analytics engine. Numiq owns supported calculations.
- No second chart renderer. Numviz owns supported visualizations.
- No server-side dataset storage.
- No secrets in source control.
- No decorative controls. Every visible action is wired.
