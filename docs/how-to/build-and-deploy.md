# How to Build, Run, and Deploy

Use this guide to run the development server, build production artifacts, serve the Express bundle, or deploy the static frontend to any static host.

## Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 7)
- `npm`

## Run locally in development

Install exact lockfile dependencies and start the Vite + Express development server:

```bash
npm ci
npm run dev
```

The server listens on `0.0.0.0:5000` by default. To bind a different port, pass `PORT`:

```bash
PORT=3000 npm run dev
```

## Type-check and build for production

Run TypeScript validation and generate the production artifacts:

```bash
npm run check
npm run build
```

`npm run build` executes `tsx script/build.ts`, clears `dist/`, and outputs:

- `dist/public/`: standalone static frontend bundle built with Vite (`base: "./"`).
- `dist/index.cjs`: minified Node CommonJS server bundle built with esbuild.

## Run the production Node server

Start the compiled Express server after building:

```bash
npm start
```

`npm start` sets `NODE_ENV=production` and serves `dist/public/` on `0.0.0.0:${PORT:-5000}` with an SPA fallback to `dist/public/index.html`.

Note: importing the server initializes `./data.db` via `server/storage.ts` (SQLite in WAL mode), even though the Pareto explorer runs entirely in the browser with no `/api/*` calls. `./data.db` is ignored by Git.

## Deploy as a static site

Because Vite compiles with relative asset paths (`base: "./"`) and the client uses hash-based routing (`useHashLocation`), you can deploy `dist/public/` directly to any static host (such as Cloudflare Pages, Netlify, GitHub Pages, or S3) without running Node or configuring server-side SPA rewrite rules:

1. Run `npm ci && npm run check && npm run build`.
2. Publish the contents of `dist/public/` as the site root.
3. Verify that `index.html` loads cleanly and that interactive controls (axis switchers, sliders, CSV export) operate with zero network API errors.

For the full list of npm scripts, environment variables, and bundle targets, see the [CSV Export, UI Controls, and Runtime Reference](../reference/csv-export-and-ui-controls.md).
