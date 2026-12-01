# Pareto Frontier Dominance and Normalization

Selecting a hosted uncensored LLM route is rarely a single-metric decision. A route that wins on raw benchmark score may fail on throughput or cost ten times as much under heavy reasoning workloads, while the cheapest subscription may cap parallel concurrency below what an agent loop needs. The explorer separates hard dominance (Pareto optimality) from soft preference ranking (weighted multi-objective utility) so trade-offs remain visible rather than hidden inside one opaque rank.

## Why Both 2D and 4D Pareto Frontiers Exist

A 2D scatter plot can only display two axes at once, typically cost on the horizontal axis and a quality, speed, or concurrency metric on the vertical axis. A route that appears dominated on a 2D Cost-versus-Quality plot may still be strictly optimal in four dimensions because it delivers higher verified output speed or higher parallel concurrency than every cheaper or higher-scoring alternative.

Computing both `isPareto2D` and `isPareto4D` solves this visual blind spot. The 2D frontier traces the exact optimal envelope for the pair of axes currently on screen, while the 4D frontier preserves routes that justify themselves along one of the two off-chart axes. When the chart hides dominated points, keeping routes that belong to either the 2D or 4D frontier prevents off-axis specialists from disappearing silently.

## Why Failing and On-Hold Routes Cannot Dominate Active Routes

An attractive listed price or historical benchmark score is meaningless if the endpoint cannot serve traffic. In `evaluateRoutes`, any route with `trust === "failing"` or `availabilityStatus === "on_hold"` is excluded from both the 2D and 4D frontiers and skipped as a candidate dominator in pairwise checks.

Without this rule, a broken or paused endpoint with low nominal pricing could mathematically dominate live, working providers and remove them from the frontier whenever the user turns off the default trust filter to inspect audit states. For the same reason, `failing` routes also receive a hard cap on their weighted score (`min(weightedScore * 0.25, 18)`) so they never surface at the top of the table even when shown.

## Why Normalization Mixes Linear and Logarithmic Scales

Raw metrics span radically different numerical distributions. Quality scores (OpenUncensored, Cleus, GPQA) cluster in a tight linear band between roughly 45 and 95 points, where a five-point gap represents a substantial capability difference. Cost, output speed, and concurrency span orders of magnitude: blended costs range from fractions of a dollar per million tokens to tens of dollars, speeds range from tens to hundreds of tokens per second, and concurrency ranges from single digits to 64 or more parallel streams.

Linear min-max scaling across multi-order-of-magnitude variables compresses the lower end of the distribution into a narrow sliver, making a 2x cost difference between two inexpensive routes look negligible next to one expensive outlier. Normalizing cost, speed, and concurrency on a base-10 logarithmic scale treats proportional improvements symmetrically across the range, while keeping quality on a linear scale preserves direct interpretability of percentage-point gaps.

## Why Speed and Concurrency Anchor Their Lower Bounds

Min-max normalization computed purely from the currently filtered subset can behave erratically when a filter narrows the catalog to a few fast routes. If the slowest visible route runs at 130 tok/s, an unanchored normalization would score that verified 130 tok/s route at `0`, placing it below an unverified route that receives the missing-data penalty of `10`.

Anchoring the speed lower bound at `min(35, ...validSpeeds)` (with an upper floor of `500` tok/s) and the concurrency lower bound at `min(4, ...validConcs)` (with an upper floor of `64`) eliminates that inversion. Verified 130 to 190 tok/s routes and verified 8x to 16x concurrency routes always score well above unverified or unlisted entries regardless of which subset of providers is active.

## Why Missing and Self-Reported Telemetry Take Conservative Penalties

Many hosted uncensored endpoints omit concurrency ceilings, have not yet been polled by RedRouter, or publish only self-reported throughput figures. Treating missing values as zero is overly punitive when an axis is lightly weighted, yet ignoring missing dimensions during scoring or imputing averages would reward providers for omitting inconvenient measurements.

The scoring engine takes a conservative middle ground:

- Unbenchmarked quality values receive a fixed normalized score of `15`.
- Unlisted concurrency values receive `15`.
- Unverified or untrusted self-reported speeds receive `10`.
- In 4D dominance checks, missing values map to `-1`, which ensures an unmeasured route can never dominate a route with verified positive measurements, while still allowing a known stronger route to dominate it.

This asymmetry creates a clear incentive: routes with verified telemetry are never displaced from the frontier by unverified claims, and users who explicitly want to test provider-claimed throughput can opt in via the self-reported speed toggle without blurring the default baseline.

For the exact mathematical formulas and bounds, consult the [Pareto Engine and Scoring API Reference](../reference/pareto-and-scoring-api.md).
