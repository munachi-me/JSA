# Deployment

JSA is a standard Next.js 16 application that serves one unified product: the public marketing and documentation site and the browser-local analytics workspace. It has no database, no server-side dataset store, and no required secret. Deploy it to Vercel or any Node.js host that can run `next start`.

The public site and workspace must be deployed together. Do not split them into separate projects, subdomains, or deployments; the workspace depends on the same design system, metadata, redirects, and build.

## Requirements

- Node.js 20.9 or later.
- npm 10 or later (or a compatible package manager).
- HTTPS in production. IndexedDB works on HTTP for localhost, but production deployments should use HTTPS.
- Enough browser storage for the datasets users import. JSA does not impose a server-side quota.

## Build

```bash
npm ci
npm run build
npm run start
```

`npm run build` creates an optimized production build. `npm run start` serves it on port 3000 by default. Set `PORT` to change the port.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Canonical origin used by metadata, Open Graph, Twitter cards, `robots.txt`, and the sitemap. Example: `https://jsa.example.com` |
| `PORT` | No | Port for `next start`. Defaults to `3000`. |

`NEXT_PUBLIC_SITE_URL` is public by design. Do not put secrets in any `NEXT_PUBLIC_*` variable.

Set it in production so canonical URLs, Open Graph images, and the sitemap do not point at localhost.

## Vercel

1. Import the repository into Vercel.
2. Framework preset: Next.js.
3. Build command: `npm run build`.
4. Install command: `npm ci`.
5. Output: Vercel detects the Next.js output automatically.
6. Add `NEXT_PUBLIC_SITE_URL` under Project Settings → Environment Variables for Production (and Preview if desired).

Vercel runs the build and serves the public site, documentation, workspace, redirects, `robots.txt`, and `sitemap.xml` from the same project.

If preview deployments are protected by Vercel Authentication, automated browser checks need a Protection Bypass for Automation secret or protection disabled for previews. This affects testing only, not the application.

## Node.js host

```bash
git clone https://github.com/munachi-me/JSA.git
cd JSA
npm ci
npm run build
NEXT_PUBLIC_SITE_URL=https://jsa.example.com npm run start
```

Use a process manager (systemd, PM2, or the platform's process supervisor) to keep `next start` running. Put a reverse proxy such as Nginx or Caddy in front for TLS and compression.

Example systemd unit:

```ini
[Unit]
Description=JSA
After=network.target

[Service]
Type=simple
WorkingDirectory=/srv/jsa
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=NEXT_PUBLIC_SITE_URL=https://jsa.example.com
ExecStart=/usr/bin/npm run start
Restart=always
User=jsa

[Install]
WantedBy=multi-user.target
```

## Docker

A minimal multi-stage Dockerfile:

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=builder /app/public ./public
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./package.json
EXPOSE 3000
CMD ["npm", "run", "start"]
```

Pass `NEXT_PUBLIC_SITE_URL` as a build argument if you need it baked into the build. Because it is a public variable, it is safe to include in the image.

## Routing and redirects

The app uses the App Router. Public pages are static; workspace pages are a mix of static shells and dynamic dataset routes.

`next.config.ts` owns permanent redirects for legacy URLs:

- `/dataset` and `/dataset/:id` → `/app/datasets`
- `/clean` and `/clean/:id` → `/app/clean`
- `/analysis` and `/analysis/:id` → `/app/analysis`
- `/charts` and `/charts/:id` → `/app/visualizations`
- `/chart-builder` and `/chart-builder/:id` → `/app/visualizations/builder`
- `/insights` and `/insights/:id` → `/app/insights`
- `/dashboards` and `/dashboards/:id` → `/app/reports`
- `/app/dataset`, `/app/charts`, `/app/chart-builder`, and `/app/dashboards` → their current `/app` equivalents
- `/releases` → `/changelog`
- `/docs/charts` → `/docs/visualizations`
- `/docs/dashboards` → `/docs/reports`

If you deploy behind a reverse proxy, make sure it forwards all paths to the Next.js server so these redirects and dynamic routes work.

## Static export

JSA is not configured for `output: "export"`. The app uses the App Router, dynamic route segments, server redirects, and metadata routes. The standard Next.js server build is the supported deployment. If you need a static host, verify that every route works with your host's rewrites and that the dynamic segments resolve correctly.

## Caching and headers

- Next.js serves hashed static assets with long-lived caching.
- HTML routes should not be cached indefinitely; workspace state is client-side and changes independently of the server.
- `poweredByHeader` is disabled in `next.config.ts`.
- The public site and workspace share the same origin and CSP/header policy.
- If you add security headers, do not block `blob:` or `data:` URLs used for CSV/JSON downloads.
- `robots.txt` disallows `/app`; the sitemap lists only public routes.

## Data and privacy

- Datasets are stored in the browser's IndexedDB, keyed to the origin.
- A deployment at a new origin does not see data saved at another origin.
- No dataset contents are sent to the Next.js server.
- Clearing browser storage deletes the workspace.
- If users need to move data between origins, export CSV/JSON and re-import.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Build fails with a type error | TypeScript regression | Run `npm run typecheck` locally and fix before deploying |
| Build fails on a package import | Wrong Numviz entry point or version | Import React components from `@munachi-me/numviz/react`; confirm versions in `package.json` |
| Page loads but datasets are missing | Different origin or blocked IndexedDB | Confirm the URL origin matches where the data was saved; check browser storage settings |
| Charts are blank | No rows after filters, or a broken chart reference | Check the dataset and chart settings; the UI shows an inline warning for broken references |
| Metadata URLs point to localhost | `NEXT_PUBLIC_SITE_URL` unset | Set it to the production origin and rebuild |
| Preview deployment requires login | Vercel Deployment Protection | Add a protection bypass secret for automation or disable protection for previews |
| Old workspace URL returns 404 | Reverse proxy or host is not applying Next.js redirects | Confirm all paths reach the Next.js server; redirects are defined in `next.config.ts` |
| Docs article returns 404 | The slug is missing from `src/lib/site/docs/` | Add the `DocPage`, rebuild, and verify `generateStaticParams` includes it |
| Open Graph image fails | Satori layout error in `src/app/opengraph-image.tsx` | Keep every multi-child `<div>` as `display: flex`; run `npm run build` |

## Post-deployment checks

1. Open `/` and confirm the public home, header, footer, and theme toggle render.
2. Open `/features`, `/docs`, one docs article, `/examples`, `/changelog`, `/roadmap`, `/about`, `/contact`, `/pricing`, and `/contributing`.
3. Search the documentation and open an article on a narrow viewport.
4. Open `/app` and load the sample dataset.
5. Import a small CSV.
6. Add a cleaning step and preview it.
7. Run an analysis and create a KPI.
8. Build and save a visualization.
9. Generate insights.
10. Create a report and add the chart.
11. Export the cleaned CSV and a report snapshot.
12. Toggle light and dark themes.
13. Open `/app` at a narrow viewport and use the mobile navigation.
14. Confirm `/dataset` redirects to `/app/datasets` and `/releases` redirects to `/changelog`.
15. Confirm `/robots.txt` disallows `/app` and `/sitemap.xml` lists public routes.
