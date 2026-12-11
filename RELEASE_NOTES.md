# Release notes — JSA 2.0.0

| | |
| --- | --- |
| **Version** | `2.0.0` |
| **Release** | Next.js migration and UI/UX revamp |
| **Date** | 2026-12-11 |
| **Status** | Migration release |

## Purpose

JSA 2.0.0 replaces the Vite + React + JavaScript application with a Next.js 16 App Router application written in TypeScript. It integrates the published Numiq analytics engine and Numviz visualization engine, restructures the repository around a single application root, and redesigns the interface as a modern analytics workspace.

## Highlights

- Next.js 16 App Router with Server Components for shells and metadata, and Client Components for interactive features.
- TypeScript strict mode throughout the application.
- `@munachi-me/numiq` 2.0.3 for parsing, profiles, aggregation, correlation, outliers, period helpers, insights, and export.
- `@munachi-me/numviz` 1.0.2 for charts, tables, and metric cards.
- Rebuilt application shell with sidebar navigation, dataset switcher, export menu, and theme toggle.
- Responsive mobile navigation and layouts.
- Custom JSA identity: a lowercase **j** mark with an indigo data point, a theme-aware sidebar lockup, a compact mobile mark, and light/dark SVG assets in `public/brand/`.
- Redesigned KPI cards, stat cards, data tables, filters, charts, and dashboard widgets.
- Dashboard edit-layout mode with explicit move, resize, rename, duplicate, and remove controls.
- Route-level loading, error, global error, and not-found pages.
- Documentation set for architecture, development, packages, features, API, testing, deployment, history, and contribution.

## Breaking changes

- The repository root is now the application. Historical `jsa-v*` directories were removed. The latest legacy directory present in the repository was `jsa-v0.5.2`, not `jsa-v0.2.65`; `0.5.2` was used as the source of truth.
- Vite, React Router DOM, and the legacy build scripts are gone. Use `npm run dev`, `npm run build`, and `npm run start`.
- Routes follow Next.js App Router conventions. The legacy `/dashboards/:id/:did` nested route is not present; dashboards are selected within `/dashboards/[id]`.
- The standalone static and interactive HTML dashboard exporters from the legacy application are not part of this release. Dashboard JSON import/export and browser printing are supported.
- Data stored in IndexedDB under the old application origin is not migrated automatically. Export legacy data as CSV/JSON and re-import it.
- The package version is `2.0.0` and the sidebar identifies the app as JSA 2.0.

## Compatibility

- Node.js 20.9 or later.
- Modern browsers with IndexedDB.
- Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3.
- Numiq 2.0.3 and Numviz 1.0.2 are pinned in `package.json` and `package-lock.json`.

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 4 files, 22 tests passed |
| `npm run build` | Passed; 13 static routes plus dynamic dataset routes |
| `npm audit` | 0 vulnerabilities |
| Browser routes | All routes loaded; direct dynamic URLs with unknown ids show empty states |
| Themes | Light and dark verified |
| Mobile | 390 × 844 navigation and layout verified; no horizontal overflow |
| Import / clean / export | CSV import, filter step, and cleaned CSV export verified |
| Charts | Chart builder produced SVG output |
| Insights | Findings generated |
| Dashboards | Creation and chart component rendering verified |
| Console | No errors on tested routes; expected 404 for an unknown URL |

## Upgrade notes

1. Remove any old version directories or local checkouts.
2. Install dependencies at the repository root: `npm ci`.
3. Start with `npm run dev` or build with `npm run build`.
4. Export legacy datasets from the old deployment as CSV or JSON and import them into the new application.
5. If you deploy to a new origin, expect a separate IndexedDB workspace. Use export/import to move data.
6. Set `NEXT_PUBLIC_SITE_URL` in production for canonical metadata URLs.

## Known limitations

- No server-side storage, accounts, or collaboration.
- Data is per browser origin.
- The Vitest suite covers pure logic, not React rendering; browser checks are manual and not committed as an E2E suite.
- No coverage measurement.
- Numviz determines supported chart types; JSA does not add a second renderer.
- Dashboard HTML export is a static Numviz-rendered snapshot; interactive filters and client-side recalculation are not embedded.
- Legacy dashboard JSON may need repair on import; validation errors are reported.
