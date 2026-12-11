# Internal API reference

This reference describes the modules that connect JSA's UI to its data model, Numiq, and Numviz. It is an internal API, not a public network API. There is no JSA HTTP API.

## Analytics: `src/lib/analytics/numiq.ts`

### `toNumiqDataset(dataset: Dataset): NumiqDataset`

Converts a JSA `Dataset` into a Numiq `Dataset`. The result is cached per dataset object with a `WeakMap`, so repeated calls during a render are cheap.

### `parseTextToDataset(text: string, name: string, format: "csv" | "tsv" | "json"): Dataset`

Parses CSV, TSV, or JSON text with Numiq. CSV and TSV use `parseDelimited` with `onRaggedRow: "pad"`. JSON uses `parseJSON`. Numiq warnings are mapped to JSA warnings.

### `loadSampleDataset(): Promise<Dataset>`

Loads Numiq's bundled 50-row sales sample and converts it to a JSA dataset.

### `describeColumn(dataset: Dataset, columnId: string): DescriptiveStats`

Returns count, missing, distinct, sum, mean, median, min, max, range, variance, standard deviation, quartiles, IQR, and mode from Numiq's `describe()` profile.

### `describeCategorical(dataset: Dataset, columnId: string, topN = 5): CategoricalStats`

Returns count, missing, distinct, and the most frequent values using Numiq `describe()` and `groupBy().aggregate()`.

### `modeOfColumn(dataset: Dataset, columnId: string): unknown`

Returns the mode from Numiq's profile.

### `aggregate(dataset: Dataset, options: AggregateOptions): AggregateOutput`

```ts
interface AggregateOptions {
  readonly groupBy: readonly string[];   // column ids
  readonly measures: readonly Measure[];
  readonly rowIndices?: readonly number[];
}
```

Groups rows with Numiq `groupBy(...).aggregate(...)`. JSA measure operations map to Numiq aggregate specs:

| JSA operation | Numiq aggregate |
| --- | --- |
| `count` | `count` |
| `sum` | `sum` |
| `avg` | `mean` |
| `median` | `median` |
| `min` | `min` |
| `max` | `max` |
| `distinct` | `nunique` |

Returns result columns, group-by columns, measure names, rows, warnings, rows used, and total rows.

### `runAnalysis(dataset: Dataset, definition: AnalysisDefinition): AnalysisResult`

Runs a saved grouped analysis: group-by columns, measures, filters, sort, and limit. Returns the definition, rows, columns, warnings, rows used, and total rows.

### `computeKpi(dataset: Dataset, kpi: KpiDefinition): KpiResult`

Evaluates a KPI numerator and optional denominator. Supports aggregate parts, filters, format, currency, precision, and target status. Returns the numeric value, formatted string, and status (`positive`, `warning`, `negative`, or `neutral`).

### `correlation(dataset: Dataset, xColumnId: string, yColumnId: string): CorrelationResult`

Computes Pearson correlation with Numiq `pearsonCorrelation`, plus the two-tailed p-value from `tCdf`. Returns coefficient, sample size, p-value, and a strength label.

### `periodKeys(dataset: Dataset, columnId: string, grain: TimeGrain): (string | null)[]`

Maps a date column to calendar keys using Numiq `periodStart` and `periodLabel`.

### `flagOutlierValues(values: readonly Cell[], multiplier: number)`

Uses Numiq `detectOutliers` with the IQR method. Returns per-row flags, lower and upper bounds, and a count.

### `datasetToCsv(dataset: Dataset): string`

Serializes with Numiq `toCSV`, CRLF line endings, and a UTF-8 BOM.

### `datasetToJson(dataset: Dataset): string`

Serializes Numiq `toObjects` output as pretty-printed JSON.

### `datasetToObjects(dataset: Dataset): Record<string, unknown>[]`

Returns Numiq row objects for programmatic use.

## Insights: `src/lib/analytics/insights.ts`

### `generateInsights(dataset: WorkspaceDataset, options: InsightOptions = {}): InsightReport`

Combines Numiq's `insights()` method with JSA's rule catalogue. Options include minimum group size, maximum categories, maximum dimensions, maximum measures, alpha, per-rule cap, total cap, missing threshold, and measure operations.

Returns findings, counts, and the options used. Findings include id, type, severity, score, title, description, evidence, limitations, and optional chart/analysis actions.

### `defaultMeasureOps(dataset: WorkspaceDataset): Record<string, "sum" | "mean">`

Chooses `mean` for intensive columns (prices, rates, ratios, percentages, scores, ages, averages, margins, discounts, temperature, tenure, ratings) and `sum` for additive columns.

### `DEFAULT_INSIGHT_OPTIONS`

Default thresholds for the insight engine.

## Chart data: `src/lib/analytics/chartData.ts`

### `buildChartData(dataset: WorkspaceDataset, spec: ChartSpec): ChartData`

Validates the spec and builds render-ready data. The result is a discriminated union:

- `points` — single-series category/value data.
- `multi` — multiple series across categories.
- `scatter` — numeric x/y points.
- `histogram` — numeric values and bin configuration.
- `table` — columns and rows.
- `kpi` — a computed KPI value.

It also returns `empty`, `warnings`, `rowsUsed`, and `rowsTotal`.

### `normalizeSpec(dataset: WorkspaceDataset, spec: ChartSpec): ChartSpec`

Fills defaults and normalizes a saved chart spec before rendering. Used by the chart builder, chart library, and dashboard widgets.

## Chart specification: `src/lib/analytics/chartSpec.ts`

The `ChartSpec` type describes a saved chart: schema version, id, title, type, source, dimension, series, measures, axis fields, bins, KPI reference, filters, colors, legend, labels, tooltip, and axis titles. `validateSpec` reports missing or invalid fields.

## Numviz configuration and export

### `buildChartConfig(data: ChartData, spec: ChartSpec, mode: "light" | "dark", height?: number): ChartConfig | null`

Maps JSA chart data to a Numviz `ChartConfig`. Returns `null` for table, KPI, and empty chart data, which have their own renderers. Shared by `ChartView.tsx` and the dashboard HTML exporter so live and exported charts use identical settings.

### `buildDashboardHtml(dashboard: DashboardDoc, dataset: WorkspaceDataset, filterValues?: FilterValues): string`

Renders a dashboard to a single standalone HTML document. Charts use `createChart(...).toSVG()`, tables use `createTable(...).toHTML()`, and KPIs use `createMetric(...)`. Dashboard filter conditions are applied before rendering. The function is browser-only and does not send dataset contents to the server.

## Domain engine

### `src/lib/engine/dataset.ts`

- `createDataset(options)` — builds the columnar dataset with stable column ids.
- `getColumn`, `getValues`, `getRow`, `requireColumn` — accessors.
- `setColumnType` — changes a column type and re-coerces values.
- `selectRows` — returns a new dataset with selected rows.
- `addColumn`, `mapColumn` — immutable column operations.
- `nextColumnId` — generates the next stable column id.

### `src/lib/engine/pipeline.ts`

- `runPipeline(source, steps)` — applies steps in order and returns the resulting dataset plus per-step results.
- `reorderSteps(steps, stepId, direction)` — moves a step up or down.
- `makeStep(type, params)` — creates a pipeline step with a unique id.
- `newStepId()` — generates a step id.

### `src/lib/engine/steps.ts`

The step registry. Each definition declares a label, description, parameter metadata, and an `apply(dataset, params)` function that returns a new dataset and a plain-language summary.

### `src/lib/engine/filters.ts`

Filter operators and condition evaluation. Supports text, numeric, date, boolean, missing-value, contains, starts/ends, comparison, and range operators.

### `src/lib/engine/dashboard.ts`

Dashboard schema and operations:

- `makeDashboard`, `addComponent`, `removeComponent`, `duplicateComponent`, `updateComponent`, `setLayout`, `compactLayout`.
- `validateDashboard` — validates imported JSON and returns a repaired document or errors.
- `findBrokenReferences` — reports chart, KPI, or insight references that no longer exist.
- `controlConditions`, `filterKind`, `selectOptions` — dashboard filter controls.

## State: `src/lib/providers/WorkspaceProvider.tsx`

`useWorkspace()` returns:

| Member | Purpose |
| --- | --- |
| `datasets` | Derived `WorkspaceDataset[]` with pipeline results and saved work |
| `ready` | Whether IndexedDB loading has finished |
| `persistent` | Whether IndexedDB is available |
| `error` | Import or workspace error |
| `storageError` | Persistence error shown in the banner |
| `importText`, `importFile`, `loadSample` | Import entry points; imports persist before resolving |
| `overrideType` | Change a column type |
| `remove` | Delete a dataset |
| `addStep`, `removeStep`, `moveStep`, `clearSteps` | Pipeline editing |
| `saveAnalysis`, `deleteAnalysis` | Saved analyses |
| `saveKpi`, `updateKpi`, `deleteKpi` | KPI definitions |
| `saveViz`, `deleteViz` | Saved charts |
| `saveDashboard`, `deleteDashboard` | Dashboards |
| `importBundle` | Import a dashboard bundle with its charts, KPIs, and analyses |
| `setInsightStatus`, `setInsightOptions` | Insight state |

`useActiveDataset()` resolves the dataset from the current route parameter, falling back to the first dataset. It returns `{ dataset, missing }`, where `missing` indicates that a URL id did not resolve.

## Storage: `src/lib/storage/idb.ts`

- `idbAvailable()` — checks for `indexedDB`.
- `createIdbStore()` — opens the database and returns `loadAll`, `saveSource`, `saveMeta`, and `remove`.
- `WorkspaceMeta` — the saved work attached to a source dataset.

The adapter creates its object stores idempotently and reports transaction errors as rejected promises.

## Presentation wrappers

### `src/components/charts/ChartView.tsx`

```tsx
interface ChartViewProps {
  readonly data: ChartData;
  readonly spec: ChartSpec;
  readonly height?: number;
}
```

Renders `Chart` from Numviz for chart data, `DataTableView` for table data, and `KpiCard` for KPI data. Shows an empty state when no rows match and inline warnings when data is truncated.

### `src/components/charts/DataTableView.tsx`

Wraps Numviz `DataTable`. Accepts JSA columns and rows, maps numeric alignment and formatting, and renders an empty message when there are no rows.

### `src/components/charts/KpiCard.tsx`

Wraps Numviz `Metric`. Accepts a name, description, value, formatted value, status, format, currency, and precision.

### `src/components/charts/MiniCharts.tsx`

Small Numviz charts used in dataset profiles and insight previews.

## UI primitives: `src/components/ui/primitives.tsx`

Shared components: `Button`, `Card`, `Field`, `Select`, `Input`, `Textarea`, `EmptyState`, `InlineAlert`, `StatCard`, `PageHeader`, `SectionHeader`, `Badge`, `Tabs`, `Skeleton`, and related helpers. Use these before adding new markup.
