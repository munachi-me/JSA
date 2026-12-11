# Contributing to JSA

Thanks for improving JSA. The project is a Next.js application with a local-first data model and two published engines: Numiq for analytics and Numviz for visualization.

## Before you start

- Read [README.md](README.md) and [docs/DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md).
- For architecture changes, read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- For package work, read [docs/PACKAGES.md](docs/PACKAGES.md).
- Use Node.js 20.9 or later.

## Development setup

```bash
npm install
npm run dev
```

Run the checks before opening a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## What to contribute

Useful contributions include:

- Bug fixes with a reproducible case.
- Accessibility improvements.
- Responsive layout fixes.
- New cleaning steps that are not already provided by Numiq.
- New insight rules with evidence and limitations.
- Documentation corrections.
- Tests for pure logic.

Please avoid:

- Adding a second analytics engine or chart library.
- Forking or copying Numiq or Numviz into this repository.
- Reimplementing a statistical function that Numiq provides.
- Adding decorative controls that do not work.
- Committing secrets, environment files, or generated build output.

## Coding standards

- TypeScript strict mode. Avoid `any`.
- Server Components by default; `"use client"` only when required.
- Use existing UI primitives and CSS variables.
- Keep components focused and typed.
- Add loading, empty, and error states.
- Test light and dark themes and narrow viewports.
- Keep documentation in sync with code.

## Branch and pull request workflow

1. Create a branch from `main`.
2. Make a focused change.
3. Run typecheck, lint, tests, and build.
4. Update documentation if behavior, routes, commands, or architecture changed.
5. Open a pull request with a clear summary, screenshots for UI changes, and the commands you ran.

Do not commit `node_modules/`, `.next/`, `out/`, `coverage/`, `*.tsbuildinfo`, `.env`, or `.env.local`.

## Reporting bugs

Include:

- What you did.
- What you expected.
- What happened.
- Browser and version.
- Whether the dataset was imported or the sample.
- Any console error text.

Do not include sensitive data from a real dataset. Reproduce with the sample data or a small synthetic file.

## Security

Do not open a public issue for a security problem. Report it privately to the maintainers and include enough detail to reproduce it. JSA stores data locally, so avoid sharing exported datasets that contain personal information.
