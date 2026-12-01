# Abliterated LLM Pareto Explorer

Interactive four-axis Pareto frontier explorer for hosted abliterated and uncensored LLM API routes across quality, verified output speed (`tok/s`), concurrency, and effective cost.

Live site: [https://abliteratedpareto.pplx.app](https://abliteratedpareto.pplx.app)

## Overview

Hosted uncensored API pricing and telemetry span pay-as-you-go endpoints, flat weekly input-cap subscriptions, credit-multiplier plans, and vendor-operated benchmarks. This explorer places 24 hosted routes across 7 model families (`2026-12-01` snapshot) on a single client-side Pareto frontier with custom SVG plotting, reasoning-token workload simulation, route comparison, and 40-column CSV export. By default, `caution`, `failing`, and KYB-`gated` routes (including `on_hold` endpoints) are hidden, and `failing` or `on_hold` routes are excluded from dominating active routes.

## Documentation

Documentation lives in [`docs/`](docs/README.md) and is organized using the [Diataxis](https://diataxis.fr) framework:

| Quadrant | Start here |
| --- | --- |
| **Tutorial** (learn by doing) | [Your First Pareto Evaluation](docs/tutorials/first-pareto-evaluation.md) |
| **How-to Guides** (solve a task) | [Build, Run, and Deploy](docs/how-to/build-and-deploy.md) · [Simulate Workloads and Reasoning Costs](docs/how-to/simulate-workload-and-reasoning-costs.md) · [Add or Update a Provider Route](docs/how-to/add-or-update-a-route.md) |
| **Reference** (look up specs) | [Data Schema](docs/reference/data-schema.md) · [Pareto & Scoring API](docs/reference/pareto-and-scoring-api.md) · [CSV Export, UI Controls & Runtime](docs/reference/csv-export-and-ui-controls.md) |
| **Explanation** (understand why) | [Pareto Frontier & Normalization](docs/explanation/pareto-frontier-and-normalization.md) · [Benchmark Provenance & Billing Trade-offs](docs/explanation/benchmark-provenance-and-caveats.md) · [Client-Side Architecture & Static Delivery](docs/explanation/architecture-and-static-delivery.md) |

## Repository map

- `client/`: React 18, TypeScript, Tailwind CSS, Radix UI, and custom SVG scatter plot (`client/src/data/paretoData.ts`, `client/src/lib/pareto.ts`, `client/src/lib/csvExport.ts`, `client/src/pages/Home.tsx`, `client/src/components/ParetoScatterChart.tsx`).
- `server/`: Express static file and Vite dev server wrapper (`server/index.ts`, `server/static.ts`, `server/vite.ts`).
- `shared/`: Shared Drizzle/Zod schema definitions (`shared/schema.ts`).
- `script/build.ts`: Production build script producing static assets in `dist/public/` and server bundle in `dist/index.cjs`.
- `docs/`: Diataxis documentation suite.

## Data snapshot and primary sources

Dataset snapshot date: `2026-12-01` (`client/src/data/paretoData.ts`).

- [RedRouter 72h Benchmarks](https://benchmarks.redrouter.org/)
- [OpenUncensored Rankings](https://openuncensored.com/rankings)
- [Cleus Abliterated Bench](https://cleus.ai/abliterated)
- [Inference Directory](https://inferencedirectory.xyz/cybersec/subscriptions/)
- [UncensoredBench Providers](https://uncensoredbench.com/providers/)

## License

MIT
