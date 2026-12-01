# Pareto Engine and Scoring API Reference

Technical specification of the axis metadata, presets, cost formulas, dominance checks, and multi-objective scoring functions in `client/src/lib/pareto.ts`.

## Types

### `AxisKey`

`"cost" | "quality" | "cleus" | "cleus_coding" | "gpqa" | "speed" | "concurrency"`

### `QualityMetric`

`"ouScore" | "cleusScore" | "cleusCodingPct" | "gpqaPct"`

### `CostMode`

`"blended_1m" | "monthly_sim"`

### `ReasoningScope`

`"all" | "locked_high"`

### `WorkloadConfig`

| Field | Type | Description |
|---|---|---|
| `dailyInputM` | `number` | Million input tokens per day. Monthly input is `dailyInputM * 30`. |
| `outputRatio` | `number` | Visible output-to-input token ratio (for example, `0.25` equals 25% visible output). |
| `reasoningMultiplier` | `number` | Billed output multiplier (`1.0` to `6.0`) covering hidden thinking plus visible answer tokens. |
| `reasoningScope` | `ReasoningScope` | `"all"` applies the multiplier to every route; `"locked_high"` applies it only when `route.reasoningLocked` is truthy. |
| `targetConcurrency` | `number` | Target parallel request count used to set `meetsConcurrencyTarget`. |

### `AxisWeights`

| Field | Type | Range |
|---|---|---|
| `quality` | `number` | `0` to `100` |
| `speed` | `number` | `0` to `100` |
| `concurrency` | `number` | `0` to `100` |
| `cost` | `number` | `0` to `100` |

### `MonthlyCostSim`

| Field | Type | Description |
|---|---|---|
| `monthlyUsd` | `number` | Total simulated monthly spend in USD. |
| `effectivePer1M` | `number` | `monthlyUsd / max(0.001, monthlyInputM + visibleOutputM)`. |
| `billedOutputM` | `number` | `visibleOutputM * appliedMultiplier`. |
| `visibleOutputM` | `number` | `dailyInputM * 30 * outputRatio`. |
| `appliedMultiplier` | `number` | Effective multiplier returned by `getEffectiveReasoningMultiplier`. |
| `breakdown` | `string` | Human-readable cost breakdown string. |

### `EvaluatedRoute`

| Field | Type | Description |
|---|---|---|
| `route` | `ProviderRoute` | Original route record. |
| `costValue` | `number` | Active cost figure (`monthlySim.monthlyUsd` in `"monthly_sim"` mode, or `computeEffectiveBlendedPer1M` in `"blended_1m"` mode). |
| `monthlySim` | `MonthlyCostSim` | Full 30-day workload cost simulation result. |
| `qualityValue` | `number \| null` | Value for the selected `qualityMetric`, or `null`. |
| `speedValue` | `number \| null` | `route.speedTps`, or `null` when `speedStatus === "self_reported"` and `trustSelfReportedSpeed === false`. |
| `concurrencyValue` | `number \| null` | `route.concurrency`. |
| `isPareto2D` | `boolean` | `true` when non-dominated on `(xAxis, yAxis)`, neither coordinate is `null`, and route is neither `failing` nor `on_hold`. |
| `isPareto4D` | `boolean` | `true` when non-dominated across `(qualityValue, speedValue, concurrencyValue, costValue)` and neither `failing` nor `on_hold`. |
| `dominatedBy2D` | `string[]` | `shortLabel` values of routes that strictly dominate this route in 2D. |
| `weightedScore` | `number` | Weighted multi-objective utility score clamped to `[0, 100]`. |
| `meetsConcurrencyTarget` | `boolean \| null` | `null` if `concurrencyValue === null`; otherwise `concurrencyValue >= workload.targetConcurrency`. |
| `normalized` | `{ quality, speed, concurrency, cost }` | Per-axis normalized scores clamped to `[0, 100]`. |

## Constants

### `AXES`

| `key` | `label` | `shortLabel` | `unit` | `higherIsBetter` | Null format |
|---|---|---|---|---|---|
| `cost` | `Cost (Lower is Better)` | `Cost` | `$/1M` | `false` | `N/A` |
| `quality` | `OpenUncensored Score` | `OU Quality` | `pts` | `true` | `N/A` |
| `cleus` | `Cleus Overall (179 Tasks %)` | `Cleus Quality` | `%` | `true` | `N/A` |
| `cleus_coding` | `Cleus Coding (98 Hidden Tests %)` | `Cleus Coding` | `%` | `true` | `N/A` |
| `gpqa` | `Base IQ (GPQA Diamond %)` | `GPQA %` | `%` | `true` | `N/A` |
| `speed` | `Output Speed (tok/s)` | `Speed` | `tok/s` | `true` | `Unlisted` |
| `concurrency` | `Concurrency (Parallel Reqs)` | `Concurrency` | `conc` | `true` | `Unlisted` |

### `PRESETS`

| `id` | `label` | Weights (`Q / S / C / $`) | `xAxis` | `yAxis` | `qualityMetric` |
|---|---|---|---|---|---|
| `balanced` | `Balanced Pareto` | `30 / 25 / 20 / 25` | `cost` | `quality` | `ouScore` |
| `cleus_bench` | `Cleus Bench` | `45 / 15 / 15 / 25` | `cost` | `cleus` | `cleusScore` |
| `max_quality` | `Max Raw IQ` | `55 / 15 / 15 / 15` | `cost` | `gpqa` | `gpqaPct` |
| `fastest_agents` | `Fastest Agents` | `20 / 45 / 25 / 10` | `cost` | `speed` | `ouScore` |
| `high_concurrency` | `High Concurrency` | `20 / 15 / 45 / 20` | `cost` | `concurrency` | `ouScore` |
| `lowest_cost` | `Lowest Cost` | `20 / 15 / 10 / 55` | `cost` | `quality` | `ouScore` |

## Functions

### `formatMoney(val: number): string`

Formats USD amounts by magnitude:

- `val >= 100`: `0` decimal places (`$120`)
- `10 <= val < 100`: `1` decimal place (`$12.0`)
- `1 <= val < 10`: `2` decimal places (`$1.50`)
- `val < 1`: `3` decimal places (`$0.250`)

### `getEffectiveReasoningMultiplier(route, workload): number`

Returns `1` when `Math.max(1, workload.reasoningMultiplier ?? 1) <= 1`. When `workload.reasoningScope === "locked_high"`, returns `mult` if `route.reasoningLocked` is truthy and `1` otherwise. When `workload.reasoningScope === "all"`, returns `mult`.

### `computeEffectiveBlendedPer1M(route, workload): number`

- Returns `route.blendedPer1M` when `appliedMultiplier <= 1` or when `route.subConfig?.type === "flat_weekly_cap"`.
- Otherwise returns `0.75 * route.inputPer1M + 0.25 * appliedMultiplier * route.outputPer1M`.

### `computeMonthlyCost(route, workload): MonthlyCostSim`

Computes 30-day token volumes:

- `monthlyInputM = workload.dailyInputM * 30`
- `visibleOutputM = monthlyInputM * workload.outputRatio`
- `billedOutputM = visibleOutputM * appliedMultiplier`
- `visibleTotalM = Math.max(0.001, monthlyInputM + visibleOutputM)`
- `rawPaygUsd = monthlyInputM * route.inputPer1M + billedOutputM * route.outputPer1M`

Branch behavior by `route.subConfig?.type`:

| `subConfig.type` | Monthly USD formula |
|---|---|
| Omitted (PAYG) | `rawPaygUsd` |
| `"flat_weekly_cap"` (with `includedWeeklyInputM`) | `monthlyCapM = (includedWeeklyInputM * 30) / 7`. If `monthlyInputM <= monthlyCapM`, returns `sub.monthlyUsd` (output included). Otherwise adds `(monthlyInputM - monthlyCapM) * route.inputPer1M + (monthlyInputM - monthlyCapM) * workload.outputRatio * appliedMultiplier * route.outputPer1M`. |
| `"pro_access_plus_payg"` | `credit = sub.creditValueUsd ?? sub.monthlyUsd`. Computes `withPro = sub.monthlyUsd + Math.max(0, rawPaygUsd - credit)` and returns `Math.min(rawPaygUsd, withPro)`. |
| `"credit_multiplier"` (with `creditValueUsd`) | Computes `withSub = sub.monthlyUsd + Math.max(0, rawPaygUsd - sub.creditValueUsd)` and returns `withSub < rawPaygUsd ? withSub : rawPaygUsd`. |

### `getAxisValue(route, axis, costMode, workload, trustSelfReportedSpeed = false): number | null`

Returns the numeric coordinate for `axis`:

- `"cost"`: `computeMonthlyCost(route, workload).monthlyUsd` if `costMode === "monthly_sim"`, else `computeEffectiveBlendedPer1M(route, workload)`.
- `"quality"`: `route.ouScore`.
- `"cleus"`: `getCleusBenchmark(route)?.overallPct ?? null`.
- `"cleus_coding"`: `getCleusBenchmark(route)?.codingPct ?? null`.
- `"gpqa"`: `route.gpqaPct`.
- `"speed"`: `null` if `route.speedStatus === "self_reported" && !trustSelfReportedSpeed`, else `route.speedTps`.
- `"concurrency"`: `route.concurrency`.

### `evaluateRoutes(routes, xAxis, yAxis, qualityMetric, costMode, workload, weights, trustSelfReportedSpeed = false): EvaluatedRoute[]`

Returns `[]` for an empty input array. Otherwise evaluates dominance, normalization, and weighted utility across the filtered route array.

#### Dominance Rules

- **Eligibility**: Routes with `trust === "failing"` or `availabilityStatus === "on_hold"` cannot dominate any other route and always receive `isPareto2D = false` and `isPareto4D = false`.
- **2D dominance**: Route `B` dominates route `A` on `(xAxis, yAxis)` if both coordinates are non-null for both routes, `B` is at least as good as `A` on both axes (respecting `AXES[axis].higherIsBetter`), and `B` is strictly better on at least one axis.
- **4D dominance**: Evaluated over `(qualityValue, costValue, speedValue, concurrencyValue)` where `cost` is minimized and the other three are maximized. Null values map to `-1` during comparison, so an unknown value cannot dominate a known non-negative value.

#### Normalization Bounds and Penalties

| Axis | Scale | Range bounds | Null / Missing score |
|---|---|---|---|
| Quality (`nQ`) | Linear | `[min(validQualities), max(validQualities)]` (fallback `[70, 95]`) | `15` |
| Speed (`nS`) | `log10` | `[min(35, ...validSpeeds), max(500, ...validSpeeds)]` | `10` (`0` if `speedValue <= 0`) |
| Concurrency (`nConc`) | `log10` | `[min(4, ...validConcs), max(64, ...validConcs)]` | `15` |
| Cost (`nCost`) | Inverted `log10` | `[log10(min(costs)), log10(max(costs))]` with floor `0.01` | Not nullable |

When `max === min` on an axis, the normalized score defaults to `100`.

#### Weighted Score

```text
wSum = max(1, weights.quality + weights.speed + weights.concurrency + weights.cost)
weightedScore = (nQ * weights.quality + nS * weights.speed + nConc * weights.concurrency + nCost * weights.cost) / wSum
```

If `route.trust === "failing"`, `weightedScore` is capped to `Math.min(weightedScore * 0.25, 18)`. All normalized values and `weightedScore` are clamped to `[0, 100]`.
