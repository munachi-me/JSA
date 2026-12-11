# AUDIT.md — JSA 2.1.0

| | |
| --- | --- |
| **Version audited** | `2.1.0` |
| **Release** | Unified public site, documentation, and workspace |
| **Audit date** | 2026-12-11 |
| **Runtime tested** | Yes — production build, Chromium browser checks |

## 1. Executive summary

JSA is now one Next.js 16 App Router application with two connected surfaces: a public marketing and documentation site and a browser-local analytics workspace under `/app`. Both surfaces share one design system, one theme provider, one deployment, and one repository.

The analytics engine is `@munachi-me/numiq` 2.0.3 and the visualization engine is `@munachi-me/numviz` 1.0.2. Both are installed from npm, declared in `package.json`, resolved in `package-lock.json`, and used through a thin integration layer. JSA does not fork, copy, or reimplement their supported functionality.

The migration preserved the core workflows: import, dataset exploration, cleaning pipeline, descriptive and grouped analysis, KPIs, visualizations, insights, reports, and dataset export. The public site adds product, documentation, examples, changelog, roadmap, about, contact, pricing, and contribution pages. The UI is a responsive light/dark analytics product.

## 2. Repository restructuring

- The latest legacy `jsa-v*` directory present in the repository was `jsa-v0.5.2`. The task brief expected `jsa-v0.2.65`, but that directory was not present; `0.5.2` was the highest version and was treated as the source of truth.
- Its application contents were moved to the repository root.
- Historical `jsa-v*` directories were removed.
- The public website content was consolidated into the main application instead of remaining a separate project.
- The root contains `src/`, `public/`, `package.json`, `package-lock.json`, `next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `README.md`, `.gitignore`, and `.env.example`.
- Generated artifacts (`node_modules/`, `.next/`, `*.tsbuildinfo`) are ignored and not tracked.
- No secrets or environment files are tracked.

## 3. Vite-to-Next.js migration

| Vite-era item | Next.js replacement |
| --- | --- |
| `index.html` | `src/app/layout.tsx` and route groups |
| `src/main.jsx` | App Router root layout and route files |
| React Router DOM | Next.js App Router file-system routes and `next/link` / `next/navigation` |
| `vite.config.js` | `next.config.ts` |
| `npm run dev` (Vite) | `next dev` |
| `npm run build` (Vite, `dist/`) | `next build` (`.next/`) |
| Client-only SPA | Server Components for public content, shells, and metadata; Client Components for interactive features |
| Separate website project | Public routes inside the same application at `/` and `/docs` |

Public routes:

```text
/
/features
/docs
/docs/[slug]
/examples
/changelog
/roadmap
/about
/contact
/pricing
/contributing
```

Workspace routes:

```text
/app
/app/datasets
/app/datasets/[id]
/app/clean
/app/clean/[id]
/app/analysis
/app/analysis/[id]
/app/visualizations
/app/visualizations/[id]
/app/visualizations/builder
/app/visualizations/builder/[id]
/app/insights
/app/insights/[id]
/app/reports
/app/reports/[id]
/app/settings
```

Route-level `loading.tsx`, `error.tsx`, `global-error.tsx`, and `not-found.tsx` are present. Metadata is defined in the root layout and every page. Public pages use the shared `pageMetadata()` helper. The root layout includes Open Graph, Twitter, viewport theme colors, and a no-flash theme bootstrap script.

Legacy workspace URLs redirect permanently in `next.config.ts`. `/releases` redirects to `/changelog`, `/docs/charts` redirects to `/docs/visualizations`, and `/docs/dashboards` redirects to `/docs/reports`.

## 4. JavaScript-to-TypeScript migration

- All application source is TypeScript (`.ts` / `.tsx`).
- `tsconfig.json` uses `strict`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `forceConsistentCasingInFileNames`, and the `@/*` path alias.
- ESLint rejects explicit `any` and unused variables.
- Component props are typed and `readonly`.
- Package types are used directly: Numiq `Dataset`, `Row`, `AggregateSpec`; Numviz `ChartConfig`, `TableColumnConfig`.
- Shared domain types live in `src/lib/engine/types.ts`.
- Public content and docs contracts live in `src/lib/site/content.ts` and `src/lib/site/docs/types.ts`.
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

Numviz is imported only in Client Components. Chart data is prepared by `src/lib/analytics/chartData.ts` from Numiq results before it reaches Numviz. Report widgets reuse the same wrappers, so calculations and rendering are consistent between the visualization library and reports.

## 7. Existing functionality preserved

| Capability | Status |
| --- | --- |
| Public product home and feature pages | Preserved and redesigned |
| Documentation | Preserved and expanded into a typed, searchable system |
| CSV/TSV/JSON import | Preserved; Numiq parsing |
| Sample sales dataset | Preserved; Numiq sample |
| Dataset profiles and type overrides | Preserved; Numiq profiles |
| Replayable cleaning pipeline | Preserved; 23 step definitions |
| Row preview and warnings | Preserved |
| Descriptive statistics | Preserved; Numiq |
| Grouped analysis | Preserved; Numiq |
| Saved analyses | Preserved |
| KPI definitions and ratio KPIs | Preserved; Numiq |
| Visualization library and builder | Preserved; Numviz rendering |
| Chart types | Preserved for bar, horizontal bar, line, area, pie, doughnut, stacked, grouped, scatter, histogram, table, KPI |
| Insights and evidence | Preserved and extended with Numiq base insights |
| Reports, filters, text, insights | Preserved; user-facing dashboard area renamed Reports |
| Report JSON import/export | Preserved |
| Dataset CSV/JSON export | Preserved |
| Light/dark themes | Preserved and redesigned; shared across public site and workspace |
| IndexedDB persistence | Preserved and made import-safe |

## 8. New or improved functionality

- One deployment for the public site, documentation, and workspace.
- Public route group `(site)` and workspace route group `app`.
- Typed documentation system with search, grouping, static generation, previous/next links, and mobile disclosure.
- Shared public header, footer, page hero, feature grid, engine section, product preview, docs article, and CTA components.
- Workspace Settings page with theme selection, storage status, and workspace totals.
- Shared `ThemeToggle` across public and workspace surfaces.
- Canonical metadata, Open Graph image, `robots.txt`, and sitemap for public routes.
- Permanent redirects from legacy workspace URLs and `/releases`.
- Route-level loading, error, and not-found states.
- Numiq-backed analytics and Numviz-backed visualization.
- Responsive off-canvas workspace navigation and public mobile navigation.
- Redesigned application shell, page headers, cards, tables, and forms.
- Report edit-layout mode; editing controls are hidden until enabled.
- Immediate persistence for imports and sample loads.
- Storage failure banner.
- Improved empty, loading, and error states.
- Vitest 5 upgrade with 0 audit vulnerabilities.

## 9. UI/UX changes

- Solid surfaces, subtle borders, restrained accents, consistent spacing.
- Light and dark themes with system preference detection and no-flash bootstrap.
- Public header with primary navigation, theme toggle, GitHub link, and mobile menu.
- Workspace sidebar navigation with active states and a mobile drawer.
- Top bar with dataset switcher, export menu, and theme toggle.
- KPI cards, stat cards, data tables, filters, and chart panels.
- Responsive 12-column report grid.
- Documentation sidebar with search, grouped navigation, and a mobile disclosure.
- Keyboard-accessible controls and `aria-current` navigation.
- Reduced-motion support.
- Print styles and standalone HTML snapshot export for reports.

## 10. Verification results

Commands executed:

```text
npm run typecheck   → exit 0
npm run lint        → exit 0
npm test            → 4 files, 22 tests passed
npm run build       → exit 0; 37 generated pages
npm audit           → 0 vulnerabilities
```

Browser checks with Chromium against the production server:

- All public routes loaded, including every documentation article.
- All workspace routes loaded, including empty states for no dataset and unknown ids.
- Page titles correct for every route.
- Docs search and mobile docs navigation verified.
- Legacy redirects resolved to their current routes.
- Unknown routes rendered the shared 404 page.
- No horizontal overflow at 390 × 844 and 1440 × 1000.
- Public and workspace mobile navigation verified.
- Light/dark theme persistence verified.
- Sample-data import and navigation through datasets, analysis, visualizations, reports, and settings verified.
- No console errors on tested routes, apart from the expected 404 response for the unknown-route check.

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
- Report HTML export is a static snapshot. It includes Numviz-rendered SVG charts and tables, but not interactive filters or client-side recalculation.
- Report JSON from legacy versions may require repair on import; the validator reports errors.
- IndexedDB quota exhaustion is reported but not simulated in tests.
- The repository's latest legacy version was `0.5.2`, not the `0.2.65` named in the task brief; the migration used the actual latest directory.

## 14. Recommendations

1. Add an automated Playwright end-to-end suite for public routes, docs search, import, clean, visualization, insight, and report flows.
2. Add React component tests with a DOM environment for critical forms and dialogs.
3. Add a visual regression check for Numviz chart output and public marketing pages.
4. Consider a small migration helper for legacy report JSON if users need it.
5. Keep Numiq and Numviz versions pinned and review their changelogs before upgrading.
