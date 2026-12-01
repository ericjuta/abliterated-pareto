import React from "react";
import { getCleusBenchmark } from "@/data/paretoData";
import { EvaluatedRoute, formatMoney } from "@/lib/pareto";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";

interface CompareStripProps {
  items: EvaluatedRoute[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onSelect: (id: string) => void;
}

export const CompareStrip: React.FC<CompareStripProps> = ({
  items,
  onRemove,
  onClear,
  onSelect,
}) => {
  if (items.length === 0) return null;

  const bestQ = Math.max(...items.map((i) => i.qualityValue ?? -1));
  const bestS = Math.max(...items.map((i) => i.speedValue ?? -1));
  const bestConc = Math.max(...items.map((i) => i.concurrencyValue ?? -1));
  const bestCost = Math.min(...items.map((i) => i.monthlySim.monthlyUsd));

  return (
    <section
      className="rounded-lg border border-primary/35 bg-card p-3.5 shadow-sm"
      data-testid="compare-strip"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">
            Pinned Comparison ({items.length}/4)
          </h2>
          <span className="text-xs text-muted-foreground hidden sm:inline">
            Best value per axis highlighted in emerald
          </span>
        </div>
        <Button
          size="sm"
          variant="ghost"
          className="h-6 px-2 text-xs text-muted-foreground"
          onClick={onClear}
          data-testid="compare-clear-btn"
        >
          Clear all
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const r = item.route;
          const cleus = getCleusBenchmark(r);
          return (
            <div
              key={r.id}
              onClick={() => onSelect(r.id)}
              className="cursor-pointer rounded-md border border-border bg-background/60 p-2.5 transition-colors hover:border-primary/50"
            >
              <div className="flex items-start justify-between gap-1">
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-foreground">
                    {r.shortLabel}
                  </div>
                  <div className="truncate text-[11px] text-muted-foreground">
                    {r.modelFamily} · {r.quant}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(r.id);
                  }}
                  className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${r.shortLabel} from comparison`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2 space-y-1 font-mono text-[11px]">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Quality:</span>
                  <span
                    className={
                      (item.qualityValue ?? -1) === bestQ && bestQ > 0
                        ? "font-semibold text-primary"
                        : "text-foreground"
                    }
                  >
                    {r.ouScore !== null
                      ? r.ouScore.toFixed(1)
                      : r.cleusScore != null
                        ? `Cleus ${r.cleusScore}%`
                        : "N/A"}{" "}
                    (GPQA {r.gpqaPct}%{r.gpqaEstimated ? "*" : ""})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cleus / Code:</span>
                  <span
                    className={
                      cleus && cleus.codingPct < 70
                        ? "font-semibold text-amber-400"
                        : "text-foreground"
                    }
                  >
                    {cleus
                      ? `${cleus.overallPct.toFixed(1)}% · ${cleus.codingPct.toFixed(0)}%`
                      : "Not tested"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Speed:</span>
                  <span
                    className={
                      (item.speedValue ?? -1) === bestS && bestS > 0
                        ? "font-semibold text-primary"
                        : "text-foreground"
                    }
                  >
                    {item.speedValue !== null
                      ? `${Math.round(item.speedValue)} tok/s${r.speedStatus === "self_reported" ? "*" : ""}`
                      : "Unlisted"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Concurrency:</span>
                  <span
                    className={
                      (item.concurrencyValue ?? -1) === bestConc && bestConc > 0
                        ? "font-semibold text-primary"
                        : "text-foreground"
                    }
                  >
                    {item.concurrencyValue !== null ? `${item.concurrencyValue}x` : "Unlisted"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Sim Monthly:</span>
                  <span
                    className={
                      item.monthlySim.monthlyUsd === bestCost
                        ? "font-semibold text-primary"
                        : "text-foreground"
                    }
                  >
                    {formatMoney(item.monthlySim.monthlyUsd)}/mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rate /1M:</span>
                  <span className="text-foreground">
                    {formatMoney(r.inputPer1M)} / {formatMoney(r.outputPer1M)}
                  </span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-between border-t border-border/50 pt-1.5">
                <Badge variant="secondary" className="text-[10px] py-0">
                  {item.isPareto4D ? "4D Pareto" : "Dominated"}
                </Badge>
                <span className="tabular-nums-data text-[11px] font-semibold text-primary">
                  {item.weightedScore.toFixed(0)} pts
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
