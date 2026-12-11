# Package integration: Numiq and Numviz

JSA uses two published packages with different responsibilities. They are installed as normal npm dependencies and are not forked, copied, or modified.

| Package | Version | Role |
| --- | --- | --- |
| `@munachi-me/numiq` | 2.0.3 | Analytical engine: parsing, dataset profiles, aggregation, correlation, outliers, period helpers, export |
| `@munachi-me/numviz` | 1.0.2 | Visualization engine: SVG charts, data tables, metric cards, React bindings |

## Installation

```bash
npm install @munachi-me/numiq@2.0.3 @munachi-me/numviz@1.0.2
```

Both packages are declared in `package.json` and resolved by `package-lock.json`:

```json
{
  "dependencies": {
    "@munachi-me/numiq": "2.0.3",
    "@munachi-me/numviz": "1.0.2"
  }
}
```

They have no runtime dependencies of their own. Numviz declares React as an optional peer dependency (`>=18`), which JSA satisfies with React 19.3. Pin exact versions until an upgrade has been verified against the integration tests and the production build.

## Numiq

### Responsibilities in JSA

- Parse CSV, TSV, and JSON text.
- Build a typed, immutable `Dataset`.
- Profile columns with `describe()`.
- Group and aggregate rows.
- Compute Pearson correlation and two-tailed p-values.
- Detect IQR outliers.
- Produce calendar period labels.
- Export rows as CSV or plain objects.

### Imports used

```ts
import {
  createDataset,
  max,
  mean,
  median,
  min,
  nunique,
  parseDelimited,
  parseJSON,
  pearsonCorrelation,
  periodLabel,
  periodStart,
  sum,
  tCdf,
  toCSV,
  toObjects,
  useSampleDataset,
  detectOutliers,
  type AggregateSpec,
  type Dataset as NumiqDataset,
  type Row as NumiqRow,
} from "@munachi-me/numiq";
```

All of these are used in `src/lib/analytics/numiq.ts`. The package root is browser-safe. The Node-only `loadCSV`, `loadTSV`, and `loadJSON` file loaders are intentionally not used because JSA reads files through the browser `File` API and parses text in memory.

### Dataset conversion

JSA stores columns by stable identifier (`c0`, `c1`, …). Numiq stores row objects keyed by column name. `toNumiqDataset` bridges the two and caches the result per dataset object:

```ts
import { createDataset as createNumiqDataset } from "@munachi-me/numiq";
import type { Dataset as NumiqDataset, Row as NumiqRow } from "@munachi-me/numiq";

function toNumiqRows(dataset: Dataset): NumiqRow[] {
  const rows: NumiqRow[] = [];
  for (let index = 0; index < dataset.rowCount; index += 1) {
    const row: NumiqRow = {};
    for (const column of dataset.columns) {
      row[column.name] = dataset.data[column.id]?.[index] ?? null;
    }
    rows.push(row);
  }
  return rows;
}

export function toNumiqDataset(dataset: Dataset): NumiqDataset {
  return createNumiqDataset(toNumiqRows(dataset), {
    columns: dataset.columns.map((column) => column.name),
    name: dataset.name,
    normalization: { inferTypes: false },
  });
}
```

`normalization: { inferTypes: false }` preserves the types JSA already inferred, including explicit user type overrides.

### Profiles and aggregation

```ts
const profile = toNumiqDataset(dataset).describe(column.name);
// profile.count, profile.missing, profile.unique, profile.sum,
// profile.mean, profile.median, profile.min, profile.max,
// profile.range, profile.variance, profile.std,
// profile.q1, profile.q3, profile.iqr, profile.mode

const grouped = toNumiqDataset(dataset)
  .groupBy("region")
  .aggregate({ revenue: { op: "sum" } });
```

JSA's `aggregate` helper maps its own operations (`count`, `sum`, `avg`, `median`, `min`, `max`, `distinct`) to Numiq aggregate specifications (`count`, `sum`, `mean`, `median`, `min`, `max`, `nunique`).

### Correlation

```ts
const result = pearsonCorrelation(xValues, yValues);
const p = result.n > 2
  ? 2 * (1 - tCdf(Math.abs(result.r * Math.sqrt((result.n - 2) / (1 - result.r ** 2))), result.n - 2))
  : 0;
```

JSA reports the coefficient, sample size, and two-tailed p-value. It does not claim causation.

### Outliers

```ts
const result = detectOutliers(numericValues, { method: "iqr", threshold: 1.5 });
// result.flags, result.lower, result.upper, result.count
```

### Period helpers

```ts
const key = periodLabel(periodStart(date, "month"), "month");
```

Used for time-series grouping and period-change insights.

### Export

```ts
const csv = `\uFEFF${toCSV(toNumiqDataset(dataset), { newline: "\r\n" })}`;
const rows = toObjects(toNumiqDataset(dataset));
```

The byte-order mark keeps Excel from misreading UTF-8. JSON export uses the same object rows.

### Sample data

```ts
const sample = await useSampleDataset();
```

JSA exposes this through the home page and Datasets page. The sample is the fixed 50-row sales table shipped by Numiq.

### Numiq limitations

- Numiq does not model JSA's cleaning-step registry or report schema. Those remain local domain concepts.
- Numiq does not provide a chart renderer. Charts belong to Numviz.
- Numiq's file loaders are Node-only. Use the browser-safe parsing functions instead.
- If a required analytical operation is missing, document the limitation and add a small, clearly isolated helper in `src/lib/analytics/numiq.ts`. Do not fork Numiq or duplicate its statistics.

## Numviz

### Responsibilities in JSA

- Render SVG charts from a `ChartConfig`.
- Render accessible, sortable, searchable, paginated data tables.
- Render KPI metric cards.
- Apply theme-aware colors and responsive sizing.

### Imports used

```tsx
import { Chart } from "@munachi-me/numviz/react";
import { DataTable } from "@munachi-me/numviz/react";
import { Metric } from "@munachi-me/numviz/react";
import type { ChartConfig, TableColumnConfig } from "@munachi-me/numviz";
```

The React entry point is `@munachi-me/numviz/react`. The root entry point exports the framework-independent factories (`createChart`, `createTable`, `createMetric`, `createDashboard`) and the shared types. JSA uses the React bindings because the application is React-based.

### Chart configuration

`src/lib/analytics/numvizConfig.ts` builds a `ChartConfig`; `ChartView.tsx` and the report HTML exporter share it:

```tsx
const config = {
  theme: {
    mode: resolvedTheme,          // "light" | "dark"
    accent: palette[0],
    chartPalette: palette,
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    borderRadius: 10,
  },
  height,
  palette,
  legend: spec.legend && data.kind === "multi",
  labels: spec.showValues,
  tooltip: spec.tooltip,
  animation: true,
  ariaLabel: spec.title || `${spec.type} chart`,
  type: "bar",
  data: data.points.map((point) => ({ label: point.label, value: point.value })),
  x: "label",
  y: "value",
  xAxis: { title: data.dimensionLabel },
  yAxis: { title: data.measureLabel },
} satisfies ChartConfig;

return <Chart {...config} />;
```

The builder handles single-series, multi-series, scatter, and histogram shapes separately. The chart library never receives JSA's internal dataset; it receives only render-ready arrays. The same configuration feeds the React `<Chart>` component and the browser-side HTML exporter, so a saved chart and its exported snapshot use identical Numviz settings. Charts are rendered in the visualization library at `/app/visualizations` and reused inside reports at `/app/reports`.

### Tables

```tsx
<DataTable
  columns={columns}
  rows={rows}
  emptyMessage="No rows matched this table's filters."
/>
```

`TableColumnConfig` provides labels, numeric alignment, sorting, search, and formatting. JSA maps its column model to these options in `DataTableView.tsx`.

### Metrics

```tsx
<Metric
  label={name}
  value={formatted}
  description={description}
  status={status}
/>
```

The exact prop set is defined by Numviz's `Metric` component. JSA wraps it in `KpiCard.tsx` so KPI formatting and status logic stay in one place. The report HTML exporter uses the root `createMetric` factory for the same purpose.

### Standalone report export

`src/lib/analytics/dashboardExport.ts` uses the root factories to produce a single HTML file for a report:

```ts
import { createChart, createMetric, createTable } from "@munachi-me/numviz";
```

It renders each saved chart with `createChart(...).render(host).toSVG()`, each table with `createTable(...).toHTML()`, and each KPI with `createMetric(...)`. The resulting file is self-contained apart from the system font stack. Export runs in the browser, so no dataset is sent to the server. The stored report document is still called a dashboard in code; the exported file is presented to users as a report snapshot.

### Numviz limitations

- Numviz is browser-oriented. Import it only in Client Components. Do not import it from `layout.tsx` or a Server Component.
- Numviz renders charts from prepared data. It does not perform statistical aggregation. Prepare data with Numiq first.
- If a visualization type is not supported, document the gap. Do not add a second charting library.

## Integration architecture

```text
Data input
  src/components/home/HomePage.tsx
  src/components/dataset/DatasetPage.tsx
        │
        ▼
Local domain model
  src/lib/engine/*
        │
        ▼
Numiq integration
  src/lib/analytics/numiq.ts
        │
        ▼
Chart data preparation
  src/lib/analytics/chartData.ts
        │
        ▼
Numviz wrappers
  src/components/charts/ChartView.tsx
  src/components/charts/DataTableView.tsx
  src/components/charts/KpiCard.tsx
        │
        ▼
Workspace presentation
  src/components/analysis/*
  src/components/charts/*
  src/components/dashboards/*
        │
        ▼
Public presentation
  src/app/(site)/*
  src/components/site/*
```

The public site does not import Numiq or Numviz directly. It explains and documents the engines; all package execution happens in the browser-local workspace.

The stored document and engine types still use the name `dashboard` (for example `DashboardDoc`, `saveDashboard`, and `src/lib/engine/dashboard.ts`). The user-facing label is **Reports** at `/app/reports`; this is a naming layer, not a second data model.

## Where to extend

| Need | Where |
| --- | --- |
| New analytical operation supported by Numiq | Add a wrapper in `src/lib/analytics/numiq.ts` and a JSA type in `src/lib/engine/types.ts` |
| New cleaning step | `src/lib/engine/steps.ts` and `src/lib/engine/pipeline.ts` |
| New chart type supported by Numviz | Add the mapping in `src/components/charts/ChartView.tsx` and the option in `ChartSpec` |
| New report widget | `src/lib/engine/dashboard.ts` and `src/components/dashboards/DashboardsPage.tsx` |
| New insight rule | `src/lib/analytics/insights.ts` |
| New storage field | `src/lib/providers/WorkspaceProvider.tsx` and `src/lib/storage/idb.ts` |
| New public page | `src/app/(site)/<route>/page.tsx` and `src/lib/site/content.ts` |
| New documentation article | `src/lib/site/docs/*.ts` and the matching file under `docs/` |
| New public metadata | `src/lib/site/metadata.ts` and the route's `metadata` export |

Do not add a second analytics or visualization engine. If a package needs an API enhancement, document the limitation and open an upstream issue rather than shipping a competing implementation inside JSA.
