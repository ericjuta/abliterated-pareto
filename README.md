# Abliterated LLM Pareto Explorer

Interactive four-axis Pareto frontier explorer for hosted abliterated and uncensored LLM API routes across quality, verified output speed (`tok/s`), concurrency, and effective cost.

Live site: [https://abliteratedpareto.pplx.app](https://abliteratedpareto.pplx.app)

## What this app solves

Hosted uncensored API pricing and telemetry are fragmented across pay-as-you-go endpoints, weekly input-cap subscriptions, credit-multiplier plans, and vendor-operated benchmarks. This explorer places 24 hosted routes on a single interactive frontier so you can filter out unverified claims, stress-test reasoning-token multipliers, and inspect per-route caveats before committing workload spend.

## Key capabilities

- Four-axis Pareto evaluation across Quality, Speed (`tok/s`), Concurrency, and Cost (`$/1M` blended or monthly workload spend).
- Quality axis switcher across OpenUncensored, Cleus 179-task overall, Cleus Coding (`98` hidden tests), and GPQA Diamond.
- Speed verification toggle comparing verified 72-hour RedRouter telemetry against self-reported provider speeds.
- Workload simulator with daily input volume, output ratio, and a `1.0x` to `6.0x` reasoning token multiplier that preserves flat weekly input-cap subscription math.
- Availability and trust filters that hide `On hold` and `Failing` routes by default and prevent them from dominating active Pareto routes.
- Route Inspector, side-by-side Compare strip, Methodology and benchmark caveats dialog, and CSV export.

## Repository layout

- `client/`: React 18, TypeScript, Tailwind CSS, Recharts, and Radix UI frontend (`client/src/data/paretoData.ts`, `client/src/lib/pareto.ts`, `client/src/pages/Home.tsx`).
- `server/`: Express static and Vite dev server wrapper (`server/index.ts`, `server/static.ts`).
- `shared/`: Shared schema definitions (`shared/schema.ts`).
- `script/build.ts`: Production build script producing static client assets in `dist/public` and server bundle in `dist/index.cjs`.

## Local development

Requires Node.js 20+.

```bash
npm ci
npm run dev
```

Type-check and build for production:

```bash
npm run check
npm run build
npm start
```

The static bundle written to `dist/public/` can be deployed directly to any static host.

## Data snapshot and sources

Dataset snapshot date: `2026-12-01` (`client/src/data/paretoData.ts`).

- [RedRouter 72h Benchmarks](https://benchmarks.redrouter.org/)
- [OpenUncensored Rankings](https://openuncensored.com/rankings)
- [Cleus Abliterated Bench](https://cleus.ai/abliterated)
- [Inference Directory](https://inferencedirectory.xyz/cybersec/subscriptions/)
- [UncensoredBench Providers](https://uncensoredbench.com/providers/)

## License

MIT
