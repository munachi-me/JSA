# Architecture

JSA is one Next.js App Router application with two connected surfaces: a public marketing and documentation site at `/`, and a browser-local analytics workspace under `/app`. The browser owns the workspace data; the server renders the application shell and route metadata. There is no JSA backend API and no file upload endpoint.

## Runtime shape

```text
Browser
  ├── Next.js App Router (React Server Components + Client Components)
  ├── Public site layout (header, footer, docs navigation)
  ├── WorkspaceProvider (React state + IndexedDB)
  ├── Numiq integration layer (analytics)
  └── Numviz React components (charts, tables, metrics)

Next.js server
  ├── Root layout, metadata, fonts, theme bootstrap script
  ├── Public route rendering and typed documentation pages
  └── Static route shells and dynamic route parameters
```

The server does not read datasets. Dataset identifiers in URLs are browser-local keys. A dynamic workspace route such as `/app/analysis/ds_abc123` is rendered as a shell; the client resolves the dataset from IndexedDB. If the identifier is unknown, the feature component renders an empty state rather than crashing.

## App Router structure

### Public site

| Route | File | Purpose |
| --- | --- | --- |
| `/` | `src/app/(site)/page.tsx` | Product home, workflow, engine boundaries, CTA |
| `/features` | `src/app/(site)/features/page.tsx` | Capability catalogue |
| `/docs` | `src/app/(site)/docs/page.tsx` | Documentation index with grouped navigation |
| `/docs/[slug]` | `src/app/(site)/docs/[slug]/page.tsx` | Static documentation article |
| `/examples` | `src/app/(site)/examples/page.tsx` | Worked analysis examples |
| `/changelog` | `src/app/(site)/changelog/page.tsx` | Release history |
| `/roadmap` | `src/app/(site)/roadmap/page.tsx` | Product direction and current limits |
| `/about` | `src/app/(site)/about/page.tsx` | Product principles and origin |
| `/contact` | `src/app/(site)/contact/page.tsx` | Support and project links |
| `/pricing` | `src/app/(site)/pricing/page.tsx` | Open-source and deployment model |
| `/contributing` | `src/app/(site)/contributing/page.tsx` | Contribution workflow |

### Workspace

| Route | File | Purpose |
| --- | --- | --- |
| `/app` | `src/app/app/page.tsx` | Workspace overview, import, sample data, recent datasets |
| `/app/datasets` | `src/app/app/datasets/page.tsx` | Dataset library and import |
| `/app/datasets/[id]` | `src/app/app/datasets/[id]/page.tsx` | Column profiles, type overrides, row preview |
| `/app/clean` | `src/app/app/clean/page.tsx` | Cleaning pipeline entry point |
| `/app/clean/[id]` | `src/app/app/clean/[id]/page.tsx` | Step builder and transformation flow |
| `/app/analysis` | `src/app/app/analysis/page.tsx` | Analysis workspace entry point |
| `/app/analysis/[id]` | `src/app/app/analysis/[id]/page.tsx` | Profiles, correlations, grouped analysis, KPIs |
| `/app/visualizations` | `src/app/app/visualizations/page.tsx` | Saved visualization library |
| `/app/visualizations/[id]` | `src/app/app/visualizations/[id]/page.tsx` | Visualization library for one dataset |
| `/app/visualizations/builder` | `src/app/app/visualizations/builder/page.tsx` | Chart builder entry point |
| `/app/visualizations/builder/[id]` | `src/app/app/visualizations/builder/[id]/page.tsx` | Chart builder for one dataset |
| `/app/insights` | `src/app/app/insights/page.tsx` | Insights entry point |
| `/app/insights/[id]` | `src/app/app/insights/[id]/page.tsx` | Rule-based findings for one dataset |
| `/app/reports` | `src/app/app/reports/page.tsx` | Report library |
| `/app/reports/[id]` | `src/app/app/reports/[id]/page.tsx` | Report canvas for one dataset |
| `/app/settings` | `src/app/app/settings/page.tsx` | Theme preference, local storage status, workspace totals |

### Route-level conventions

- Each `page.tsx` exports `metadata` for the page title and description.
- `src/app/layout.tsx` owns the root metadata, font, theme bootstrap, and provider tree.
- `src/app/(site)/layout.tsx` composes the public shell: `SiteHeader`, `SiteFooter`, skip link, and main landmark.
- `src/app/app/layout.tsx` composes `AppShell`, which owns the sidebar, dataset switcher, export menu, theme toggle, and workspace navigation.
- `src/app/loading.tsx`, `src/app/app/loading.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`, and `src/app/not-found.tsx` provide loading, recoverable error, fatal error, and 404 experiences.
- The workspace list routes render a shared `NoDataset` header and empty state when no dataset exists.
- Dynamic workspace routes use the browser-local dataset identifier and fall back to the same empty state when the identifier is unknown.
- Legacy workspace URLs redirect permanently to `/app` routes in `next.config.ts`. `/releases` redirects to `/changelog`.

## Server and Client Components

**Server Components**

- `src/app/layout.tsx` — metadata, viewport, theme bootstrap, provider composition.
- `src/app/(site)/layout.tsx` and all public `page.tsx` files — metadata, content composition, documentation rendering.
- `src/app/app/layout.tsx` and workspace `page.tsx` files — metadata and feature-component composition.
- `src/app/not-found.tsx`, `src/app/loading.tsx`, `src/app/error.tsx`, `src/app/global-error.tsx`.
- `src/app/opengraph-image.tsx`, `src/app/robots.ts`, `src/app/sitemap.ts`.
- `src/components/site/SiteFooter.tsx`, `DocsArticle.tsx`, and the static marketing sections.

**Client Components**

Every component that uses state, effects, browser APIs, IndexedDB, `usePathname`, or Numviz is marked with `"use client"`:

- `src/components/site/SiteHeader.tsx` — responsive navigation and active route state.
- `src/components/site/DocsNav.tsx` — search, grouping, and mobile docs menu.
- `src/components/shell/AppShell.tsx` — navigation, dataset switcher, theme toggle, export menu.
- `src/components/brand/Logo.tsx` — theme-aware logo mark and lockup.
- `src/components/home/HomePage.tsx` — file input, drag-and-drop, sample loading.
- `src/components/dataset/DatasetPage.tsx` — profiling and preview tables.
- `src/components/clean/*` — pipeline editor and step forms.
- `src/components/analysis/*` — analysis builder, KPI editor, correlation.
- `src/components/charts/*` — Numviz chart, table, and metric wrappers.
- `src/components/insights/*` — insight cards and actions.
- `src/components/dashboards/*` — report grid and widget configuration.
- `src/components/settings/SettingsPage.tsx` — theme controls and local workspace summary.
- `src/lib/providers/*` — workspace, theme, dialog, and toast providers.

The boundary is deliberately conservative: the server renders public content, route shells, and metadata, while data-dependent work happens on the client. This keeps the first paint fast without shipping data-processing code that cannot run on the server.

## Application layers

```text
Public presentation
  src/app/(site)/
  src/components/site/
  src/lib/site/content.ts
  src/lib/site/metadata.ts
  src/lib/site/docs/

Workspace presentation
  src/app/app/
  src/components/{analysis,brand,charts,clean,dashboards,dataset,home,insights,settings,shared,shell,ui}/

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

The domain engine is deliberately thin. It owns JSA-specific concepts that Numiq does not model directly: stable column identifiers, the cleaning-step registry, the chart specification, report layout, and the workspace document shape. It delegates statistical work and rendering to the published packages.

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

`WorkspaceProvider` converts a stored source dataset and its pipeline into a `WorkspaceDataset` on every relevant change. Feature components consume that derived object. Saved analyses, KPIs, charts, reports, and insights are stored alongside the pipeline in the same workspace entry.

## Documentation system

Public documentation is data-driven and typed:

- `src/lib/site/docs/types.ts` defines `DocPage`, `DocSection`, `DocGroup`, and the group order.
- `src/lib/site/docs/start.ts`, `tutorials.ts`, `workspace-data.ts`, `workspace-analysis.ts`, `workspace-reporting.ts`, `reference-platform.ts`, and `reference-contributing.ts` hold the article content.
- `src/lib/site/docs/index.ts` combines the modules into `DOCS`, `DOCS_BY_SLUG`, and `DOC_GROUPS`. The docs route computes previous/next links, and `DocsNav` groups articles by `DocPage.group`.
- `src/app/(site)/docs/[slug]/page.tsx` uses `generateStaticParams` to prerender every article and `generateMetadata` for per-article SEO.
- `DocsNav` adds client-side search and a mobile disclosure menu; the article body remains server-rendered.

When changing product behavior, update the relevant docs module and the corresponding file under `docs/`. The README and the in-app documentation should describe the same implementation.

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
6. Report widgets reuse the same `ChartView`, `DataTableView`, and `KpiCard` components, so a chart looks and calculates the same in the library and in a report.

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

The public header, public footer, workspace shell, charts, and settings page all consume the same theme tokens. There is no separate marketing theme.

## Error handling

- Route-level `error.tsx` catches render errors and offers a retry plus links to the public site and workspace.
- `global-error.tsx` handles failures in the root layout.
- `not-found.tsx` renders the public shell with links back to `/` and `/app`.
- Feature-level errors are shown with `InlineAlert` and toast notifications.
- Storage failures are shown in a persistent banner with the underlying message.
- Unknown dataset identifiers render a clear empty state with an import action.

## Design constraints

- No second analytics engine. Numiq owns supported calculations.
- No second chart renderer. Numviz owns supported visualizations.
- No server-side dataset storage.
- No secrets in source control.
- No decorative controls. Every visible action is wired.
- The public site and workspace share one design system and one deployment.
