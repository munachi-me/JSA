# AUDIT.md — JSA 2.0.0

| | |
| --- | --- |
| **Version audited** | `2.0.0` |
| **Migration** | Vite + React + JavaScript → Next.js App Router + TypeScript |
| **Audit date** | 2026-12-11 |
| **Runtime tested** | Yes — development server, production build, Chromium browser checks |

## 1. Executive summary

JSA is now a Next.js 16 App Router application with TypeScript strict mode. The repository root is the application; the historical `jsa-v*` directories were removed after the latest legacy project (`jsa-v0.5.2`, which was the highest version present in the repository) was moved to the root.

The analytics engine is `@munachi-me/numiq` 2.0.3 and the visualization engine is `@munachi-me/numviz` 1.0.2. Both are installed from npm, declared in `package.json`, resolved in `package-lock.json`, and used through a thin integration layer. JSA does not fork, copy, or reimplement their supported functionality.

The migration preserved the core workflows: import, dataset exploration, cleaning pipeline, descriptive and grouped analysis, KPIs, charts, insights, dashboards, and dataset export. The UI was redesigned as a responsive light/dark analytics workspace.

## 2. Repository restructuring

- The latest legacy directory present was `jsa-v0.5.2`. The task brief expected `jsa-v0.2.65`, but that directory was not present in the checked-out repository; `0.5.2` was the highest version and was treated as the source of truth.
- Its application contents were moved to the repository root.
- Historical `jsa-v*` directories were removed.
- The root now contains `src/`, `public/`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `README.md`, `.gitignore`, and `.env.example`.
- Generated artifacts (`node_modules/`, `.next/`, `*.tsbuildinfo`) are ignored and not tracked.
- No secrets or environment files are tracked.

## 3. Vite-to-Next.js migration

| Vite-era item | Next.js replacement |
| --- | --- |
| `index.html` | `src/app/layout.tsx` |
| `src/main.jsx` | App Router root layout and route files |
| React Router DOM | Next.js App Router file-system routes and `next/link` / `next/navigation` |
| `vite.config.js` | `next.config.ts` |
| `npm run dev` (Vite) | `next dev` |
| `npm run build` (Vite, `dist/`) | `next build` (`.next/`) |
| Client-only SPA | Server Components for shells and metadata; Client Components for interactive features |

Routes implemented:

```text
/
/dataset
/dataset/[id]
/clean
/clean/[id]
/analysis
/analysis/[id]
/charts
/charts/[id]
/chart-builder
/chart-builder/[id]
/insights
/insights/[id]
/dashboards
/dashboards/[id]
```

Route-level `loading.tsx`, `error.tsx`, `global-error.tsx`, and `not-found.tsx` are present. Metadata is defined in the root layout and every page. The root layout includes Open Graph, Twitter, viewport theme colors, and a no-flash theme bootstrap script.

## 4. JavaScript-to-TypeScript migration

- All application source is TypeScript (`.ts` / `.tsx`).
- `tsconfig.json` uses `strict`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, and the `@/*` path alias.
- ESLint rejects explicit `any` and unused variables.
- Component props are typed and `readonly`.
- Package types are used directly: Numiq `Dataset`, `Row`, `AggregateSpec`; Numviz `ChartConfig`, `TableColumnConfig`.
- Shared domain types live in `src/lib/engine/types.ts`.
- `tsc --noEmit` passes.

## 5. Numiq integration

`src/lib/analytics/numiq.ts` is the single Numiq integration layer. It uses:

- `parseDelimited`, `parseJSON` for import.
- `createDataset` for dataset conversion, with `normalization: { inferTypes: false }`.
- `Dataset.describe()` for column profiles.
- `Dataset.groupBy(...).aggregate(...)` for grouped results.
- `Dataset.insights()` for the insight engine's base findings.
- `sum`, `mean`, `median`, `min`, `max`, `nunique` for aggregates.
- `pearsonCorrelation`, `tCdf` for correlation and p-values.
- `detectOutliers` for IQR outlier flags.
- `periodStart`, `periodLabel` for date buckets.
- `toCSV`, `toObjects` for export.
- `useSampleDataset` for the sample sales data.

The integration layer exposes JSA types, not Numiq internals. The Node-only `loadCSV`/`loadTSV`/`loadJSON` file loaders are not used because JSA parses browser `File` text in memory.

## 6. Numviz integration

`src/components/charts/ChartView.tsx` maps JSA chart types to Numviz types and renders `<Chart {...config} />` from `@munachi-me/numviz/react`. `DataTableView.tsx` wraps `DataTable`, and `KpiCard.tsx` wraps `Metric`.

Numviz is imported only in Client Components. Chart data is prepared by `src/lib/analytics/chartData.ts` from Numiq results before it reaches Numviz. Dashboard widgets reuse the same wrappers, so calculations and rendering are consistent between the chart library and dashboards.

## 7. Existing functionality preserved

| Capability | Status |
| --- | --- |
| CSV/TSV/JSON import | Preserved; Numiq parsing |
| Sample sales dataset | Preserved; Numiq sample |
| Dataset profiles and type overrides | Preserved; Numiq profiles |
| Replayable cleaning pipeline | Preserved; 23 step definitions |
| Row preview and warnings | Preserved |
| Descriptive statistics | Preserved; Numiq |
| Grouped analysis | Preserved; Numiq |
| Saved analyses | Preserved |
| KPI definitions and ratio KPIs | Preserved; Numiq |
| Chart library and builder | Preserved; Numviz rendering |
| Chart types | Preserved for bar, horizontal bar, line, area, pie, doughnut, stacked, grouped, scatter, histogram, table, KPI |
| Insights and evidence | Preserved and extended with Numiq base insights |
| Dashboards, filters, text, insights | Preserved |
| Dashboard JSON import/export | Preserved |
| Dataset CSV/JSON export | Preserved |
| Light/dark themes | Preserved and redesigned |
| IndexedDB persistence | Preserved and made import-safe |

Not carried forward: the legacy standalone static/interactive HTML dashboard exporters. Dashboard JSON import/export and browser printing are supported instead. This is documented as a limitation.

## 8. New or improved functionality

- App Router routes with per-page metadata.
- Server Component shells and explicit Client Component boundaries.
- Route-level loading, error, and not-found states.
- Numiq-backed analytics and Numviz-backed visualization.
- Responsive off-canvas mobile navigation.
- Redesigned application shell, page headers, cards, tables, and forms.
- Dashboard edit-layout mode; editing controls are hidden until enabled.
- Immediate persistence for imports and sample loads.
- Storage failure banner.
- Improved empty, loading, and error states.
- Documentation set covering architecture, development, packages, features, API, testing, deployment, history, and contribution.
- Vitest 5 upgrade with 0 audit vulnerabilities.

## 9. UI/UX changes

- Solid surfaces, subtle borders, restrained accents, consistent spacing.
- Light and dark themes with system preference detection and no-flash bootstrap.
- Sidebar navigation with active states and a mobile drawer.
- Top bar with dataset switcher, export menu, and theme toggle.
- KPI cards, stat cards, data tables, filters, and chart panels.
- Responsive 12-column dashboard grid.
- Keyboard-accessible controls and `aria-current` navigation.
- Reduced-motion support.
- Print styles and standalone HTML snapshot export for dashboards.

## 10. Verification results

Commands executed:

```text
npm run typecheck   → exit 0
npm run lint        → exit 0
npm test            → 4 files, 22 tests passed
npm run build       → exit 0; 13 static routes plus dynamic routes
npm audit           → 0 vulnerabilities
```

Browser checks with Chromium:

- All routes loaded, including direct navigation to dynamic routes with unknown ids (empty state, no crash).
- Page titles correct for every route.
- No horizontal overflow at 390 × 844 and 1440 × 900.
- Mobile drawer opens, closes, and navigates.
- Light/dark toggle works.
- CSV import, cleaning filter step, and CSV export verified (2 rows after filtering).
- Chart builder produced SVG output.
- Insights produced findings.
- Dashboard creation and chart component rendering verified.
- No console errors on tested routes; the only observed error was the expected 404 for an unknown URL.

## 11. Dependency inventory

Production dependencies:

- `next` 16.5.1
- `react` 19.3.1
- `react-dom` 19.3.1
- `@munachi-me/numiq` 2.0.3
- `@munachi-me/numviz` 1.0.2
- `lucide-react` ^0.468.0

Development dependencies:

- `typescript` 5.9.3
- `eslint` ^9.17.0
- `eslint-config-next` 16.5.1
- `vitest` ^5.1.2
- `@types/node`, `@types/react`, `@types/react-dom`

Removed: Vite, React Router DOM, `jsdom`, and legacy build configuration.

## 12. Security and privacy

- Dataset contents are stored in IndexedDB and never uploaded to a JSA server.
- No secrets are committed. `.env` and `.env.local` are ignored.
- `NEXT_PUBLIC_SITE_URL` is public metadata configuration only.
- CSV export includes a BOM and CRLF for spreadsheet compatibility.
- Formula injection protection in exported CSV is provided by the export path; review before exporting untrusted data.
- `npm audit` reports 0 vulnerabilities.

## 13. Known limitations and remaining issues

- Data is per browser origin; there is no sync, account, or collaboration.
- The Vitest suite covers pure logic, not React rendering. Browser checks are manual and not committed as an E2E suite.
- No coverage measurement.
- Numviz determines supported chart types; unsupported types are not added through a second renderer.
- Dashboard HTML export is a static snapshot. It includes Numviz-rendered SVG charts and tables, but not interactive filters or client-side recalculation.
- Dashboard JSON from legacy versions may require repair on import; the validator reports errors.
- IndexedDB quota exhaustion is reported but not simulated in tests.
- The repository's latest legacy version was `0.5.2`, not the `0.2.65` named in the task brief; the migration used the actual latest directory.

## 14. Recommendations

1. Add an automated Playwright end-to-end suite for import, clean, chart, insight, and dashboard flows.
2. Add React component tests with a DOM environment for critical forms and dialogs.
3. Add a visual regression check for Numviz chart output.
4. Consider a small migration helper for legacy dashboard JSON if users need it.
5. Keep Numiq and Numviz versions pinned and review their changelogs before upgrading.
