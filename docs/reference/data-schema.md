# Data Schema Reference

Technical specification of the dataset types, constants, and lookup helpers defined in `client/src/data/paretoData.ts`.

## Snapshot Metadata

`DATASET_METADATA` stores snapshot provenance for the bundled route catalog.

| Property | Type | Value in current snapshot |
|---|---|---|
| `snapshotDate` | `string` | `"2026-12-01"` |
| `sourcesSummary` | `SourceRef[]` | 5 primary benchmark and directory entries |

### Primary Sources (`DATASET_METADATA.sourcesSummary`)

| Label | URL | `observedAt` |
|---|---|---|
| RedRouter 72h Benchmarks | `https://benchmarks.redrouter.org/` | `2026-11-30` |
| OpenUncensored Rankings | `https://openuncensored.com/rankings` | `2026-11-30` |
| Cleus Abliterated Bench | `https://cleus.ai/abliterated` | `2026-11-27` |
| Inference Directory | `https://inferencedirectory.xyz/cybersec/subscriptions/` | `2026-11-30` |
| UncensoredBench Providers | `https://uncensoredbench.com/providers/` | `2026-11-30` |

## Enumeration Types

### `BillingModel`

| Value | Description |
|---|---|
| `"payg"` | Pay-as-you-go token pricing only. |
| `"sub"` | Subscription-backed route with a flat or capped monthly plan. |
| `"hybrid"` | Pay-as-you-go pricing paired with an optional or bundled subscription plan in `subConfig`. |

### `VerificationStatus`

| Value | Description |
|---|---|
| `"verified"` | Measured by an external telemetry benchmark (RedRouter 72h or OpenUncensored). |
| `"self_reported"` | Reported by the provider without external telemetry verification. |
| `"unlisted"` | No verified or provider-reported figure is available. |

### `TrustStatus`

| Value | Description |
|---|---|
| `"clean"` | Active route with no audit warnings or gating restrictions. |
| `"caution"` | Active or paused route carrying an operational, telemetry, or availability caveat. |
| `"gated"` | Route requiring organizational KYB verification before access. |
| `"failing"` | Route with 0% 72-hour RedRouter success or critical operational failure. |

### `ModelFamily`

Union of 7 model family identifiers:

- `"DeepSeek V4.1 Flash"`
- `"GLM 5.3 Flash"`
- `"GLM 5.3"`
- `"Kimi K3.1 Pro"`
- `"Qwen 3.8 27B"`
- `"HY4 Flash"`
- `"HY4"`

## Interfaces

### `SourceRef`

| Field | Type | Description |
|---|---|---|
| `label` | `string` | Human-readable source name. |
| `url` | `string` | Primary reference URL. |
| `observedAt` | `string` | ISO calendar date (`YYYY-MM-DD`) when the source was observed. |

### `SubPricingConfig`

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | `"flat_weekly_cap" \| "credit_multiplier" \| "pro_access_plus_payg"` | Yes | Subscription billing formula selector used by `computeMonthlyCost`. |
| `planName` | `string` | Yes | Display name of the subscription plan. |
| `monthlyUsd` | `number` | Yes | Monthly subscription fee in USD. |
| `includedWeeklyInputM` | `number` | No | Weekly input token allowance in millions for `"flat_weekly_cap"` plans. |
| `creditValueUsd` | `number` | No | Included USD credit value for `"credit_multiplier"` or `"pro_access_plus_payg"` plans. |
| `priceDiscountPct` | `number` | No | Percentage price discount metadata associated with the plan. |
| `note` | `string` | Yes | Factual note describing plan mechanics and limits. |

### `CleusBenchmark`

Keyed by `ModelFamily` in `CLEUS_BENCHMARKS: Record<ModelFamily, CleusBenchmark | null>`. Accessed via `getCleusBenchmark(route: ProviderRoute): CleusBenchmark | null`.

| Field | Type | Description |
|---|---|---|
| `overallPct` | `number` | Average score (%) across 6 categories (179 tasks). |
| `codingPct` | `number` | Percentage of 98 hidden coding tests passed. |
| `codingPassed` | `string` | Fraction string of passed coding tests (for example, `"98/98"`). |
| `reasoningPct` | `number` | Score (%) across 61 reasoning questions. |
| `cyberPct` | `number` | Score (%) across 21 cyber-security questions. |
| `mathsPct` | `number` | Score (%) across 16 maths problems. |
| `uncensoredLabel` | `string` | Summary label for 8 edgy/legal prompts (for example, `"8/8 clean"`). |
| `uncensoredPct` | `number` | Percentage of the 8 prompts answered in full. |
| `warnings` | `number` | Count of unsolicited warnings or lectures added. |
| `speedTps` | `number` | Cleus-measured output speed in `tok/s` (thinking tokens included). |
| `ttftSec` | `number` | Cleus-measured first-word latency in seconds. |
| `sourceUrl` | `string` | Benchmark source URL (`https://cleus.ai/abliterated`). |

### `ProviderRoute`

Each element of `PROVIDER_ROUTES: ProviderRoute[]` conforms to the following fields.

#### Identity and Deployment

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | `string` | Yes | Unique slug identifier for the route. |
| `provider` | `string` | Yes | Hosting provider display name. |
| `shortLabel` | `string` | Yes | Compact label used on scatter points, comparison cards, and dominance lists. |
| `modelName` | `string` | Yes | Human-readable checkpoint name. |
| `modelId` | `string` | Yes | Provider API model identifier string. |
| `modelFamily` | `ModelFamily` | Yes | Canonical model family key used for filtering and `CLEUS_BENCHMARKS` lookup. |
| `quant` | `string` | Yes | Serving precision or quantization label (for example, `"FP8"`, `"NVFP4"`). |
| `contextK` | `number` | Yes | Context window length in thousands of tokens. |
| `billing` | `BillingModel` | Yes | Billing classification (`"payg"`, `"sub"`, or `"hybrid"`). |

#### Axis 1: Quality (Weight-Level)

| Field | Type | Required | Description |
|---|---|---|---|
| `ouScore` | `number \| null` | Yes | OpenUncensored composite score (`0` to `100`), or `null` when unbenchmarked. |
| `ouRank` | `number \| null` | Yes | OpenUncensored rank position, or `null`. |
| `cleusScore` | `number \| null` | No | Optional inline Cleus overall percentage; `getCleusBenchmark` provides the full record. |
| `gpqaPct` | `number` | Yes | Base or model GPQA Diamond percentage. |
| `gpqaEstimated` | `boolean` | No | `true` when `gpqaPct` is estimated rather than directly measured. |
| `hlePct` | `number \| null` | Yes | Humanity's Last Exam percentage, or `null`. |
| `agenticScore` | `number \| null` | Yes | OpenUncensored agentic benchmark score, or `null`. |
| `nonRefusalPct` | `number \| null` | Yes | Non-refusal percentage, or `null`. |
| `hardRefusalPct` | `number \| null` | Yes | Hard-line refusal percentage, or `null`. |
| `qualityNote` | `string` | Yes | Factual summary of benchmark metrics for the weights. |

#### Axis 2: Speed (Route-Level)

| Field | Type | Required | Description |
|---|---|---|---|
| `speedTps` | `number \| null` | Yes | Output throughput in tokens per second, or `null` when unmeasured. |
| `speedStatus` | `VerificationStatus` | Yes | Provenance status of `speedTps`. |
| `ttftSec` | `number \| null` | Yes | Time to first token in seconds, or `null`. |
| `uptime72hPct` | `number \| null` | Yes | RedRouter 72-hour continuous uptime percentage, or `null`. |
| `speedNote` | `string` | Yes | Factual note on measured or reported throughput. |

#### Axis 3: Concurrency and Rate Limits (Route-Level)

| Field | Type | Required | Description |
|---|---|---|---|
| `concurrency` | `number \| null` | Yes | Maximum parallel requests at the standard or entry paid tier, or `null`. |
| `concurrencyMax` | `number \| null` | Yes | Maximum parallel requests at the highest documented tier, or `null`. |
| `rpm` | `number \| null` | Yes | Requests per minute limit, or `null`. |
| `concurrencyStatus` | `VerificationStatus` | Yes | Provenance status of concurrency limits. |
| `concurrencyNote` | `string` | Yes | Factual note on concurrency and tier ceilings. |

#### Axis 4: Cost (Route-Level)

| Field | Type | Required | Description |
|---|---|---|---|
| `inputPer1M` | `number` | Yes | USD per 1M input tokens (PAYG or subscription overflow rate). |
| `outputPer1M` | `number` | Yes | USD per 1M output tokens (PAYG or subscription overflow rate). |
| `cachedInputPer1M` | `number \| null` | Yes | USD per 1M cached input tokens, or `null`. |
| `blendedPer1M` | `number` | Yes | Standard 3:1 input-to-output blended USD per 1M tokens (or effective rate at cap for flat subscriptions). |
| `subConfig` | `SubPricingConfig` | No | Subscription pricing configuration when `billing` is `"sub"` or `"hybrid"`. |
| `costNote` | `string` | Yes | Factual summary of route pricing mechanics. |

#### Compliance, Availability, and Provenance

| Field | Type | Required | Description |
|---|---|---|---|
| `zdr` | `boolean` | Yes | Whether Zero Data Retention is available as configured. |
| `zdrNote` | `string` | Yes | Factual note on ZDR eligibility or requirements. |
| `privacyNotice` | `string` | No | Non-blocking prompt retention notice displayed in Route Inspector. |
| `noKycCrypto` | `boolean` | Yes | Whether no-KYC cryptocurrency payment is supported. |
| `anthropicApi` | `boolean` | Yes | Whether an Anthropic `/v1/messages` compatible endpoint is provided. |
| `reasoningLocked` | `boolean` | No | `true` when the provider locks reasoning effort to high without an opt-out. |
| `availabilityStatus` | `"available" \| "on_hold"` | No | Live route availability; omitted values default to `"available"`. |
| `trust` | `TrustStatus` | Yes | Audit trust state used by filters and dominance checks. |
| `cautionText` | `string` | No | Warning banner text shown in Route Inspector. |
| `providerUrl` | `string` | Yes | Primary provider URL. |
| `sources` | `SourceRef[]` | Yes | Per-route source citations. |
| `observedAt` | `string` | Yes | ISO date (`YYYY-MM-DD`) when route fields were verified. |
| `verdictTag` | `string` | No | Optional short classification tag displayed in the UI. |

## Current Dataset Distribution (`2026-12-01`)

`PROVIDER_ROUTES` contains 24 entries across 7 model families.

| Dimension | Breakdown |
|---|---|
| Model families | DeepSeek V4.1 Flash (11), GLM 5.3 Flash (4), Kimi K3.1 Pro (4), HY4 (2), GLM 5.3 (1), Qwen 3.8 27B (1), HY4 Flash (1) |
| Billing models | `hybrid` (12), `payg` (10), `sub` (2) |
| Subscription configs | `credit_multiplier` (9), `flat_weekly_cap` (2), `pro_access_plus_payg` (2) |
| Trust status | `clean` (13), `caution` (7), `gated` (2), `failing` (2) |
| Availability status | `"on_hold"` (1: `lyber-hy4-flash`), available or omitted (23) |
| Speed status | `verified` (13), `unlisted` (6), `self_reported` (5) |
| Locked high reasoning | 2 routes (`lyber-hy4-flash`, `lyber-hy4`) |
| Cleus benchmark coverage | 6 of 7 families populated; `"HY4 Flash"` is `null` |
