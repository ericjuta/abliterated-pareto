# How to Add or Update a Provider Route

Use this guide when adding a new hosted LLM endpoint, updating pricing or 72-hour speed telemetry, or refreshing the dataset snapshot in `client/src/data/paretoData.ts`.

## Add or edit a route entry

1. Open `client/src/data/paretoData.ts`.
2. Locate the `PROVIDER_ROUTES` array and append a new `ProviderRoute` object (or modify an existing entry by `id`).
3. Ensure the `id` is unique and lowercase kebab-case (for example, `provider-model-variant`).
4. Set `modelFamily` to one of the union members in `ModelFamily`. If you are introducing a new model family:
   - Add the new literal to `export type ModelFamily` in `client/src/data/paretoData.ts`.
   - Add a matching entry to `CLEUS_BENCHMARKS` in `client/src/data/paretoData.ts` (or set it to `null` if Cleus has not published a score for that family).
   - Add a matching `<SelectItem>` for the new family in the Model Family filter dropdown inside `client/src/pages/Home.tsx`.
5. Populate pricing fields according to `billing`:
   - For `"payg"`: set `inputPer1M`, `outputPer1M`, `cachedInputPer1M`, and `blendedPer1M`, and omit `subConfig`.
   - For `"sub"` or `"hybrid"`: set `inputPer1M`, `outputPer1M`, `cachedInputPer1M`, and `blendedPer1M` (used for blended reference and overflow math) and supply a `subConfig` matching `SubPricingConfig` (`planName`, `monthlyUsd`, `note`, plus `type`-specific fields):
     - `type: "flat_weekly_cap"` with `includedWeeklyInputM` (overflow uses `route.inputPer1M` and `route.outputPer1M`).
     - `type: "pro_access_plus_payg"` with optional `creditValueUsd` (defaults to `monthlyUsd` when omitted).
     - `type: "credit_multiplier"` with `creditValueUsd` (and optional `priceDiscountPct`).
6. Set telemetry provenance and operational trust accurately:
   - Set `speedStatus` to `"verified"` only when backed by RedRouter 72h or OpenUncensored measurements; use `"self_reported"` for vendor-stated speeds and `"unlisted"` when `speedTps` is `null`.
   - Set `trust` to `"clean"`, `"caution"`, `"gated"`, or `"failing"`.
   - Set `availabilityStatus: "on_hold"` if the endpoint is temporarily paused, and `reasoningLocked: true` if the provider forces high reasoning effort without an opt-out.
   - Add `privacyNotice` whenever default traffic does not include Zero Data Retention.
7. Include at least one `SourceRef` entry (`label`, `url`, `observedAt`) in `sources` and set `observedAt`.

## Update the snapshot date and sources

1. If you refreshed benchmark numbers across providers, update `DATASET_METADATA.snapshotDate` (`YYYY-MM-DD`) in `client/src/data/paretoData.ts`. The CSV export filename (`abliterated-pareto-<snapshotDate>.csv`) derives directly from this constant.
2. Add any newly cited benchmark or provider catalog entry to `DATASET_METADATA.sourcesSummary`.

## Verify types and production build

Run the TypeScript compiler and full production build from the repository root:

```bash
npm run check
npm run build
```

Both commands must exit with status `0`. Any missing required property on `ProviderRoute`, invalid `ModelFamily` key in `CLEUS_BENCHMARKS`, or mismatched `SubPricingConfig` field will fail during `npm run check`.

## Spot-check the updated route in the UI

1. Start the local server with `npm run dev` and open `http://localhost:5000`.
2. If your route uses `trust: "caution"`, `"failing"`, or `"gated"`, switch off the corresponding **Hide on-hold / caution / failing** or **Hide KYB org-gated (Boundless)** toggle in the right panel to confirm it appears with the expected trust badge.
3. Click the route in the scatter plot or ranked table to verify its pricing breakdown, notes, and source links in the **Route Inspector**.

For complete field definitions and valid enum values, see the [Data Schema Reference](../reference/data-schema.md).
