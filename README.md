<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/jsa-logo-inverse.svg">
    <img src="public/brand/jsa-logo.svg" alt="JSA — JavaScript Analytics" width="300">
  </picture>
</p>

# JSA — JavaScript Analytics

JSA is a local-first analytics workspace for importing tabular data, cleaning it through a reproducible pipeline, exploring descriptive and grouped analytics, defining reusable KPIs, building charts and dashboards, and exporting the result.

The application runs entirely in the browser. Datasets and workspace state are stored in IndexedDB, so files are never uploaded to a JSA server. The analytics engine is **Numiq** (`@munachi-me/numiq`) and the visualization engine is **Numviz** (`@munachi-me/numviz`).

## What JSA does

- **Import** CSV, TSV, or JSON files, or load the bundled 50-row sample sales dataset.
- **Clean** data with a replayable pipeline: filters, missing-value handling, duplicate removal, text cleanup, type conversion, calculated columns, date extraction, outlier flags, sorting, conditional columns, column splitting/combining, rename, reorder, and delete.
- **Analyse** columns with descriptive statistics, distributions, correlations, grouped summaries, and reusable KPI definitions.
- **Visualise** results as bar, grouped bar, stacked bar, horizontal bar, line, area, pie, doughnut, scatter, and histogram charts, plus data tables.
- **Generate insights** from rule-based checks: data quality, group comparisons, unusual values, concentration, correlation, and period changes. Every finding carries its evidence and limitations.
- **Build dashboards** with a 12-column responsive grid containing charts, tables, KPIs, filters, text blocks, and saved insights. Dashboards can be exported as portable JSON, exported as a standalone HTML snapshot, imported, and printed.
- **Export** cleaned or original datasets as CSV or JSON from the global export menu.
- **Work in light or dark theme** with responsive desktop, tablet, and mobile navigation.

## Brand assets

The logo is a lowercase **j** built from a single analytical stroke, with an indigo data point. It reads as both the first letter of JSA and a chart that turns upward.

| File | Use |
| --- | --- |
| `public/brand/jsa-logo.svg` | Full lockup on light surfaces |
| `public/brand/jsa-logo-inverse.svg` | Full lockup on dark surfaces |
| `public/brand/jsa-mark.svg` | Mark on light surfaces |
| `public/brand/jsa-mark-inverse.svg` | Mark on dark surfaces |
| `src/app/icon.svg` | Favicon |

In the application, `src/components/brand/Logo.tsx` renders the mark with theme-aware `currentColor`, so the tile and letter invert automatically. The sidebar uses the full lockup; the mobile top bar uses the compact mark.

## Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16.5.1, App Router |
| Language | TypeScript 5.9 with strict mode |
| UI | React 19.3, Server and Client Components |
| Analytics | `@munachi-me/numiq` 2.0.3 |
| Visualization | `@munachi-me/numviz` 1.0.2 |
| Icons | `lucide-react` |
| Tests | Vitest 5 |
| Persistence | IndexedDB in the browser |

Node.js 20.9 or later is required by Next.js 16.

## Quick start

```bash
git clone https://github.com/munachi-me/JSA.git
cd JSA
npm install
npm run dev
```

Open <http://localhost:3000>. The first visit offers a sample dataset or a file import.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server with Turbopack. |
| `npm run build` | Create an optimized production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint with the Next.js core-web-vitals and TypeScript rules. |
| `npm run typecheck` | Run `tsc --noEmit` against the project. |
| `npm test` | Run the Vitest unit suite once. |
| `npm run test:watch` | Run Vitest in watch mode. |

## Project structure

```text
JSA/
├── public/
│   ├── brand/                    Logo lockups and marks for light and dark surfaces
│   └── sample-data/sales.csv
├── src/
│   ├── app/                      Next.js App Router routes, layouts and metadata
│   │   ├── analysis/[id]/
│   │   ├── chart-builder/[id]/
│   │   ├── charts/[id]/
│   │   ├── clean/[id]/
│   │   ├── dashboards/[id]/
│   │   ├── dataset/[id]/
│   │   ├── insights/[id]/
│   │   ├── error.tsx
│   │   ├── global-error.tsx
│   │   ├── globals.css
│   │   ├── icon.svg
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   ├── page.tsx
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/               Feature components and shared UI
│   │   ├── analysis/
│   │   ├── brand/
│   │   ├── charts/
│   │   ├── clean/
│   │   ├── dashboards/
│   │   ├── dataset/
│   │   ├── home/
│   │   ├── insights/
│   │   ├── shared/
│   │   ├── shell/
│   │   └── ui/
│   └── lib/
│       ├── analytics/            Numiq integration layer and insight rules
│       ├── engine/               Local data model, transforms, filters, chart data
│       ├── providers/            Workspace, theme, dialog, and toast providers
│       ├── storage/              IndexedDB adapter
│       └── utils.ts
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── vitest.config.mts
```

There are no historical `jsa-v*` version directories. The repository root is the application.

## Numiq and Numviz

JSA does not implement a second analytics or charting engine. The integration layer lives in `src/lib/analytics/numiq.ts` and the chart components in `src/components/charts/`.

**Numiq** provides the analytical foundation:

- CSV/TSV/JSON parsing (`parseDelimited`, `parseJSON`).
- Dataset construction and typed column profiles (`createDataset`, `Dataset.describe`).
- Aggregation (`groupBy(...).aggregate(...)`).
- Descriptive helpers (`sum`, `mean`, `median`, `min`, `max`, `nunique`).
- Pearson correlation and t-distribution p-values (`pearsonCorrelation`, `tCdf`).
- Outlier detection (`detectOutliers`).
- Calendar period labels (`periodStart`, `periodLabel`).
- CSV and object export (`toCSV`, `toObjects`).

**Numviz** provides the visualization foundation:

- `Chart` from `@munachi-me/numviz/react` for all chart types.
- `DataTable` for sortable, searchable, paginated tables.
- `Metric` for KPI cards.

Numviz is browser-oriented and is imported only from Client Components. Numiq's browser-safe core is imported by both server and client code; the Node-only file loaders are not used in JSA.

See [docs/PACKAGES.md](docs/PACKAGES.md) for installation, imports, integration patterns, and extension guidance.

## Typical workflow

1. **Import** a file from the home page or the Datasets page, or load the sample data.
2. **Explore** columns, types, missing values, and preview rows in the dataset explorer.
3. **Clean** the data by adding pipeline steps. The original import stays untouched.
4. **Analyse** with column profiles, grouped summaries, correlations, and KPI definitions.
5. **Visualise** with the chart builder or the saved chart library.
6. **Review insights** generated from the current cleaned data.
7. **Assemble a dashboard** from saved charts, tables, KPIs, filters, text, and insights.
8. **Export** data or print the dashboard.

## Environment configuration

JSA runs without environment variables in local development. The optional variable in `.env.example` sets the canonical origin used by metadata, Open Graph tags, and the sitemap:

```bash
NEXT_PUBLIC_SITE_URL=https://your-jsa-deployment.example.com
```

Copy `.env.example` to `.env.local` for local overrides. Never commit `.env` or `.env.local`.

## Testing and verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

The Vitest suite covers the local engine, pipeline, dashboard layout, and Numiq integration. Browser verification during the migration covered every route, both themes, mobile navigation, file import, cleaning, export, chart rendering, insights, and dashboards. See [docs/TESTING.md](docs/TESTING.md) for the test strategy and current gaps.

## Deployment

JSA is a standard Next.js application and can be deployed to Vercel or any Node.js host that supports Next.js 16.

```bash
npm ci
npm run build
npm run start
```

Set `NEXT_PUBLIC_SITE_URL` in the hosting environment for correct canonical and social metadata. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for platform-specific notes and troubleshooting.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Developer guide](docs/DEVELOPER_GUIDE.md)
- [Package integration](docs/PACKAGES.md)
- [Feature guide](docs/FEATURES.md)
- [Internal API reference](docs/API.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [History](docs/HISTORY.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [developer guide](docs/DEVELOPER_GUIDE.md) before opening a pull request. Keep analytics in the Numiq integration layer and visualizations in the Numviz-backed components; do not add a competing engine.

## License

MIT. See [LICENSE](LICENSE).
