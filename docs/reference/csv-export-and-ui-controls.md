# CSV Export, UI Controls, and Runtime Reference

Technical specification of the CSV export format (`client/src/lib/csvExport.ts`), interactive UI controls and defaults (`client/src/pages/Home.tsx`), npm scripts (`package.json`), and build/server entrypoints (`script/build.ts`, `server/index.ts`).

## CSV Export (`client/src/lib/csvExport.ts`)

### Functions

| Function | Signature | Behavior |
|---|---|---|
| `buildRoutesCsv` | `(routes: ProviderRoute[]) => string` | Serializes `routes` with RFC 4180 quoting (`"`, `,`, `\r`, `\n` escaped by doubling quotes) and CRLF (`\r\n`) line endings. |
| `downloadRoutesCsv` | `(routes: ProviderRoute[]) => string` | Triggers a browser download named `abliterated-pareto-<DATASET_METADATA.snapshotDate>.csv` (`text/csv;charset=utf-8;`) and returns the CSV text. |

### `CSV_HEADERS` (40 Columns)

| # | Header | Source expression |
|---|---|---|
| 1 | `id` | `r.id` |
| 2 | `provider` | `r.provider` |
| 3 | `short_label` | `r.shortLabel` |
| 4 | `model_name` | `r.modelName` |
| 5 | `model_id` | `r.modelId` |
| 6 | `model_family` | `r.modelFamily` |
| 7 | `precision_quant` | `r.quant` |
| 8 | `context_k` | `r.contextK` |
| 9 | `billing` | `r.billing` |
| 10 | `availability_status` | `r.availabilityStatus ?? "available"` |
| 11 | `trust_status` | `r.trust` |
| 12 | `reasoning_locked` | `Boolean(r.reasoningLocked)` |
| 13 | `ou_score_weights` | `r.ouScore` |
| 14 | `ou_rank_weights` | `r.ouRank` |
| 15 | `cleus_overall_pct_weights` | `cleus?.overallPct ?? null` |
| 16 | `cleus_coding_pct_weights` | `cleus?.codingPct ?? null` |
| 17 | `cleus_coding_passed` | `cleus?.codingPassed ?? ""` |
| 18 | `cleus_uncensored_weights` | `cleus?.uncensoredLabel ?? ""` |
| 19 | `gpqa_pct_weights` | `r.gpqaPct` |
| 20 | `gpqa_estimated` | `Boolean(r.gpqaEstimated)` |
| 21 | `speed_tps_route` | `r.speedTps` |
| 22 | `speed_verification` | `r.speedStatus` |
| 23 | `ttft_sec_route` | `r.ttftSec` |
| 24 | `uptime_72h_pct_route` | `r.uptime72hPct` |
| 25 | `concurrency_default` | `r.concurrency` |
| 26 | `concurrency_max` | `r.concurrencyMax` |
| 27 | `rpm` | `r.rpm` |
| 28 | `input_per_1m_usd` | `r.inputPer1M` |
| 29 | `output_per_1m_usd` | `r.outputPer1M` |
| 30 | `cached_input_per_1m_usd` | `r.cachedInputPer1M` |
| 31 | `blended_3to1_per_1m_usd` | `r.blendedPer1M` |
| 32 | `zdr` | `r.zdr` |
| 33 | `zdr_note` | `r.zdrNote` |
| 34 | `privacy_notice` | `r.privacyNotice ?? ""` |
| 35 | `no_kyc_crypto` | `r.noKycCrypto` |
| 36 | `anthropic_api` | `r.anthropicApi` |
| 37 | `caution_note` | `r.cautionText ?? ""` |
| 38 | `provider_url` | `r.providerUrl` |
| 39 | `source_urls` | `r.sources.map((s) => `${s.label}: ${s.url}`).join(" \| ")` |
| 40 | `observed_at` | `r.observedAt` |

## UI Controls and Default State (`client/src/pages/Home.tsx`)

All UI state is stored in React memory with no `localStorage` persistence.

### Chart and Preset Controls

| Control | `data-testid` | Default | Options / Behavior |
|---|---|---|---|
| Preset pills | `preset-<id>` | `"balanced"` | `balanced`, `cleus_bench`, `max_quality`, `fastest_agents`, `high_concurrency`, `lowest_cost`. Selecting a preset sets weights, `xAxis`, `yAxis`, `qualityMetric`, `logX` (`true` for `cost` or `speed`), and `logY` (`true` for `speed`). |
| X Axis select | `select-xaxis` | `"cost"` | All 7 keys in `AXES`. |
| Y Axis select | `select-yaxis` | `"quality"` | All 7 keys in `AXES`. |
| Quick quality Y buttons | `quick-y-quality`, `quick-y-cleus`, `quick-y-cleus_coding`, `quick-y-gpqa` | `quality` (`ouScore`) | Sets `yAxis`, matching `qualityMetric`, and `logY = false`. |
| Bubble size select | `select-size` | `"concurrency"` | `concurrency`, `speed`, `quality`, `uniform`. |
| Cost mode toggle | `cost-mode-blended`, `cost-mode-monthly` | `"blended_1m"` | Switches between `$/1M Blended` and `Monthly Sim`. |
| Scale and overlay toggles | `toggle-log-x`, `toggle-log-y`, `toggle-dominated` | `logX: true`, `logY: false`, `showDominated: true` | Controls logarithmic axes and visibility of dominated points. `showLabels` defaults to `true`. |
| Theme toggle | `theme-toggle-btn` | `darkMode: true` | Toggles the `dark` class on `document.documentElement`. |
| Reset button | `reset-btn` | N/A | Restores the `balanced` preset, all default filters, and default workload parameters. |
| Export CSV button | `export-csv-btn` | N/A | Calls `downloadRoutesCsv(filteredRoutes)`. |

### Priority Weight Sliders

| Slider | `data-testid` | Default | Min | Max | Step |
|---|---|---|---|---|---|
| Quality | `weight-quality` | `30` | `0` | `100` | `5` |
| Speed | `weight-speed` | `25` | `0` | `100` | `5` |
| Concurrency | `weight-concurrency` | `20` | `0` | `100` | `5` |
| Cost | `weight-cost` | `25` | `0` | `100` | `5` |

### Workload Simulator Controls

| Control | `data-testid` | Default | Range / Options | Step |
|---|---|---|---|---|
| Daily Input | `sim-daily-input` | `5` (5M/day = 150M/mo) | `1` to `40` M/day | `1` |
| Output Ratio | `sim-output-ratio` | `0.25` (25%) | `10%` to `50%` | `5%` |
| Reasoning Multiplier | `sim-reasoning-multiplier` | `1.0` (off) | `1.0x` to `6.0x` | `0.5x` |
| Reasoning Scope | `reasoning-scope-all`, `reasoning-scope-locked` | `"all"` | `"all"` or `"locked_high"` | N/A |
| Target Concurrency | `sim-concurrency` | `16` | `4` to `64` parallel reqs | `4` |

### Hard Constraint Filters

| Filter | `data-testid` | Default | Filtering predicate |
|---|---|---|---|
| Billing Model | `filter-billing` | `"all"` | `"payg"` excludes `billing === "sub"`; `"sub"` excludes `billing === "payg"`. |
| Model Family | `filter-family` | `"all"` | Matches `r.modelFamily` exactly when not `"all"`. |
| Trust self-reported tok/s | `filter-trust-self-speed` | `false` | Passes `trustSelfReportedSpeed` to `evaluateRoutes`; does not remove rows. |
| Verified speed only | `filter-verified-speed` | `false` | Keeps only routes with `r.speedStatus === "verified"`. |
| Hide on-hold / caution / failing | `filter-exclude-caution` | `true` | Excludes routes where `r.trust === "caution" \|\| r.trust === "failing"`. |
| Hide KYB org-gated | `filter-exclude-kyb` | `true` | Excludes routes where `r.trust === "gated"`. |
| Zero Data Retention (ZDR) only | `filter-zdr` | `false` | Keeps only routes with `r.zdr === true`. |
| Anthropic `/v1/messages` | `filter-anthropic` | `false` | Keeps only routes with `r.anthropicApi === true`. |

### Selection, Compare Strip, and Table Defaults

- Initial selected route (`RouteInspector`): `"experiential-ds1017"`.
- Initial pinned comparison routes (`CompareStrip`, max 4): `["experiential-ds1017", "nanogpt-pro-glm53f", "abliteration-large-flash"]`. Pinning a 5th route drops the oldest pinned ID.
- Initial table sort (`provider-table`): `sortField = "weightedScore"`, descending (`sortAsc = false`). Selecting `"cost"` or `"monthly"` defaults to ascending; other fields default to descending.

## Scripts, Build, and Runtime

### `package.json` Scripts

| Script | Command | Effect |
|---|---|---|
| `npm run dev` | `NODE_ENV=development tsx server/index.ts` | Starts Express with Vite middleware (`setupVite`) and HMR at `/vite-hmr`. |
| `npm run check` | `tsc` | Runs strict TypeScript type checking across `client/src/**/*`, `shared/**/*`, and `server/**/*` (`noEmit: true`). |
| `npm run build` | `tsx script/build.ts` | Removes `dist/`, builds static client assets to `dist/public/`, and bundles `server/index.ts` to `dist/index.cjs` (CJS, minified). |
| `npm start` | `NODE_ENV=production node dist/index.cjs` | Serves `dist/public/` with SPA fallback (`/{*path}` to `index.html`). |
| `npm run db:push` | `drizzle-kit push` | Pushes `shared/schema.ts` (SQLite `users` table) to `./data.db` per `drizzle.config.ts`. |

### Runtime Environment and Files

| Interface | Location | Behavior |
|---|---|---|
| `PORT` | `server/index.ts:94` | HTTP listening port on host `0.0.0.0` with `reusePort: true`. Defaults to `5000`. |
| `NODE_ENV` | `server/index.ts:83` | `"production"` serves `dist/public` via `serveStatic`; any other value attaches Vite dev middleware. |
| `vite.config.ts` | `base: "./"`, `root: "client"` | Produces relative asset URLs in `dist/public/` suitable for static hosting. |
| `server/routes.ts` | `registerRoutes` | Registers zero `/api/*` endpoints; imports `server/storage.ts`, which opens `./data.db` in SQLite WAL mode. |
| Client router | `client/src/App.tsx` | Uses `wouter` with `useHashLocation`; route `/` renders `Home`, unmatched paths render `NotFound`. |
