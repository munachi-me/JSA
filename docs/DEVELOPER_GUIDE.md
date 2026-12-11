# Developer guide

This guide covers local setup, coding conventions, component development, routing, error handling, testing, and builds for the Next.js version of JSA.

## Prerequisites

- Node.js 20.9 or later.
- npm 10 or later.
- A modern browser with IndexedDB support.

## Setup

```bash
git clone https://github.com/munachi-me/JSA.git
cd JSA
npm install
npm run dev
```

The development server runs at <http://localhost:3000>. The first visit offers the sample dataset or a file import.

Optional environment configuration:

```bash
cp .env.example .env.local
```

Set `NEXT_PUBLIC_SITE_URL` when you need canonical URLs for metadata, Open Graph tags, or the sitemap. Local development works without it.

## Commands

```bash
npm run dev        # Next.js dev server (Turbopack)
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest run
npm run test:watch # Vitest watch mode
```

Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` before opening a pull request.

## Coding conventions

### TypeScript

- Strict mode is enabled. Do not disable it.
- Avoid `any`. Prefer precise types, discriminated unions, and `unknown` with narrowing.
- Use `type` imports for type-only dependencies (`import type { ... }`).
- Mark component props as `readonly` and inline the prop type unless it is reused.
- Use `satisfies` when a value must conform to a package type without widening it.
- Keep shared domain types in `src/lib/engine/types.ts`.
- Prefer `interface` for object contracts and `type` for unions and aliases.

### React and Next.js

- Default to Server Components. Add `"use client"` only when the component needs state, effects, browser APIs, event handlers, or a browser-only package.
- Do not import Numviz or any browser-only package from `layout.tsx` or a Server Component.
- Keep route files thin: metadata plus a feature component.
- Use `next/link` for navigation and `next/navigation` for programmatic routing.
- Do not use `<a href>` for internal navigation.
- Use the App Router `metadata` export for page titles and descriptions.
- Use `loading.tsx`, `error.tsx`, and `not-found.tsx` for route-level states.

### Components

- Put feature components under `src/components/<feature>/`.
- Put shared primitives under `src/components/ui/`.
- Put brand assets and the reusable logo component under `public/brand/` and `src/components/brand/`.
- Put cross-feature presentational helpers under `src/components/shared/`.
- Prefer the existing primitives (`Button`, `Card`, `Field`, `Select`, `EmptyState`, `InlineAlert`, `StatCard`, `PageHeader`, `SectionHeader`, `DataTableView`) over new one-off markup.
- Keep components focused. If a component grows beyond roughly 300 lines, extract a subcomponent or a helper.
- Use `cn()` from `src/lib/utils.ts` for conditional class names.
- Use `lucide-react` icons with `aria-hidden` when the icon is decorative, and an accessible label on the control.
- Every interactive control must do something. Do not add decorative buttons.

### Styling

- Global styles and design tokens live in `src/app/globals.css`.
- Reuse the CSS variables (`--surface`, `--border`, `--text`, `--text-secondary`, `--accent`, `--radius-*`, `--shadow-*`) instead of hard-coded colors.
- Keep light and dark themes in sync. Test both.
- Avoid excessive gradients, glassmorphism, and glow effects.
- Prefer solid surfaces, subtle borders, and restrained shadows.
- Use the existing spacing scale and typography classes.
- Ensure layouts do not overflow horizontally at 320 px, 390 px, 768 px, 1024 px, and 1440 px.

### Data and state

- `WorkspaceProvider` is the single source of truth for datasets and saved work.
- Do not duplicate dataset state in feature components. Derive it with `useActiveDataset` or read it from `useWorkspace`.
- Persist changes through the provider methods (`saveAnalysis`, `saveKpi`, `saveViz`, `saveDashboard`, etc.) so they are written to IndexedDB.
- Use `toast()` for transient success and failure feedback.
- Use `DialogProvider` for confirmation prompts and destructive actions.
- Keep the original imported dataset immutable. Cleaning steps must return a new dataset.
- Do not send dataset contents to a server. JSA is local-first.

### Analytics and visualization

- Put Numiq calls in `src/lib/analytics/numiq.ts`. Do not import Numiq directly in feature components.
- Put Numviz React imports in Client Components under `src/components/charts/`. The browser-only HTML exporter in `src/lib/analytics/dashboardExport.ts` also imports the Numviz root factories and is marked `"use client"`.
- Do not reimplement a statistical function that Numiq provides.
- Do not add a second chart library. If Numviz lacks a chart type, document the gap.
- Convert analytical results into `ChartData` before passing them to `ChartView`.
- Keep chart and KPI formatting in `src/lib/analytics/format.ts` and `KpiCard.tsx`.

## Adding a route

1. Create `src/app/<route>/page.tsx`.
2. Export `metadata` with a title and description.
3. Render a feature component from `src/components/<feature>/`.
4. If the route has a dynamic dataset id, add `src/app/<route>/[id]/page.tsx`.
5. Add the route to `NAV_ITEMS` in `src/components/shell/AppShell.tsx` only if it belongs in primary navigation.
6. Add the route to the sitemap if it is public and indexable.
7. Test direct URL navigation, refresh, and mobile layout.

## Adding a feature component

1. Decide whether it needs the client. If it only renders static markup, keep it a Server Component.
2. Define a `readonly` props type.
3. Use existing primitives and CSS classes.
4. Add loading, empty, and error states.
5. Add keyboard support and accessible names.
6. Add a unit test if the component contains non-trivial pure logic; otherwise verify it in the browser.

## Error handling

- Use `InlineAlert` for recoverable, local errors.
- Use `toast()` for transient action results.
- Use `DialogProvider` for destructive confirmation.
- Throw only for truly unexpected states; catch and present expected failures.
- Never swallow an error without showing the user something actionable.
- Route-level errors are handled by `src/app/error.tsx` and `src/app/global-error.tsx`.

## Testing

- Unit tests use Vitest and run in Node.
- Test pure logic: parsing, pipeline steps, aggregation, chart data, dashboard layout, insight rules.
- Do not mock Numiq. The integration tests use the real package.
- Browser checks cover rendering, navigation, import/export, themes, and responsiveness.
- See [TESTING.md](TESTING.md) for the current suite and gaps.

Run a single test file:

```bash
npx vitest run src/lib/engine/__tests__/pipeline.test.ts
```

## Build and production check

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run start
```

The production build must complete without type errors or ESLint errors. The build output lists static and dynamic routes; verify that new routes appear as expected.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Dataset missing after refresh | Confirm IndexedDB is available and the browser is not in a private mode that blocks it. The origin must match. |
| Chart does not render | Confirm the chart spec has a valid dimension and measure, and that the cleaned dataset still has rows. |
| Hydration warning | Check that browser-only values are read in effects, not during render. The theme script intentionally uses `suppressHydrationWarning`. |
| Type error in a package import | Confirm the installed package version matches `package.json` and that the import path is correct (`/react` for Numviz React components). |
| Build fails on a Client Component | Check for a Server Component importing a browser-only module or a function passed from server to client. |

## Repository hygiene

- Do not commit `node_modules/`, `.next/`, `out/`, `coverage/`, `*.tsbuildinfo`, `.env`, or `.env.local`.
- Do not commit generated screenshots or temporary test scripts.
- Keep `package-lock.json` in sync with `package.json`.
- Keep documentation current when routes, commands, or architecture change.
