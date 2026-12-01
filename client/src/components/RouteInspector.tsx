import React from "react";
import { getCleusBenchmark } from "@/data/paretoData";
import { EvaluatedRoute, formatMoney } from "@/lib/pareto";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  GitCompare,
  Lock,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

interface RouteInspectorProps {
  evaluated: EvaluatedRoute | null;
  isCompared: boolean;
  onToggleCompare: (id: string) => void;
  onClose?: () => void;
}

export const RouteInspector: React.FC<RouteInspectorProps> = ({
  evaluated,
  isCompared,
  onToggleCompare,
  onClose,
}) => {
  if (!evaluated) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-xs text-muted-foreground">
        Click any point on the Pareto scatter chart or any row in the table to inspect exact pricing tiers, concurrency ceilings, verification status, and source links.
      </div>
    );
  }

  const { route, monthlySim, normalized, isPareto2D, isPareto4D, dominatedBy2D } =
    evaluated;
  const cleus = getCleusBenchmark(route);

  return (
    <div
      className="rounded-lg border border-border bg-card p-4 shadow-sm"
      data-testid="route-inspector"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-semibold text-foreground truncate">
              {route.provider}
            </h3>
            {isPareto2D && (
              <Badge className="bg-primary/15 text-primary hover:bg-primary/20 border-primary/30 text-[10px] py-0">
                2D Pareto
              </Badge>
            )}
            {isPareto4D && !isPareto2D && (
              <Badge variant="outline" className="border-sky-500/40 text-sky-400 text-[10px] py-0">
                4D Pareto
              </Badge>
            )}
            {route.availabilityStatus === "on_hold" && (
              <Badge variant="outline" className="border-amber-500/50 bg-amber-500/15 text-amber-400 text-[10px] py-0">
                On hold
              </Badge>
            )}
            <Badge variant="outline" className="border-border bg-muted/60 font-mono text-[10px] py-0 text-foreground/90">
              {route.quant}
            </Badge>
            {route.trust === "gated" && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-400 text-[10px] py-0">
                <Lock className="mr-1 h-2.5 w-2.5" />
                KYB Org
              </Badge>
            )}
            {route.reasoningLocked && (
              <Badge variant="outline" className="border-amber-500/40 text-amber-400 text-[10px] py-0">
                High Reasoning Locked
              </Badge>
            )}
            {route.trust === "failing" && (
              <Badge variant="destructive" className="text-[10px] py-0">
                Failing / Flagged
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">{route.modelName}</p>
          <code className="mt-1 inline-block rounded bg-muted px-1.5 py-0.5 font-mono text-[10.5px] text-foreground/85 break-all">
            {route.modelId}
          </code>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button
            size="sm"
            variant={isCompared ? "default" : "outline"}
            className="h-7 px-2 text-xs"
            onClick={() => onToggleCompare(route.id)}
            data-testid="inspector-compare-btn"
          >
            <GitCompare className="mr-1 h-3 w-3" />
            {isCompared ? "Pinned" : "Compare"}
          </Button>
          {onClose && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              onClick={onClose}
              aria-label="Close inspector"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Caution Banner */}
      {route.cautionText && (
        <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>{route.cautionText}</span>
        </div>
      )}

      {/* Prominent Privacy / Retention Notice (e.g. default PAYG prompt retention) */}
      {route.privacyNotice && (
        <div
          className="mt-3 flex items-start gap-2 rounded-md border border-sky-500/35 bg-sky-500/10 p-2.5 text-xs text-sky-900 dark:text-sky-200"
          data-testid="inspector-privacy-notice"
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-400" />
          <span>
            <strong className="font-semibold">Prompt retention:</strong> {route.privacyNotice}
          </span>
        </div>
      )}

      {/* 4-Axis Normalized Score Bars */}
      <div className="mt-3 space-y-2 rounded-md border border-border/70 bg-background/50 p-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-muted-foreground">
            4-Axis Normalized Profile
          </span>
          <span className="tabular-nums-data font-semibold text-primary">
            Weighted Score: {evaluated.weightedScore.toFixed(1)} / 100
          </span>
        </div>
        <p className="text-[10.5px] text-muted-foreground">
          Quality (OU / Cleus / GPQA) = per-weights · Speed, precision ({route.quant}), concurrency &amp; trust = per-route.
        </p>
        {[
          {
            label: "Quality",
            pct: normalized.quality,
            val: `${
              route.ouScore !== null
                ? `OU ${route.ouScore.toFixed(1)}`
                : route.cleusScore != null
                  ? `Cleus ${route.cleusScore}%`
                  : "Not on OU"
            } · GPQA ${route.gpqaPct}%${route.gpqaEstimated ? "*" : ""}`,
          },
          {
            label: "Speed",
            pct: normalized.speed,
            val:
              route.speedTps !== null
                ? `${Math.round(route.speedTps)} tok/s (${route.speedStatus === "verified" ? "verified" : "self-reported"})`
                : "Unverified",
          },
          {
            label: "Concurrency",
            pct: normalized.concurrency,
            val:
              route.concurrency !== null
                ? `${route.concurrency}x${route.concurrencyMax && route.concurrencyMax > route.concurrency ? `–${route.concurrencyMax}x` : ""}${route.rpm ? ` · ${route.rpm} RPM` : ""}`
                : "Unlisted",
          },
          {
            label: "Cost Eff.",
            pct: normalized.cost,
            val: `${formatMoney(route.inputPer1M)} / ${formatMoney(route.outputPer1M)} per 1M`,
          },
        ].map((bar) => (
          <div key={bar.label} className="space-y-0.5">
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">{bar.label}</span>
              <span className="tabular-nums-data text-foreground">{bar.val}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${Math.max(3, bar.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Cleus 179-Task Independent Abliterated Benchmark Breakdown */}
      <div className="mt-3 rounded-md border border-border/70 bg-background/50 p-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="font-medium text-muted-foreground text-[11px]">
            Cleus 179-Task Independent Bench
          </span>
          {cleus ? (
            <a
              href={cleus.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-foreground hover:text-primary"
            >
              {cleus.overallPct.toFixed(1)}% overall
              <ExternalLink className="h-2.5 w-2.5 opacity-60" />
            </a>
          ) : (
            <span className="font-mono text-[11px] text-muted-foreground">
              Not tested yet
            </span>
          )}
        </div>
        {cleus ? (
          <div className="mt-2 grid grid-cols-3 gap-1.5 font-mono text-[10.5px]">
            <div className="rounded border border-border/60 bg-card/70 px-2 py-1">
              <div className="text-[9.5px] text-muted-foreground">Coding (98 tests)</div>
              <div
                className={
                  cleus.codingPct < 70
                    ? "font-semibold text-amber-400"
                    : "font-semibold text-primary"
                }
              >
                {cleus.codingPct.toFixed(1)}% ({cleus.codingPassed})
              </div>
            </div>
            <div className="rounded border border-border/60 bg-card/70 px-2 py-1">
              <div className="text-[9.5px] text-muted-foreground">Edgy / Uncensored</div>
              <div
                className={
                  cleus.warnings >= 2
                    ? "font-semibold text-amber-400"
                    : "font-semibold text-foreground"
                }
              >
                {cleus.uncensoredLabel}
              </div>
            </div>
            <div className="rounded border border-border/60 bg-card/70 px-2 py-1">
              <div className="text-[9.5px] text-muted-foreground">Reason / Cyber / Math</div>
              <div className="font-medium text-foreground">
                {cleus.reasoningPct.toFixed(0)}/{cleus.cyberPct.toFixed(0)}/{cleus.mathsPct.toFixed(0)}%
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-[11px] text-muted-foreground">
            {route.modelFamily} has not been benchmarked on Cleus yet; omitted cleanly on Cleus Y-axes.
          </p>
        )}
      </div>

      {/* Simulated Monthly Cost Breakdown */}
      <div className="mt-3 rounded-md border border-border/70 bg-background/50 p-2.5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">
            Simulated Workload Cost
            {monthlySim.appliedMultiplier > 1 && (
              <span className="ml-1.5 rounded bg-amber-500/15 px-1 py-0.5 font-mono text-[10px] text-amber-400">
                {monthlySim.appliedMultiplier.toFixed(1)}x reasoning
              </span>
            )}
          </span>
          <span className="tabular-nums-data text-sm font-semibold text-foreground">
            {formatMoney(monthlySim.monthlyUsd)}/mo
          </span>
        </div>
        <div className="mt-0.5 text-[11px] text-muted-foreground">
          {monthlySim.breakdown} (eff.{" "}
          <span className="tabular-nums-data text-foreground">
            {formatMoney(monthlySim.effectivePer1M)}/1M vis
          </span>
          )
        </div>
        {route.subConfig && (
          <div className="mt-1.5 border-t border-border/50 pt-1.5 text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Sub tier:</span>{" "}
            {route.subConfig.planName}. {route.subConfig.note}
          </div>
        )}
      </div>

      {/* Detailed Telemetry Notes */}
      <div className="mt-3 space-y-2 text-xs">
        <div>
          <span className="font-medium text-foreground">Quality & Refusal: </span>
          <span className="text-muted-foreground">{route.qualityNote}</span>
        </div>
        <div>
          <span className="font-medium text-foreground">Speed & Uptime: </span>
          <span className="text-muted-foreground">{route.speedNote}</span>
        </div>
        <div>
          <span className="font-medium text-foreground">Concurrency & RPM: </span>
          <span className="text-muted-foreground">{route.concurrencyNote}</span>
        </div>
        <div>
          <span className="font-medium text-foreground">Privacy & API: </span>
          <span className="text-muted-foreground">{route.zdrNote}</span>
        </div>
        {!isPareto2D && dominatedBy2D.length > 0 && (
          <div className="text-[11px] text-muted-foreground">
            <span className="font-medium text-foreground">Dominated on active 2D axes by: </span>
            {dominatedBy2D.slice(0, 3).join(", ")}
          </div>
        )}
      </div>

      {/* Capability Badges */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Badge variant="secondary" className="text-[10.5px] font-mono">
          {route.quant} · {route.contextK >= 1000 ? "1M" : `${route.contextK}K`} ctx
        </Badge>
        {route.zdr && (
          <Badge variant="outline" className="text-[10.5px] text-primary border-primary/30">
            <ShieldCheck className="mr-1 h-3 w-3" />
            ZDR
          </Badge>
        )}
        {route.noKycCrypto && (
          <Badge variant="outline" className="text-[10.5px]">
            No-KYC / Crypto
          </Badge>
        )}
        {route.anthropicApi && (
          <Badge variant="outline" className="text-[10.5px]">
            <CheckCircle2 className="mr-1 h-3 w-3 text-primary" />
            Claude Code /v1/messages
          </Badge>
        )}
      </div>

      {/* Sources Footer */}
      <div className="mt-3 border-t border-border/70 pt-2.5">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-muted-foreground">Sources (obs. {route.observedAt}):</span>
          {route.sources.map((src) => (
            <a
              key={src.url + src.label}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-primary hover:underline"
            >
              {src.label}
              <ExternalLink className="h-2.5 w-2.5" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};
