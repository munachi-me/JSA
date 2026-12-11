# History

JSA began as a Node.js command-line data-table toolkit and grew into a browser analytics workspace. The pre-Next.js repository kept each release in its own `jsa-v*` directory. During the 2.0.0 migration, the latest legacy directory present in the repository (`jsa-v0.5.2`) was moved to the repository root, and the historical directories were removed. This document preserves the milestones without broken links.

## Legacy timeline

| Version | Milestone |
| --- | --- |
| 0.1.0 | Node.js command-line data-table toolkit with CSV parsing and tests |
| 0.2.0 | Browser-based React UI with Vite, dataset import, and a replayable cleaning pipeline |
| 0.2.1 | Descriptive statistics, grouped analyses, and KPI definitions |
| 0.2.2 | Saved chart library and chart builder |
| 0.2.3 | Responsive 12-column dashboard grid |
| 0.2.4 | Rule-based insights across quality, comparison, correlation, and period changes |
| 0.2.6 | Static HTML dashboard export with inline SVG charts |
| 0.2.66 | Interactive HTML export with selected columns and local recalculation |
| 0.4.8 | Dataset Intelligence Engine with health score and recommendations |
| 0.4.71 | Export appearance customization |
| 0.5.0 | Explainable KPI and chart suggestions |
| 0.5.1 | Compact recommendations with Show all / Show less |
| 0.5.2 | Recommendation-first Analysis workspace; the latest legacy release |

The legacy application used JavaScript, React 18, React Router DOM, Vite 5, and Vitest 2. It stored datasets in IndexedDB and rendered charts with hand-written SVG.

## What changed in 2.0.0

- The repository root is the application; there are no nested version directories.
- The framework is Next.js 16 with the App Router and TypeScript strict mode.
- Routing uses file-system routes with dynamic `[id]` segments.
- Numiq replaces the local analytical implementation for parsing, profiles, aggregation, correlation, outliers, period helpers, and export.
- Numviz replaces the hand-written SVG chart renderer for charts, tables, and metric cards.
- Dashboard HTML export is restored as a static snapshot rendered through Numviz SVG, tables, and metric factories.
- The UI is a redesigned, responsive SaaS workspace with light and dark themes.
- JSA has a custom identity: a lowercase **j** mark with an indigo data point, a theme-aware sidebar lockup, a compact mobile mark, and light/dark SVG assets.
- Documentation now describes the Next.js application and its package integration.

## Data compatibility

Legacy datasets lived in IndexedDB under the origin where the old application was served. The Next.js application uses the same local-first model but a different application origin in most deployments. Existing browser data is not migrated automatically. Export legacy data as CSV or JSON and re-import it into the Next.js application.

The dashboard JSON schema remains a portable JSON document. Dashboards exported from the legacy app may contain component types or references that the current validator repairs or rejects; the import dialog reports validation errors rather than silently accepting a broken dashboard.

## Historical documentation

The legacy README, audit, and release notes were replaced during the migration because they described the Vite application and linked to removed directories. The current documentation describes only the Next.js implementation. Git history retains the old files for anyone who needs the exact legacy text.
