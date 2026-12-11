<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/brand/jsa-logo-inverse.svg">
    <img src="public/brand/jsa-logo.svg" alt="JSA — JavaScript Analytics" width="300">
  </picture>
</p>

# JSA — JavaScript Analytics

JSA is a local-first analytics platform for importing tabular data, preparing it through a reproducible pipeline, calculating descriptive and grouped analytics, building visualizations, reviewing evidence-backed insights, and assembling reports.

The repository is one unified product: a public marketing and documentation site plus a browser-based analytics workspace. Both surfaces live in the same Next.js application, share one design system, and deploy together to one domain.

The analytics engine is **Numiq** (`@munachi-me/numiq`) and the visualization engine is **Numviz** (`@munachi-me/numviz`). JSA does not maintain a second analytics or charting implementation.

## Product surfaces

| Surface | Routes | Purpose |
| --- | --- | --- |
| Public site | `/`, `/features`, `/docs`, `/examples`, `/changelog`, `/roadmap`, `/about`, `/contact`, `/pricing`, `/contributing` | Explain the product, document the workflow, and route people into the workspace. |
| Documentation | `/docs` and `/docs/[slug]` | A searchable, typed documentation system with core concepts, step-by-step tutorials, workspace guides, architecture, packages, deployment, and contribution. |
| Workspace | `/app`, `/app/datasets`, `/app/clean`, `/app/analysis`, `/app/visualizations`, `/app/insights`, `/app/reports`, `/app/settings` | Import, prepare, analyse, visualize, review, and report on local data. |

The workspace is intentionally isolated under `/app`. It is excluded from `robots.txt` and the sitemap because it is a private, browser-local tool with no server-side data or accounts.

## Main capabilities

- **Import** CSV, TSV, or JSON files, or load the bundled 50-row sample sales dataset.
- **Clean** data with a replayable pipeline: filters, missing-value handling, duplicate removal, text cleanup, type conversion, calculated columns, date extraction, outlier flags, sorting, conditional columns, column splitting/combining, rename, reorder, and delete.
- **Analyse** columns with descriptive statistics, distributions, correlations, grouped summaries, and reusable KPI definitions calculated through Numiq.
- **Visualise** results as bar, grouped bar, stacked bar, horizontal bar, line, area, pie, doughnut, scatter, and histogram charts, plus data tables and metric cards rendered through Numviz.
- **Generate insights** from rule-based checks: data quality, group comparisons, unusual values, concentration, correlation, and period changes. Every finding carries its evidence and limitations.
- **Build reports** with a 12-column responsive grid containing charts, tables, KPIs, filters, text blocks, and saved insights. Reports can be exported as portable JSON, exported as a standalone HTML snapshot, imported, and printed.
- **Export** cleaned or original datasets as CSV or JSON from the global export menu.
- **Work in light or dark theme** with responsive desktop, tablet, and mobile navigation.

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
| Styling | One global design-token stylesheet with light and dark themes |

Node.js 20.9 or later is required by Next.js 16.

## Quick start

```bash
git clone https://github.com/munachi-me/JSA.git
cd JSA
npm install
npm run dev
```

Open <http://localhost:3000>. The public site is at `/`; the workspace is at `/app`.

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
│   ├── app/
│   │   ├── (site)/               Public marketing and documentation routes
│   │   │   ├── about/
│   │   │   ├── changelog/
│   │   │   ├── contact/
│   │   │   ├── contributing/
│   │   │   ├── docs/
│   │   │   │   ├── [slug]/
│   │   │   │   └── page.tsx
│   │   │   ├── examples/
│   │   │   ├── features/
│   │   │   ├── pricing/
│   │   │   ├── roadmap/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── app/                  Browser-local analytics workspace
│   │   │   ├── analysis/
│   │   │   ├── clean/
│   │   │   ├── datasets/
│   │   │   ├── insights/
│   │   │   ├── reports/
│   │   │   ├── settings/
│   │   │   ├── visualizations/
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── error.tsx
│   │   ├── global-error.tsx
│   │   ├── globals.css
│   │   ├── icon.svg
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   ├── opengraph-image.tsx
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/
│   │   ├── analysis/
│   │   ├── brand/
│   │   ├── charts/
│   │   ├── clean/
│   │   ├── dashboards/
│   │   ├── dataset/
│   │   ├── home/
│   │   ├── insights/
│   │   ├── settings/
│   │   ├── shared/
│   │   ├── shell/
│   │   ├── site/                 Public header, footer, docs, and marketing sections
│   │   └── ui/
│   └── lib/
│       ├── analytics/            Numiq integration layer and insight rules
│       ├── engine/               Local data model, transforms, filters, chart data
│       ├── providers/            Workspace, theme, dialog, and toast providers
│       ├── site/                 Site content, metadata helper, and typed docs modules
│       ├── storage/              IndexedDB adapter
│       └── utils.ts
├── docs/                         Architecture, developer, package, API, testing and deployment docs
├── .env.example
├── eslint.config.mjs
├── next.config.ts
├── package.json
├── package-lock.json
├── tsconfig.json
└── vitest.config.mts
```

There are no historical `jsa-v*` version directories. The repository root is the single application.

## Routing architecture

The public site and the workspace share one Next.js application but have separate route groups and layouts:

- `src/app/(site)/layout.tsx` renders the public header, footer, theme provider, and skip link.
- `src/app/app/layout.tsx` renders the workspace shell with the sidebar, dataset switcher, export menu, and theme toggle.
- `/` is the marketing home page; `/app` is the workspace overview.
- Legacy workspace URLs redirect permanently to the `/app` routes in `next.config.ts` (for example `/dataset` → `/app/datasets` and `/charts/:id` → `/app/visualizations/:id`).
- `/releases` redirects to `/changelog` for compatibility with the former website.
- Unknown routes render the shared 404 page with links back to the public site and the workspace.

## Numiq and Numviz

JSA integrates both packages directly through a thin application layer.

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

The integration layer lives in `src/lib/analytics/numiq.ts`, `src/lib/analytics/numvizConfig.ts`, and `src/components/charts/`. See [docs/PACKAGES.md](docs/PACKAGES.md) for installation, imports, integration patterns, and extension guidance.

## Typical workflow

1. **Import** a file from the workspace home or the Datasets page, or load the sample data.
2. **Explore** columns, types, missing values, and preview rows in the dataset explorer.
3. **Clean** the data by adding pipeline steps. The original import stays untouched.
4. **Analyse** with column profiles, grouped summaries, correlations, and KPI definitions.
5. **Visualise** with the chart builder or the saved visualization library.
6. **Review insights** generated from the current cleaned data.
7. **Assemble a report** from saved charts, tables, KPIs, filters, text, and insights.
8. **Export** data or print the report.

## Environment configuration

JSA runs without environment variables in local development. The optional variable in `.env.example` sets the canonical origin used by metadata, Open Graph tags, the sitemap, and robots:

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

The Vitest suite covers the local engine, pipeline, report layout, and Numiq integration. Browser verification covers every public and workspace route, both themes, mobile navigation, documentation search, sample-data import, and the main workspace workflow. See [docs/TESTING.md](docs/TESTING.md) for the test strategy and current gaps.

## Deployment

JSA is a standard Next.js application and can be deployed to Vercel or any Node.js host that supports Next.js 16. The public site and workspace deploy together as one project.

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
- [In-app documentation and tutorials](https://github.com/munachi-me/JSA/tree/main/src/lib/site/docs)
- [Internal API reference](docs/API.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [History](docs/HISTORY.md)
- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)

The same material is available in the application at `/docs`, with search and grouped navigation.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and the [developer guide](docs/DEVELOPER_GUIDE.md) before opening a pull request. Keep analytics in the Numiq integration layer and visualizations in the Numviz-backed components; do not add a competing engine. When changing public content, update the typed docs modules in `src/lib/site/docs/` so the website and repository documentation stay consistent.

## License

MIT. See [LICENSE](LICENSE).
