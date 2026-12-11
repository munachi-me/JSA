# Deployment

JSA is a standard Next.js 16 application. It has no database, no server-side dataset store, and no required secret. Deploy it to Vercel or any Node.js host that can run `next start`.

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
| `NEXT_PUBLIC_SITE_URL` | No | Canonical origin used by metadata, Open Graph, Twitter cards, and the sitemap. Example: `https://jsa.example.com` |
| `PORT` | No | Port for `next start`. Defaults to `3000`. |

`NEXT_PUBLIC_SITE_URL` is public by design. Do not put secrets in any `NEXT_PUBLIC_*` variable.

## Vercel

1. Import the repository into Vercel.
2. Framework preset: Next.js.
3. Build command: `npm run build`.
4. Install command: `npm ci`.
5. Output: Vercel detects the Next.js output automatically.
6. Add `NEXT_PUBLIC_SITE_URL` under Project Settings → Environment Variables for Production (and Preview if desired).

Vercel runs the build and serves both static and dynamic routes. No additional runtime configuration is required.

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

## Static export

JSA is not configured for `output: "export"`. The app uses the App Router and dynamic route segments; the standard Next.js server build is the supported deployment. If you need a static host, verify that every route works with your host's rewrites and that the dynamic segments resolve correctly.

## Caching and headers

- Next.js serves hashed static assets with long-lived caching.
- HTML routes should not be cached indefinitely; dataset state is client-side and changes independently of the server.
- `poweredByHeader` is disabled in `next.config.ts`.
- If you add security headers, do not block `blob:` or `data:` URLs used for CSV/JSON downloads.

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
| 404 on a direct dynamic URL | Host is not rewriting to the Next.js server | Use a Next.js-compatible host or configure rewrites for all routes |

## Post-deployment checks

1. Open `/` and load the sample dataset.
2. Import a small CSV.
3. Add a cleaning step and preview it.
4. Run an analysis and create a KPI.
5. Build and save a chart.
6. Generate insights.
7. Create a dashboard and add the chart.
8. Export the cleaned CSV.
9. Toggle light and dark themes.
10. Open the app at a narrow viewport and use the mobile navigation.
