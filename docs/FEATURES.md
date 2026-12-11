# Feature guide

This document describes the user-facing capabilities of JSA and which engine handles each one. The product has two surfaces: a public marketing and documentation site, and a browser-local analytics workspace under `/app`.

## Public site

The public site is the product's front door and documentation home.

- `/` introduces JSA, the local-first model, the four-step workflow, and the Numiq/Numviz boundary.
- `/features` lists the full capability set and the engine responsible for each area.
- `/docs` provides grouped, searchable documentation with an on-page table of contents, previous/next navigation, explanatory guides and step-by-step tutorials.
- `/examples` shows worked analysis questions and the steps used to answer them.
- `/changelog` records product progress.
- `/roadmap` explains current direction and current limits.
- `/about` describes the product principles.
- `/contact` links to support and project channels.
- `/pricing` explains the open-source and deployment model.
- `/contributing` explains how to contribute.

All public pages use the same design system, theme provider, header, and footer as the workspace. There is no separate marketing site or deployment.

## Workspace home

`/app` is the entry point for the workspace.

- Drag-and-drop or browse for a CSV, TSV, or JSON file.
- Load the bundled 50-row sample sales dataset.
- See recent datasets and continue where you left off.
- Follow workflow links to Datasets, Clean data, Analysis, Visualizations, Insights, and Reports.
- Read the local-first privacy note: data stays in the browser.

Empty state: no datasets yet. The import and sample actions remain visible.

## Datasets

The dataset library at `/app/datasets` lists every dataset saved in the current browser profile.

- Open a dataset in the explorer.
- See row counts, column counts, import warnings, and saved work counts.
- Remove a dataset with a confirmation dialog.
- Import another file.

The dataset explorer (`/app/datasets/[id]`) shows:

- Dataset name, source format, delimiter, and row/column counts.
- Import warnings and ragged-row reports.
- Column profiles: type, missing values, distinct values, and numeric summaries.
- Type overrides for individual columns.
- A paginated row preview.
- Links to cleaning, analysis, visualizations, insights, and reports.

Analytics used: Numiq `describe()` and profile metadata.

## Clean data

The cleaning pipeline at `/app/clean/[id]` is a replayable list of steps applied to a copy of the original import. The original data is never mutated.

Supported steps:

| Step | What it does |
| --- | --- |
| Filter rows | Keep or remove rows matching one or more conditions, with all/any matching |
| Remove rows with missing values | Drop rows where selected columns are missing |
| Fill missing values | Fill selected columns with a constant or a computed value |
| Remove duplicate rows | Deduplicate on selected columns or all columns |
| Change text case | Upper, lower, title, or sentence case |
| Trim whitespace | Remove leading and trailing whitespace |
| Normalize whitespace | Collapse repeated internal whitespace |
| Convert text markers to missing values | Treat markers such as `N/A`, `-`, or `null` as missing |
| Replace text | Find and replace text values |
| Change column type | Convert a column to text, number, date, boolean, or another supported type |
| Round numbers | Round a numeric column to a fixed number of decimals |
| Add calculated column | Create a column from an expression |
| Rename column | Rename a column without breaking references |
| Delete column | Remove a column |
| Update existing column (IF rules) | Apply ordered conditional rules to an existing column |
| Add conditional column (IF rules) | Create a column from ordered conditional rules |
| Split column by delimiter | Split one column into several named columns |
| Move column position | Reorder columns |
| Set numeric display precision | Control displayed decimals without changing the value |
| Combine columns | Join two or more columns into one |
| Extract date/time part | Extract year, month, day, weekday, quarter, and similar parts |
| Flag potential outliers | Add a flag using the IQR multiplier |
| Sort rows | Sort by one or more columns |

The step builder previews each change before it is added. Steps can be reordered or removed. The pipeline summary shows the current row count and the effect of each step.

Analytics used: local pipeline engine for transformations; Numiq `detectOutliers` for outlier flags; Numiq `periodStart`/`periodLabel` for date parts where applicable.

## Analysis

The analysis workspace at `/app/analysis/[id]` is recommendation-first and contains:

- **Recommended next steps** derived from column types and data quality. Suggestions are advisory and never save automatically.
- **Column profile and correlation**: descriptive statistics for a selected column and Pearson correlation between two numeric columns.
- **KPI builder**: one aggregate, or a ratio of two aggregates, each with its own filters, format, currency, precision, and target status.
- **Group and compare**: choose dimensions, measures, filters, sort order, and row limits. Results appear as a table and can be saved as a reusable analysis.
- **Saved analyses**: load or delete previous definitions.
- **Exploration panel**: collapsible profiles, distributions, and correlation.

Analytics used: Numiq `describe()`, `groupBy(...).aggregate(...)`, `pearsonCorrelation`, `tCdf`, `sum`, `mean`, `median`, `min`, `max`, `nunique`.

Empty state: no dataset selected, or no rows matched the filters.

## Visualizations

The visualization library at `/app/visualizations/[id]` lists saved charts for the active dataset.

- Search and filter the library.
- Open a chart in the builder.
- Duplicate or delete a chart.
- Add a chart to a report.
- See chart type, dimension, measures, and last update.

The chart builder (`/app/visualizations/builder/[id]`) provides:

- Chart type selection: bar, horizontal bar, line, area, pie, doughnut, stacked bar, grouped bar, scatter, histogram, table, and KPI.
- Dimension and measure selection.
- Multiple measures and series.
- Filters.
- Axis titles, legend, value labels, tooltip, zero baseline, color palette, and bins for histograms.
- A live preview rendered by Numviz.
- Save, duplicate, and add-to-report actions.

Visualization used: Numviz `Chart`, `DataTable`, and `Metric` through `ChartView`, `DataTableView`, and `KpiCard`.

Empty state: no rows matched the chart's fields and filters. The preview explains how to loosen the filters.

## Insights

The insights workspace at `/app/insights/[id]` generates rule-based findings from the current cleaned dataset.

Finding types:

- **Observed**: notable values, concentration, and group comparisons.
- **Association**: correlation and relationship signals.
- **Data quality**: missing values, duplicates, constant columns, high-cardinality text, and possible outliers.

Each finding includes:

- A plain-language title and description.
- Evidence values.
- A score and severity.
- A "How this was calculated" disclosure.
- Actions: save, dismiss, save as chart, add to report.

Insights distinguish association from causation. They never invent results; every value is computed from the current dataset.

Analytics used: Numiq profiles, grouped aggregation, correlation, and outlier detection, combined with JSA's insight rules in `src/lib/analytics/insights.ts`.

## Reports

Reports at `/app/reports/[id]` are live views of saved charts, tables, KPIs, filters, text, and insights.

- 12-column responsive grid with row spans.
- Add chart, table, KPI, filter, text, or saved insight components.
- Edit layout mode: move, resize, rename, duplicate, and remove components.
- Report-level filters that apply to every chart and KPI.
- Rename, delete, export JSON, export a standalone HTML snapshot, import, and print.
- Import/export uses portable JSON. HTML export renders the current report through Numviz into a single file with inline SVG charts and tables.
- Print uses the browser print dialog with print-specific styles.

Report widgets recalculate from the current dataset. A saved chart reference that no longer exists shows a warning instead of a broken chart.

Visualization used: the same Numviz-backed `ChartView`, `DataTableView`, and `KpiCard` as the visualization library.

## Settings

`/app/settings` provides:

- Light, dark, and system theme selection with persisted preference.
- Local storage status and IndexedDB availability.
- Workspace totals for datasets, rows, saved charts, reports, analyses, and insights.
- Links back to the dataset library and the public site.

## Export

The global export menu downloads:

- Cleaned dataset as CSV.
- Cleaned dataset as JSON (re-importable row objects).
- Original dataset as CSV.
- Original dataset as JSON.

CSV export includes a UTF-8 byte-order mark and CRLF line endings for spreadsheet compatibility. JSON export uses Numiq `toObjects`.

## Themes and responsiveness

- Light and dark themes with a persisted preference.
- System theme detection on first visit.
- Responsive public header with a mobile navigation panel.
- Responsive workspace sidebar that becomes an off-canvas navigation drawer on small screens.
- Mobile top bar with dataset switcher, export menu, and theme toggle.
- Responsive grids, tables, chart heights, docs navigation, and marketing sections.
- Keyboard-accessible controls, focus styles, and `aria-current` navigation state.
- Reduced-motion support.

## Loading, empty, and error states

- Route-level loading skeleton (`src/app/loading.tsx`) and workspace loading skeleton (`src/app/app/loading.tsx`).
- Route-level error boundary with retry (`src/app/error.tsx`).
- Global error boundary (`src/app/global-error.tsx`).
- Not-found page with public-shell navigation (`src/app/not-found.tsx`).
- Empty states for no dataset, no rows, no charts, no insights, no reports, and no matching filters.
- Inline alerts for recoverable errors.
- Toast notifications for action results.
- Persistent storage banner when IndexedDB writes fail.

## Current limitations

- Data is stored per browser origin. A different host or port does not share datasets.
- There is no server-side sync, account system, or collaboration.
- Report HTML export is a static snapshot. It does not include interactive filters or client-side recalculation; use the live report for that. Report JSON import/export and browser printing remain available.
- Numviz determines which chart types are available. JSA maps its chart types to the supported Numviz types and does not add a second renderer.
- The Vitest suite covers pure logic, not React rendering. Browser verification is documented in [TESTING.md](TESTING.md).
