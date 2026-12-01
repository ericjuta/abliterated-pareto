import { getCleusBenchmark, ProviderRoute } from "@/data/paretoData";

export type AxisKey =
  | "cost"
  | "quality"
  | "cleus"
  | "cleus_coding"
  | "gpqa"
  | "speed"
  | "concurrency";

export type QualityMetric =
  | "ouScore"
  | "cleusScore"
  | "cleusCodingPct"
  | "gpqaPct";

export interface AxisMeta {
  key: AxisKey;
  label: string;
  shortLabel: string;
  unit: string;
  higherIsBetter: boolean;
  format: (v: number | null, costMode: CostMode) => string;
}

export type CostMode = "blended_1m" | "monthly_sim";
export type ReasoningScope = "all" | "locked_high";

export interface WorkloadConfig {
  dailyInputM: number; // Million input tokens per day (e.g., 5M/day = 150M/mo)
  outputRatio: number; // Visible output / input ratio (e.g., 0.25 = 25% output tokens)
  reasoningMultiplier: number; // 1.0x - 6.0x billed output multiplier (hidden thinking + visible answer)
  reasoningScope: ReasoningScope; // Apply reasoning multiplier to all routes or locked-high routes only
  targetConcurrency: number; // Desired parallel requests (1-64)
}

export interface AxisWeights {
  quality: number; // 0-100
  speed: number; // 0-100
  concurrency: number; // 0-100
  cost: number; // 0-100
}

export interface PresetConfig {
  id: string;
  label: string;
  description: string;
  weights: AxisWeights;
  xAxis: AxisKey;
  yAxis: AxisKey;
  qualityMetric: QualityMetric;
}

export const PRESETS: PresetConfig[] = [
  {
    id: "balanced",
    label: "Balanced Pareto",
    description: "Equal weight across quality, speed, concurrency, and cost",
    weights: { quality: 30, speed: 25, concurrency: 20, cost: 25 },
    xAxis: "cost",
    yAxis: "quality",
    qualityMetric: "ouScore",
  },
  {
    id: "cleus_bench",
    label: "Cleus Bench",
    description: "Independent Cleus 179-task abliterated bench (surfaces HY4 44.9% coding drop)",
    weights: { quality: 45, speed: 15, concurrency: 15, cost: 25 },
    xAxis: "cost",
    yAxis: "cleus",
    qualityMetric: "cleusScore",
  },
  {
    id: "max_quality",
    label: "Max Raw IQ",
    description: "Prioritize GPQA / HLE intelligence (surfaces Kimi K3.1 Pro + DS-1017)",
    weights: { quality: 55, speed: 15, concurrency: 15, cost: 15 },
    xAxis: "cost",
    yAxis: "gpqa",
    qualityMetric: "gpqaPct",
  },
  {
    id: "fastest_agents",
    label: "Fastest Agents",
    description: "Prioritize verified tok/s and low latency for interactive coding",
    weights: { quality: 20, speed: 45, concurrency: 25, cost: 10 },
    xAxis: "cost",
    yAxis: "speed",
    qualityMetric: "ouScore",
  },
  {
    id: "high_concurrency",
    label: "High Concurrency",
    description: "Parallel batch jobs & multi-agent swarms (32-64+ in-flight)",
    weights: { quality: 20, speed: 15, concurrency: 45, cost: 20 },
    xAxis: "cost",
    yAxis: "concurrency",
    qualityMetric: "ouScore",
  },
  {
    id: "lowest_cost",
    label: "Lowest Cost",
    description: "Minimize monthly spend per million tokens",
    weights: { quality: 20, speed: 15, concurrency: 10, cost: 55 },
    xAxis: "cost",
    yAxis: "quality",
    qualityMetric: "ouScore",
  },
];

export function formatMoney(val: number): string {
  if (val >= 100) return `$${val.toFixed(0)}`;
  if (val >= 10) return `$${val.toFixed(1)}`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(3)}`;
}

export const AXES: Record<AxisKey, AxisMeta> = {
  cost: {
    key: "cost",
    label: "Cost (Lower is Better)",
    shortLabel: "Cost",
    unit: "$/1M",
    higherIsBetter: false,
    format: (v, costMode) => {
      if (v === null) return "N/A";
      return costMode === "monthly_sim" ? `${formatMoney(v)}/mo` : `${formatMoney(v)}/1M`;
    },
  },
  quality: {
    key: "quality",
    label: "OpenUncensored Score",
    shortLabel: "OU Quality",
    unit: "pts",
    higherIsBetter: true,
    format: (v) => (v === null ? "N/A" : `${v.toFixed(1)}`),
  },
  cleus: {
    key: "cleus",
    label: "Cleus Overall (179 Tasks %)",
    shortLabel: "Cleus Quality",
    unit: "%",
    higherIsBetter: true,
    format: (v) => (v === null ? "N/A" : `${v.toFixed(1)}%`),
  },
  cleus_coding: {
    key: "cleus_coding",
    label: "Cleus Coding (98 Hidden Tests %)",
    shortLabel: "Cleus Coding",
    unit: "%",
    higherIsBetter: true,
    format: (v) => (v === null ? "N/A" : `${v.toFixed(1)}%`),
  },
  gpqa: {
    key: "gpqa",
    label: "Base IQ (GPQA Diamond %)",
    shortLabel: "GPQA %",
    unit: "%",
    higherIsBetter: true,
    format: (v) => (v === null ? "N/A" : `${v.toFixed(1)}%`),
  },
  speed: {
    key: "speed",
    label: "Output Speed (tok/s)",
    shortLabel: "Speed",
    unit: "tok/s",
    higherIsBetter: true,
    format: (v) => (v === null ? "Unlisted" : `${Math.round(v)} tok/s`),
  },
  concurrency: {
    key: "concurrency",
    label: "Concurrency (Parallel Reqs)",
    shortLabel: "Concurrency",
    unit: "conc",
    higherIsBetter: true,
    format: (v) => (v === null ? "Unlisted" : `${v}x`),
  },
};

export function getEffectiveReasoningMultiplier(
  route: ProviderRoute,
  workload: WorkloadConfig
): number {
  const mult = Math.max(1, workload.reasoningMultiplier ?? 1);
  if (mult <= 1) return 1;
  if (workload.reasoningScope === "locked_high") {
    return route.reasoningLocked ? mult : 1;
  }
  return mult;
}

export function computeEffectiveBlendedPer1M(
  route: ProviderRoute,
  workload: WorkloadConfig
): number {
  const mult = getEffectiveReasoningMultiplier(route, workload);
  if (mult <= 1) return route.blendedPer1M;
  // Flat weekly input cap (NanoGPT Pro) includes free output tokens within its cap
  if (route.subConfig?.type === "flat_weekly_cap") {
    return route.blendedPer1M;
  }
  // Effective cost per 1M visible 3:1 tokens (0.75M input + 0.25M visible output * mult billed output)
  return 0.75 * route.inputPer1M + 0.25 * mult * route.outputPer1M;
}

export interface MonthlyCostSim {
  monthlyUsd: number;
  effectivePer1M: number; // Per 1M visible (input + visible output) tokens
  billedOutputM: number;
  visibleOutputM: number;
  appliedMultiplier: number;
  breakdown: string;
}

/**
 * Calculates exact monthly cost in USD given daily input tokens (M), visible output/input ratio,
 * and reasoning token multiplier (hidden thinking + visible output billed as output tokens).
 * Handles flat weekly caps (NanoGPT Pro), credit multipliers (Lyber/Silk/Boundless/abliteration.ai),
 * and Pro access + PAYG (Experiential Labs).
 */
export function computeMonthlyCost(
  route: ProviderRoute,
  workload: WorkloadConfig
): MonthlyCostSim {
  const monthlyInputM = workload.dailyInputM * 30;
  const visibleOutputM = monthlyInputM * workload.outputRatio;
  const appliedMultiplier = getEffectiveReasoningMultiplier(route, workload);
  const billedOutputM = visibleOutputM * appliedMultiplier;
  const visibleTotalM = Math.max(0.001, monthlyInputM + visibleOutputM);

  const rawPaygUsd =
    monthlyInputM * route.inputPer1M + billedOutputM * route.outputPer1M;

  const multSuffix =
    appliedMultiplier > 1
      ? ` (${appliedMultiplier.toFixed(1)}x reasoning -> ${billedOutputM.toFixed(0)}M billed out)`
      : "";

  if (!route.subConfig) {
    return {
      monthlyUsd: rawPaygUsd,
      effectivePer1M: rawPaygUsd / visibleTotalM,
      billedOutputM,
      visibleOutputM,
      appliedMultiplier,
      breakdown: `PAYG: ${monthlyInputM.toFixed(0)}M in + ${visibleOutputM.toFixed(0)}M vis out${multSuffix}`,
    };
  }

  const sub = route.subConfig;

  if (sub.type === "flat_weekly_cap" && sub.includedWeeklyInputM) {
    const monthlyCapM = (sub.includedWeeklyInputM * 30) / 7; // ~257.1M/mo
    if (monthlyInputM <= monthlyCapM) {
      return {
        monthlyUsd: sub.monthlyUsd,
        effectivePer1M: sub.monthlyUsd / visibleTotalM,
        billedOutputM,
        visibleOutputM,
        appliedMultiplier,
        breakdown: `Covered inside $12/mo flat cap (${monthlyInputM.toFixed(0)}M / ${monthlyCapM.toFixed(0)}M in; output free)`,
      };
    } else {
      const overflowInputM = monthlyInputM - monthlyCapM;
      const overflowBilledOutputM =
        overflowInputM * workload.outputRatio * appliedMultiplier;
      const overflowUsd =
        overflowInputM * route.inputPer1M +
        overflowBilledOutputM * route.outputPer1M;
      const total = sub.monthlyUsd + overflowUsd;
      return {
        monthlyUsd: total,
        effectivePer1M: total / visibleTotalM,
        billedOutputM,
        visibleOutputM,
        appliedMultiplier,
        breakdown: `$12 sub + ${formatMoney(overflowUsd)} PAYG overflow (${overflowInputM.toFixed(0)}M excess in${appliedMultiplier > 1 ? `, ${appliedMultiplier.toFixed(1)}x out` : ""})`,
      };
    }
  }

  if (sub.type === "pro_access_plus_payg") {
    const credit = sub.creditValueUsd ?? sub.monthlyUsd;
    const paygOverCredit = Math.max(0, rawPaygUsd - credit);
    const withPro = sub.monthlyUsd + paygOverCredit;
    const best = Math.min(rawPaygUsd, withPro);
    const label =
      rawPaygUsd < sub.monthlyUsd
        ? `PAYG (${formatMoney(rawPaygUsd)})${multSuffix}; +$20 Pro optional for ZDR/100 RPM`
        : `$20 Pro ($20 credit) + ${formatMoney(paygOverCredit)} PAYG${multSuffix}`;
    return {
      monthlyUsd: best,
      effectivePer1M: best / visibleTotalM,
      billedOutputM,
      visibleOutputM,
      appliedMultiplier,
      breakdown: label,
    };
  }

  if (sub.type === "credit_multiplier" && sub.creditValueUsd) {
    const withSub =
      sub.monthlyUsd + Math.max(0, rawPaygUsd - sub.creditValueUsd);
    if (withSub < rawPaygUsd) {
      return {
        monthlyUsd: withSub,
        effectivePer1M: withSub / visibleTotalM,
        billedOutputM,
        visibleOutputM,
        appliedMultiplier,
        breakdown: `${sub.planName} + ${formatMoney(Math.max(0, rawPaygUsd - sub.creditValueUsd))} overflow${multSuffix}`,
      };
    }
    return {
      monthlyUsd: rawPaygUsd,
      effectivePer1M: rawPaygUsd / visibleTotalM,
      billedOutputM,
      visibleOutputM,
      appliedMultiplier,
      breakdown: `PAYG cheaper than ${sub.planName} at this volume${multSuffix}`,
    };
  }

  return {
    monthlyUsd: rawPaygUsd,
    effectivePer1M: rawPaygUsd / visibleTotalM,
    billedOutputM,
    visibleOutputM,
    appliedMultiplier,
    breakdown: `PAYG${multSuffix}`,
  };
}

export function getAxisValue(
  route: ProviderRoute,
  axis: AxisKey,
  costMode: CostMode,
  workload: WorkloadConfig,
  trustSelfReportedSpeed = false
): number | null {
  switch (axis) {
    case "cost":
      if (costMode === "monthly_sim") {
        return computeMonthlyCost(route, workload).monthlyUsd;
      }
      return computeEffectiveBlendedPer1M(route, workload);
    case "quality":
      return route.ouScore;
    case "cleus":
      return getCleusBenchmark(route)?.overallPct ?? null;
    case "cleus_coding":
      return getCleusBenchmark(route)?.codingPct ?? null;
    case "gpqa":
      return route.gpqaPct;
    case "speed":
      if (route.speedStatus === "self_reported" && !trustSelfReportedSpeed) {
        return null;
      }
      return route.speedTps;
    case "concurrency":
      return route.concurrency;
  }
}

export interface EvaluatedRoute {
  route: ProviderRoute;
  costValue: number;
  monthlySim: MonthlyCostSim;
  qualityValue: number | null;
  speedValue: number | null;
  concurrencyValue: number | null;
  isPareto2D: boolean;
  isPareto4D: boolean;
  dominatedBy2D: string[];
  weightedScore: number; // 0-100
  meetsConcurrencyTarget: boolean | null; // null if unlisted
  normalized: {
    quality: number;
    speed: number;
    concurrency: number;
    cost: number;
  };
}

/**
 * Evaluates all filtered routes for:
 * - 2D Pareto frontier on (xAxis, yAxis)
 * - 4D Pareto frontier on (qualityMetric, speed, concurrency, cost)
 * - Weighted multi-objective utility score (0-100)
 */
export function evaluateRoutes(
  routes: ProviderRoute[],
  xAxis: AxisKey,
  yAxis: AxisKey,
  qualityMetric: QualityMetric,
  costMode: CostMode,
  workload: WorkloadConfig,
  weights: AxisWeights,
  trustSelfReportedSpeed = false
): EvaluatedRoute[] {
  if (routes.length === 0) return [];

  const xHigher = AXES[xAxis].higherIsBetter;
  const yHigher = AXES[yAxis].higherIsBetter;

  // Precompute metrics
  const base = routes.map((route) => {
    const monthlySim = computeMonthlyCost(route, workload);
    const costValue =
      costMode === "monthly_sim"
        ? monthlySim.monthlyUsd
        : computeEffectiveBlendedPer1M(route, workload);
    const cleus = getCleusBenchmark(route);
    const qualityValue =
      qualityMetric === "gpqaPct"
        ? route.gpqaPct
        : qualityMetric === "cleusScore"
          ? (cleus?.overallPct ?? null)
          : qualityMetric === "cleusCodingPct"
            ? (cleus?.codingPct ?? null)
            : route.ouScore;
    const speedValue =
      route.speedStatus === "self_reported" && !trustSelfReportedSpeed
        ? null
        : route.speedTps;
    const concurrencyValue = route.concurrency;
    const xVal = getAxisValue(route, xAxis, costMode, workload, trustSelfReportedSpeed);
    const yVal = getAxisValue(route, yAxis, costMode, workload, trustSelfReportedSpeed);

    return {
      route,
      costValue,
      monthlySim,
      qualityValue,
      speedValue,
      concurrencyValue,
      xVal,
      yVal,
    };
  });

  // Min/Max for normalization (using log for cost & speed to keep scales sane)
  const validQualities = base
    .map((b) => b.qualityValue)
    .filter((v): v is number => v !== null);
  const qMin = validQualities.length ? Math.min(...validQualities) : 70;
  const qMax = validQualities.length ? Math.max(...validQualities) : 95;

  const validSpeeds = base
    .map((b) => b.speedValue)
    .filter((v): v is number => v !== null && v > 0);
  // Anchor lower bound at 35 tok/s so verified 130-190 tok/s routes always score well above unverified (10)
  const sMin = validSpeeds.length ? Math.min(35, ...validSpeeds) : 35;
  const sMax = validSpeeds.length ? Math.max(500, ...validSpeeds) : 500;

  const validConcs = base
    .map((b) => b.concurrencyValue)
    .filter((v): v is number => v !== null && v > 0);
  // Anchor lower bound at 4x so verified 8x-16x routes always score well above unlisted (15)
  const cMin = validConcs.length ? Math.min(4, ...validConcs) : 4;
  const cMax = validConcs.length ? Math.max(64, ...validConcs) : 64;

  const costs = base.map((b) => Math.max(0.01, b.costValue));
  const costLogMin = Math.log10(Math.min(...costs));
  const costLogMax = Math.log10(Math.max(...costs));

  const wSum = Math.max(
    1,
    weights.quality + weights.speed + weights.concurrency + weights.cost
  );

  // 2D & 4D dominance checks
  return base.map((item, idx) => {
    // 2D dominance
    const dominatedBy2D: string[] = [];
    if (item.xVal !== null && item.yVal !== null) {
      for (let j = 0; j < base.length; j++) {
        if (idx === j) continue;
        const other = base[j];
        if (other.xVal === null || other.yVal === null) continue;
        if (other.route.trust === "failing" || other.route.availabilityStatus === "on_hold") continue; // Failing or on-hold routes cannot dominate available routes

        const otherBetterOrEqX = xHigher
          ? other.xVal >= item.xVal
          : other.xVal <= item.xVal;
        const otherBetterOrEqY = yHigher
          ? other.yVal >= item.yVal
          : other.yVal <= item.yVal;
        const strictlyBetter =
          (xHigher ? other.xVal > item.xVal : other.xVal < item.xVal) ||
          (yHigher ? other.yVal > item.yVal : other.yVal < item.yVal);

        if (otherBetterOrEqX && otherBetterOrEqY && strictlyBetter) {
          dominatedBy2D.push(other.route.shortLabel);
        }
      }
    }
    const isPareto2D =
      item.xVal !== null &&
      item.yVal !== null &&
      item.route.trust !== "failing" &&
      item.route.availabilityStatus !== "on_hold" &&
      dominatedBy2D.length === 0;

    // 4D dominance: treat null speed/concurrency conservatively (cannot dominate known values, and only dominated by known values >=)
    let dominated4D =
      item.route.trust === "failing" ||
      item.route.availabilityStatus === "on_hold";
    if (!dominated4D) {
      for (let j = 0; j < base.length; j++) {
        if (idx === j) continue;
        const o = base[j];
        if (o.route.trust === "failing" || o.route.availabilityStatus === "on_hold") continue;

        const oQ = o.qualityValue ?? -1;
        const iQ = item.qualityValue ?? -1;
        const oC = o.costValue;
        const iC = item.costValue;
        // For missing speed, quality, or concurrency, unknown cannot dominate known positive values.
        const oS = o.speedValue ?? -1;
        const iS = item.speedValue ?? -1;
        const oConc = o.concurrencyValue ?? -1;
        const iConc = item.concurrencyValue ?? -1;

        const geAll =
          oQ >= iQ && oC <= iC && oS >= iS && oConc >= iConc;
        const gtAny =
          oQ > iQ || oC < iC || oS > iS || oConc > iConc;

        if (geAll && gtAny) {
          dominated4D = true;
          break;
        }
      }
    }

    // Normalized scores (0..100)
    const nQ =
      item.qualityValue === null
        ? 15 // Conservative penalty when unbenchmarked on selected quality metric
        : qMax > qMin
          ? ((item.qualityValue - qMin) / (qMax - qMin)) * 100
          : 100;
    const nS =
      item.speedValue === null
        ? 10 // Conservative penalty for unverified speed
        : item.speedValue <= 0
          ? 0
          : sMax > sMin
            ? ((Math.log10(item.speedValue) - Math.log10(Math.max(1, sMin))) /
                Math.max(0.01, Math.log10(sMax) - Math.log10(Math.max(1, sMin)))) *
              100
            : 100;
    const nConc =
      item.concurrencyValue === null
        ? 15 // Conservative penalty for unlisted concurrency
        : cMax > cMin
          ? ((Math.log10(item.concurrencyValue) - Math.log10(Math.max(1, cMin))) /
              Math.max(0.01, Math.log10(cMax) - Math.log10(Math.max(1, cMin)))) *
            100
          : 100;
    const nCost =
      costLogMax > costLogMin
        ? (1 -
            (Math.log10(Math.max(0.01, item.costValue)) - costLogMin) /
              (costLogMax - costLogMin)) *
          100
        : 100;

    let weightedScore =
      (nQ * weights.quality +
        nS * weights.speed +
        nConc * weights.concurrency +
        nCost * weights.cost) /
      wSum;

    // Penalize failing routes so they never top the ranking
    if (item.route.trust === "failing") {
      weightedScore = Math.min(weightedScore * 0.25, 18);
    }

    const meetsConcurrencyTarget =
      item.concurrencyValue === null
        ? null
        : item.concurrencyValue >= workload.targetConcurrency;

    return {
      route: item.route,
      costValue: item.costValue,
      monthlySim: item.monthlySim,
      qualityValue: item.qualityValue,
      speedValue: item.speedValue,
      concurrencyValue: item.concurrencyValue,
      isPareto2D,
      isPareto4D: !dominated4D,
      dominatedBy2D,
      weightedScore: Math.max(0, Math.min(100, weightedScore)),
      meetsConcurrencyTarget,
      normalized: {
        quality: Math.max(0, Math.min(100, nQ)),
        speed: Math.max(0, Math.min(100, nS)),
        concurrency: Math.max(0, Math.min(100, nConc)),
        cost: Math.max(0, Math.min(100, nCost)),
      },
    };
  });
}
