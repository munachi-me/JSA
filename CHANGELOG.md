# Changelog

All notable changes to JSA are recorded here.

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
