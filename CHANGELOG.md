# Changelog

All notable changes to JSA are recorded here.

## Unreleased

### Added

- Tutorials group in the public documentation: first analysis, cleaning pipeline, trustworthy charts, report assembly, and result verification.
- Core concepts guide explaining datasets, pipeline steps, analyses, KPIs, visualizations, insights, reports, and exports.
- On-page table of contents for documentation articles with more than two sections.
- Themed scrollbar styling for WebKit and Firefox, including stable gutters on tables, column lists, documentation navigation, report widgets, and code blocks.

### Changed

- Documentation index now links directly to tutorials and describes the expanded guide set.
- Documentation counts and module references in the README, architecture, API, developer guide, feature guide, testing guide, and AGENTS notes reflect the new articles.

### Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — 4 files, 22 tests passed.
- `npm run build` — passed; 43 generated pages across public, docs, and workspace routes.

## 2.1.0 — Unified public site, documentation, and workspace

### Added

- Public marketing and documentation site in the same Next.js application: `/`, `/features`, `/docs`, `/examples`, `/changelog`, `/roadmap`, `/about`, `/contact`, `/pricing`, and `/contributing`.
- App Router route groups: `(site)` for the public shell and `app` for the workspace.
- Typed documentation system in `src/lib/site/docs/` with grouped navigation, search, static generation, previous/next links, and mobile disclosure.
- Public content model in `src/lib/site/content.ts` and canonical/social metadata helper in `src/lib/site/metadata.ts`.
- Shared public header, footer, page hero, feature grid, engine section, product preview, docs navigation, docs article, and CTA components.
- Workspace Settings page at `/app/settings` with theme selection, storage status, and workspace totals.
- Shared `ThemeToggle` used by the public header, workspace top bar, and settings page.
- Open Graph image, `robots.txt`, and `sitemap.xml` covering the public routes and documentation articles.
- Permanent redirects from legacy workspace URLs to `/app` routes, and from `/releases` to `/changelog`.

### Changed

- Workspace routes moved under `/app`: datasets, clean, analysis, visualizations, insights, reports, and settings.
- The user-facing dashboard area is now **Reports** at `/app/reports`; the stored document and engine types keep the `dashboard` name.
- The public site and workspace share one design system, one theme provider, one header/footer language, and one deployment.
- The README, architecture, developer guide, package guide, feature guide, API reference, testing, deployment, history, release notes, contributing guide, and AGENTS notes were rewritten for the unified application.
- The package version is `2.1.0` and the workspace sidebar identifies the app as JSA 2.1.

### Removed

- References to a separate website deployment, subdomain, or Vite-era public site.
- Duplicate theme toggles in the public and workspace shells.
- Obsolete root-level workspace URLs from the application surface; they now redirect.

### Fixed

- Public and workspace pages share the same theme preference without a flash of the wrong theme.
- Direct URL navigation works for every public page, documentation article, and workspace route.
- The shared 404 page renders inside the public shell with links to `/` and `/app`.
- Public metadata, canonical URLs, Open Graph, robots, and sitemap are generated from one configuration.
- Empty workspace routes render a page header plus an actionable empty state.

### Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — 4 files, 22 tests passed.
- `npm run build` — passed; 37 generated pages across public, docs, and workspace routes.
- Browser checks — all public and workspace routes, redirects, 404, docs search, themes, mobile navigation, and sample-data import; no console errors when serving the final build, apart from the expected 404 response for the unknown-route check.

## 2.0.0 — Next.js migration

### Added

- Next.js 16 App Router application with TypeScript strict mode.
- Root layout with metadata, Open Graph, Twitter cards, viewport theme colors, a no-flash theme bootstrap, and Inter through `next/font`.
- Route-level loading, error, global error, and not-found pages.
- `@munachi-me/numiq` 2.0.3 as the analytical engine.
- `@munachi-me/numviz` 1.0.2 as the visualization engine.
- Numiq integration layer (`src/lib/analytics/numiq.ts`) with dataset conversion, parsing, profiles, aggregation, analyses, KPIs, correlation, outliers, period helpers, and export.
- Numviz-backed chart, table, and metric wrappers.
- Reusable UI primitives and a consistent application shell.
- Light and dark themes with persisted preference.
- Responsive navigation with an off-canvas mobile drawer.
- Dashboard edit-layout mode with explicit move, resize, rename, duplicate, and remove controls.
- Standalone dashboard HTML export rendered through Numviz chart, table, and metric factories.
- `sitemap.xml` and `robots.txt` route handlers.
- A custom JSA identity: a lowercase **j** mark with an indigo data point, a theme-aware sidebar lockup, a compact mobile mark, and light/dark standalone SVG assets in `public/brand/`.
- Documentation set: architecture, developer guide, package integration, feature guide, internal API, testing, deployment, history, and contributing.
- Vitest configuration and unit tests for analytics, pipeline, dashboard, and Numiq integration.

### Changed

- Repository root is now the application. Historical `jsa-v*` version directories were removed after migrating the latest version.
- Routes follow App Router conventions with dynamic `[id]` segments.
- Feature components are Client Components; route files and the root layout are Server Components.
- Page titles and descriptions are generated from route metadata.
- Imported datasets persist immediately so a fast refresh does not lose them.
- Dashboard components hide editing controls until layout editing is enabled.
- The dataset switcher, export menu, and theme toggle live in a consistent top bar.
- The analysis workspace is recommendation-first, with Numiq-derived statistics and correlation.
- The UI uses solid surfaces, subtle borders, restrained accents, and consistent spacing.

### Removed

- Vite configuration, scripts, and dependencies.
- React Router DOM.
- Historical version directories.
- The legacy hand-written SVG chart renderer from the application path.
- Unused `jsdom` dev dependency.
- Obsolete Vite-era documentation and broken version links.

### Fixed

- Hydration-safe workspace and theme initialization.
- Numeric column selection defaults in analysis.
- Duplicate "Conditions" label in the cleaning step form.
- Dashboard chart clipping caused by widget chrome height.
- Dataset loss when refreshing immediately after import.
- `any` usage and unused imports flagged by strict TypeScript and ESLint.

### Security

- Upgraded Vitest to 5.x; `npm audit` reports 0 vulnerabilities.
- No secrets or environment files are tracked.
- Dataset contents remain in the browser.

### Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm test` — 4 files, 22 tests passed.
- `npm run build` — passed; 13 static routes generated plus dynamic dataset routes.
- Browser checks — all routes, both themes, mobile navigation, import, cleaning, export, charts, insights, and dashboards; no console errors on tested routes.

## Legacy history

See [docs/HISTORY.md](docs/HISTORY.md) for the pre-Next.js versions. The legacy directories were removed during the 2.0.0 migration; their behavior is summarized in the history document.
