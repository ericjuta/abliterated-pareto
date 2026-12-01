# How to Simulate Workloads and Reasoning Costs

Use this guide to model your real token volume, reasoning-token overhead, concurrency floor, and compliance filters, then export the ranked shortlist.

## Configure your monthly token volume

1. Switch the cost axis toggle above the scatter chart from **$/1M Blended** to **Monthly Sim** (or click **Plot Monthly $ on Chart** inside the **Workload Cost Simulator** panel).
2. Set **Daily Input Tokens** (`1M/day` to `40M/day`) to match your expected daily prompt volume. The simulator multiplies this figure by `30` days.
3. Set **Output / Input Ratio** (`10%` to `50%`) to match your visible completion length relative to prompt tokens.

## Apply reasoning-token overhead

1. Move **Reasoning Multiplier** between `1.0x` (no hidden thinking overhead) and `6.0x` (billed output equals `6x` visible output).
2. Choose the reasoning scope below the slider:
   - Select **All routes** to apply the multiplier across every route in the catalog.
   - Select **Locked-high only** to apply the multiplier strictly to providers that enforce high reasoning effort (`reasoningLocked: true`) while leaving configurable routes at `1.0x`.
3. Inspect the horizontal axis and the ranked table's monthly cost column to compare flat weekly input-cap subscriptions against credit-multiplier plans and pay-as-you-go endpoints under your chosen multiplier.

## Enforce concurrency, trust, and compliance filters

1. Set **Target Concurrency** (`4` to `64` parallel requests) in the **Workload Cost Simulator**. Routes whose published concurrency ceiling falls below this value are visually flagged in the table and recorded as `false` in the CSV export's `Meets Concurrency Target` column.
2. In the hard filters panel, enable the constraints required by your workload:
   - **Zero Data Retention (ZDR) only**: keep only endpoints with `zdr: true`.
   - **Anthropic /v1/messages (Claude Code)**: keep only routes supporting the Anthropic Messages API (`anthropicApi: true`).
   - **Verified speed only (RedRouter/OU)**: exclude endpoints whose throughput is `self_reported` or `unlisted`.
   - **Trust self-reported tok/s (Lyber/Boundless)**: enable only if you want self-reported throughput values included in chart plotting and 4D dominance scoring; leave off to restrict numeric speed to independently verified telemetry.
   - **Hide on-hold / caution / failing** and **Hide KYB org-gated (Boundless)**: keep enabled for ready-to-use endpoints, or toggle off to audit gated, paused, or degraded routes.

## Tune dimension weights and export the shortlist

1. Click a preset pill in the header (**Balanced Pareto**, **Cleus Bench**, **Max Raw IQ**, **Fastest Agents**, **High Concurrency**, or **Lowest Cost**) or drag the four weight sliders (**Quality**, **Speed**, **Concurrency (parallel)**, **Cost**) to reflect your priorities.
2. Pin up to four candidate routes in the ranked table to inspect them side by side in the **Pinned Comparison Strip**.
3. Click **Export CSV** in the header to download `abliterated-pareto-<snapshotDate>.csv` containing the filtered routes, simulated monthly spend, Pareto flags, and effective speeds for your active settings.
4. Click the reset button next to **Export CSV** to restore all weights, simulator sliders, and filters to their defaults.

For exact formulas used by `computeMonthlyCost` and `evaluateRoutes`, see the [Pareto Engine and Scoring API Reference](../reference/pareto-and-scoring-api.md).
