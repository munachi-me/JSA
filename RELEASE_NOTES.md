# Release notes — JSA 2.1.0

| | |
| --- | --- |
| **Version** | `2.1.0` |
| **Release** | Unified public site, documentation, and workspace |
| **Date** | 2026-12-11 |
| **Status** | Unified platform release |

## Purpose

JSA 2.1.0 brings the public marketing and documentation site into the main JSA application. The public site and the browser-local analytics workspace now ship as one Next.js project, share one design system and theme provider, and deploy to one domain.

The workspace moves under `/app`. Legacy workspace URLs redirect permanently, so existing links continue to work. The user-facing dashboard area is renamed **Reports** at `/app/reports`; the stored document and engine types keep the `dashboard` name.

## Highlights

- One Next.js 16 App Router application with two route groups: `(site)` for public pages and `app` for the workspace.
- Public pages at `/`, `/features`, `/docs`, `/examples`, `/changelog`, `/roadmap`, `/about`, `/contact`, `/pricing`, and `/contributing`.
- Typed documentation system with grouped navigation, search, static generation, previous/next links, and mobile disclosure.
- Shared public header, footer, page hero, feature grid, engine section, product preview, docs article, and CTA components.
- Workspace routes under `/app`: datasets, clean, analysis, visualizations, insights, reports, and settings.
- New Settings page for theme preference, local storage status, and workspace totals.
- Shared `ThemeToggle` across the public header, workspace top bar, and settings page.
- Open Graph image, `robots.txt`, and `sitemap.xml` covering the public site; `/app` is excluded from indexing.
- Permanent redirects for legacy workspace URLs and `/releases`.
- `@munachi-me/numiq` 2.0.3 remains the analytical engine; `@munachi-me/numviz` 1.0.2 remains the visualization engine. Neither package is forked or duplicated.

## Public routes

| Route | Purpose |
| --- | --- |
| `/` | Product home and workflow |
| `/features` | Capability catalogue |
| `/docs` | Documentation index |
| `/docs/[slug]` | Static documentation article |
| `/examples` | Worked analysis examples |
| `/changelog` | Release history |
| `/roadmap` | Direction and current limits |
| `/about` | Product principles |
| `/contact` | Support and project links |
| `/pricing` | Open-source and deployment model |
| `/contributing` | Contribution workflow |

## Workspace routes

| Route | Purpose |
| --- | --- |
| `/app` | Workspace overview and import |
| `/app/datasets` | Dataset library |
| `/app/datasets/[id]` | Dataset explorer |
| `/app/clean` | Cleaning entry point |
| `/app/clean/[id]` | Cleaning pipeline |
| `/app/analysis` | Analysis entry point |
| `/app/analysis/[id]` | Profiles, grouping, correlation, KPIs |
| `/app/visualizations` | Visualization library |
| `/app/visualizations/[id]` | Saved visualizations for a dataset |
| `/app/visualizations/builder` | Chart builder entry point |
| `/app/visualizations/builder/[id]` | Chart builder |
| `/app/insights` | Insights entry point |
| `/app/insights/[id]` | Rule-based findings |
| `/app/reports` | Report library |
| `/app/reports/[id]` | Report canvas |
| `/app/settings` | Theme and local workspace settings |

## Breaking changes

- Workspace URLs moved under `/app`. Permanent redirects cover the old paths:
  - `/dataset` → `/app/datasets`
  - `/clean` → `/app/clean`
  - `/analysis` → `/app/analysis`
  - `/charts` → `/app/visualizations`
  - `/chart-builder` → `/app/visualizations/builder`
  - `/insights` → `/app/insights`
  - `/dashboards` → `/app/reports`
- The public site is no longer a separate project or deployment. `/` is the marketing home; the workspace starts at `/app`.
- The user-facing dashboard area is called Reports. The stored document and engine types still use `dashboard`.
- `/releases` redirects to `/changelog`.
- `/docs/charts` redirects to `/docs/visualizations`.
- `/docs/dashboards` redirects to `/docs/reports`.
- The package version is `2.1.0` and the sidebar identifies the app as JSA 2.1.

## Compatibility

- Node.js 20.9 or later.
- Modern browsers with IndexedDB.
- Next.js 16.5.1, React 19.3.1, TypeScript 5.9.3.
- Numiq 2.0.3 and Numviz 1.0.2 are pinned in `package.json` and `package-lock.json`.
- Data remains local to the browser origin. A new deployment origin does not see data saved at another origin.

## Verification

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | Passed |
| `npm test` | 4 files, 22 tests passed |
| `npm run build` | Passed; 37 generated pages across public, docs, and workspace routes |
| `npm audit` | 0 vulnerabilities |
| Public routes | All routes loaded; docs articles prerendered |
| Workspace routes | All routes loaded; empty states render for no dataset and unknown ids |
| Redirects | `/dataset`, `/releases`, and `/docs/charts` resolved to their current routes |
| 404 | Shared public-shell 404 rendered for unknown routes |
| Docs search | Search and mobile docs navigation verified |
| Themes | Light and dark verified and persisted |
| Mobile | 390 × 844 public and workspace navigation verified; no horizontal overflow |
| Sample workflow | Sample-data import and navigation through datasets, analysis, visualizations, reports, and settings verified |
| Console | No errors on tested routes; the only console entry was the expected 404 for the unknown-route check |

## Upgrade notes

1. Update the repository to `2.1.0`.
2. Install dependencies at the repository root: `npm ci`.
3. Start with `npm run dev` or build with `npm run build`.
4. Update bookmarks to `/app` routes. Old workspace URLs redirect, but direct links to the new routes are preferred.
5. Set `NEXT_PUBLIC_SITE_URL` in production for canonical metadata, Open Graph, robots, and the sitemap.
6. If you previously deployed a separate website project, retire it and deploy this repository as the single JSA project.
7. Export legacy datasets from the old deployment as CSV or JSON and import them into the new application.

## Known limitations

- No server-side storage, accounts, or collaboration.
- Data is per browser origin.
- Report HTML export is a static Numviz-rendered snapshot; interactive filters and client-side recalculation are not embedded.
- The Vitest suite covers pure logic, not React rendering; browser checks are manual and not committed as an E2E suite.
- No coverage measurement.
- Numviz determines supported chart types; JSA does not add a second renderer.
- Legacy report JSON may need repair on import; validation errors are reported.
