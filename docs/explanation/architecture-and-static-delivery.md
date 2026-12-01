# Client-Side Architecture and Static Delivery

Although the repository layout includes both `client/` and `server/` directories alongside a Drizzle/SQLite schema, the Abliterated LLM Pareto Explorer executes entirely in the browser against a statically compiled dataset. Understanding why those layers exist clarifies where changes take effect and why the production artifact can be hosted without a backend database.

## Why the Catalog Lives as Typed Static Data

Benchmark snapshots for hosted uncensored endpoints change on a cadence of days or weeks rather than milliseconds, and every route entry carries structured provenance citations, pricing sub-configurations, and audit notes that benefit from compile-time validation. Storing the 24 routes and 7 model-family Cleus records directly in `client/src/data/paretoData.ts` lets TypeScript enforce strict schema conformance across every edit before anything ships.

Compiling the catalog into the client bundle also guarantees zero-latency recalculation. Every slider adjustment, axis switch, reasoning-multiplier sweep, and constraint toggle runs `evaluateRoutes` synchronously inside `useMemo`, recalculating 2D and 4D dominance across all routes in sub-millisecond time without network round-trips or API rate limits.

## Why the Scatter Plot Uses Custom SVG Instead of Recharts

The repository includes `recharts` in `package.json` and a generic shadcn wrapper in `client/src/components/ui/chart.tsx`, which comes from the starter UI kit. The actual Pareto frontier plot in `client/src/components/ParetoScatterChart.tsx`, however, is rendered as a custom responsive SVG measured via `ResizeObserver`.

Custom SVG gives direct control over behaviors that are awkward to express cleanly in stock chart libraries: logarithmic tick thinning tailored to token costs and throughput scales, piecewise step-function frontier envelopes overlaid behind scatter markers, multi-dimensional visual encoding (bubble radius mapped to concurrency, speed, or quality), pinned comparison rings, and non-overlapping label placement across dark and light themes.

## Why Routing Uses Hash Locations and State Stays In-Memory

Because the Vite build sets `base: "./"` and emits a self-contained static directory in `dist/public/`, the application may be deployed at arbitrary subpaths or static hosts without server-side rewrite rules. Using `wouter` with `useHashLocation` ensures client-side routing works consistently on static hosts without broken deep links.

Similarly, UI selections, priority weights, workload parameters, pinned comparison routes, and the dark/light theme toggle live exclusively in React component state rather than `localStorage` or a backend store. Keeping state ephemeral avoids stale filter states surviving across dataset snapshots (for example, when a route ID is renamed or a previously hidden route becomes active) and guarantees a deterministic starting view on every load.

## Role of the Express Server and Dormant SQLite Scaffold

The `server/` and `shared/` directories originate from a full-stack Express + Vite + Drizzle template. In this application, `server/index.ts` serves two practical functions: attaching Vite's HMR dev middleware during local development and serving the compiled `dist/public/` static bundle in production via `dist/index.cjs`.

`server/routes.ts` registers no `/api/*` endpoints, and the `users` table in `shared/schema.ts` and `DatabaseStorage` in `server/storage.ts` are unused by the frontend. Because `server/routes.ts` still imports `storage`, starting the Express server opens `./data.db` in SQLite WAL mode on disk, even though no user records are read or written. When deploying purely static output (`dist/public/`), neither the Express bundle nor SQLite is involved at all.

For exact build scripts, environment variables, and control defaults, consult the [CSV Export, UI Controls, and Runtime Reference](../reference/csv-export-and-ui-controls.md).
