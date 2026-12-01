import {
  DATASET_METADATA,
  ProviderRoute,
  getCleusBenchmark,
} from "@/data/paretoData";

function csvEscape(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const CSV_HEADERS = [
  "id",
  "provider",
  "short_label",
  "model_name",
  "model_id",
  "model_family",
  "precision_quant",
  "context_k",
  "billing",
  "availability_status",
  "trust_status",
  "reasoning_locked",
  "ou_score_weights",
  "ou_rank_weights",
  "cleus_overall_pct_weights",
  "cleus_coding_pct_weights",
  "cleus_coding_passed",
  "cleus_uncensored_weights",
  "gpqa_pct_weights",
  "gpqa_estimated",
  "speed_tps_route",
  "speed_verification",
  "ttft_sec_route",
  "uptime_72h_pct_route",
  "concurrency_default",
  "concurrency_max",
  "rpm",
  "input_per_1m_usd",
  "output_per_1m_usd",
  "cached_input_per_1m_usd",
  "blended_3to1_per_1m_usd",
  "zdr",
  "zdr_note",
  "privacy_notice",
  "no_kyc_crypto",
  "anthropic_api",
  "caution_note",
  "provider_url",
  "source_urls",
  "observed_at",
] as const;

export function buildRoutesCsv(routes: ProviderRoute[]): string {
  const lines: string[] = [CSV_HEADERS.join(",")];

  for (const r of routes) {
    const cleus = getCleusBenchmark(r);
    const row = [
      r.id,
      r.provider,
      r.shortLabel,
      r.modelName,
      r.modelId,
      r.modelFamily,
      r.quant,
      r.contextK,
      r.billing,
      r.availabilityStatus ?? "available",
      r.trust,
      Boolean(r.reasoningLocked),
      r.ouScore,
      r.ouRank,
      cleus?.overallPct ?? null,
      cleus?.codingPct ?? null,
      cleus?.codingPassed ?? "",
      cleus?.uncensoredLabel ?? "",
      r.gpqaPct,
      Boolean(r.gpqaEstimated),
      r.speedTps,
      r.speedStatus,
      r.ttftSec,
      r.uptime72hPct,
      r.concurrency,
      r.concurrencyMax,
      r.rpm,
      r.inputPer1M,
      r.outputPer1M,
      r.cachedInputPer1M,
      r.blendedPer1M,
      r.zdr,
      r.zdrNote,
      r.privacyNotice ?? "",
      r.noKycCrypto,
      r.anthropicApi,
      r.cautionText ?? "",
      r.providerUrl,
      r.sources.map((s) => `${s.label}: ${s.url}`).join(" | "),
      r.observedAt,
    ];
    lines.push(row.map(csvEscape).join(","));
  }

  return lines.join("\r\n");
}

export function downloadRoutesCsv(routes: ProviderRoute[]): string {
  const csv = buildRoutesCsv(routes);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `abliterated-pareto-${DATASET_METADATA.snapshotDate}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return csv;
}
