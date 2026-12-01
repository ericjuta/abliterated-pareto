import React, { useMemo, useState, useEffect } from "react";
import {
  DATASET_METADATA,
  ModelFamily,
  PROVIDER_ROUTES,
  getCleusBenchmark,
} from "@/data/paretoData";
import {
  AXES,
  AxisKey,
  AxisWeights,
  CostMode,
  PRESETS,
  QualityMetric,
  WorkloadConfig,
  evaluateRoutes,
  formatMoney,
} from "@/lib/pareto";
import { ParetoScatterChart } from "@/components/ParetoScatterChart";
import { RouteInspector } from "@/components/RouteInspector";
import { CompareStrip } from "@/components/CompareStrip";
import { MethodologyDialog } from "@/components/MethodologyDialog";
import { downloadRoutesCsv } from "@/lib/csvExport";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertTriangle,
  ArrowUpDown,
  Award,
  Check,
  Download,
  ExternalLink,
  Filter,
  GitCompare,
  Lock,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SortField =
  | "weightedScore"
  | "quality"
  | "speed"
  | "concurrency"
  | "cost"
  | "monthly";

export default function Home() {
  // Theme state (in-memory only — no localStorage)
  const [darkMode, setDarkMode] = useState(true);
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add("dark");
    else root.classList.remove("dark");
  }, [darkMode]);

  // Preset & Axis State
  const [activePreset, setActivePreset] = useState<string>("balanced");
  const [xAxis, setXAxis] = useState<AxisKey>("cost");
  const [yAxis, setYAxis] = useState<AxisKey>("quality");
  const [sizeAxis, setSizeAxis] = useState<"uniform" | "concurrency" | "speed" | "quality">("concurrency");
  const [qualityMetric, setQualityMetric] = useState<QualityMetric>("ouScore");
  const [costMode, setCostMode] = useState<CostMode>("blended_1m");
  const [logX, setLogX] = useState(true);
  const [logY, setLogY] = useState(false);
  const [showDominated, setShowDominated] = useState(true);
  const [showLabels, setShowLabels] = useState(true);

  // 4-Axis Weights
  const [weights, setWeights] = useState<AxisWeights>({
    quality: 30,
    speed: 25,
    concurrency: 20,
    cost: 25,
  });

  // Workload Simulator
  const [workload, setWorkload] = useState<WorkloadConfig>({
    dailyInputM: 5, // 5M input tok/day = 150M/mo
    outputRatio: 0.25, // 25% visible output ratio
    reasoningMultiplier: 1.0, // 1.0x = no extra hidden reasoning overhead
    reasoningScope: "all",
    targetConcurrency: 16,
  });

  // Hard Filters
  const [billingFilter, setBillingFilter] = useState<"all" | "payg" | "sub">("all");
  const [familyFilter, setFamilyFilter] = useState<"all" | ModelFamily>("all");
  const [verifiedSpeedOnly, setVerifiedSpeedOnly] = useState(false);
  const [trustSelfReportedSpeed, setTrustSelfReportedSpeed] = useState(false);
  const [excludeCautionFailing, setExcludeCautionFailing] = useState(true);
  const [excludeKybGated, setExcludeKybGated] = useState(true);
  const [zdrOnly, setZdrOnly] = useState(false);
  const [anthropicOnly, setAnthropicOnly] = useState(false);

  // Selection, Compare & Table Sorting
  const [selectedId, setSelectedId] = useState<string | null>("experiential-ds1017");
  const [comparedIds, setComparedIds] = useState<string[]>([
    "experiential-ds1017",
    "nanogpt-pro-glm53f",
    "abliteration-large-flash",
  ]);
  const [sortField, setSortField] = useState<SortField>("weightedScore");
  const [sortAsc, setSortAsc] = useState(false);

  const applyPreset = (presetId: string) => {
    const p = PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setActivePreset(p.id);
    setWeights({ ...p.weights });
    setXAxis(p.xAxis);
    setYAxis(p.yAxis);
    setQualityMetric(p.qualityMetric);
    setLogX(p.xAxis === "cost" || p.xAxis === "speed");
    setLogY(p.yAxis === "speed");
  };

  const resetAll = () => {
    applyPreset("balanced");
    setCostMode("blended_1m");
    setBillingFilter("all");
    setFamilyFilter("all");
    setVerifiedSpeedOnly(false);
    setTrustSelfReportedSpeed(false);
    setExcludeCautionFailing(true);
    setExcludeKybGated(true);
    setZdrOnly(false);
    setAnthropicOnly(false);
    setShowDominated(true);
    setWorkload({
      dailyInputM: 5,
      outputRatio: 0.25,
      reasoningMultiplier: 1.0,
      reasoningScope: "all",
      targetConcurrency: 16,
    });
  };

  // Apply Hard Filters
  const filteredRoutes = useMemo(() => {
    return PROVIDER_ROUTES.filter((r) => {
      if (billingFilter === "payg" && r.billing === "sub") return false;
      if (billingFilter === "sub" && r.billing === "payg") return false;
      if (familyFilter !== "all" && r.modelFamily !== familyFilter) return false;
      if (verifiedSpeedOnly && r.speedStatus !== "verified") return false;
      if (excludeCautionFailing && (r.trust === "caution" || r.trust === "failing"))
        return false;
      if (excludeKybGated && r.trust === "gated") return false;
      if (zdrOnly && !r.zdr) return false;
      if (anthropicOnly && !r.anthropicApi) return false;
      return true;
    });
  }, [
    billingFilter,
    familyFilter,
    verifiedSpeedOnly,
    excludeCautionFailing,
    excludeKybGated,
    zdrOnly,
    anthropicOnly,
  ]);

  // Compute Pareto + Weighted Scores
  const evaluated = useMemo(() => {
    return evaluateRoutes(
      filteredRoutes,
      xAxis,
      yAxis,
      qualityMetric,
      costMode,
      workload,
      weights,
      trustSelfReportedSpeed
    );
  }, [filteredRoutes, xAxis, yAxis, qualityMetric, costMode, workload, weights, trustSelfReportedSpeed]);

  // Sorted list for table
  const sortedEvaluated = useMemo(() => {
    const arr = [...evaluated];
    arr.sort((a, b) => {
      let va = 0;
      let vb = 0;
      switch (sortField) {
        case "weightedScore":
          va = a.weightedScore;
          vb = b.weightedScore;
          break;
        case "quality":
          va = a.qualityValue ?? -1;
          vb = b.qualityValue ?? -1;
          break;
        case "speed":
          va = a.speedValue ?? -1;
          vb = b.speedValue ?? -1;
          break;
        case "concurrency":
          va = a.concurrencyValue ?? -1;
          vb = b.concurrencyValue ?? -1;
          break;
        case "cost":
          va = a.route.blendedPer1M;
          vb = b.route.blendedPer1M;
          break;
        case "monthly":
          va = a.monthlySim.monthlyUsd;
          vb = b.monthlySim.monthlyUsd;
          break;
      }
      return sortAsc ? va - vb : vb - va;
    });
    return arr;
  }, [evaluated, sortField, sortAsc]);

  const topPick = useMemo(() => {
    if (evaluated.length === 0) return null;
    return [...evaluated].sort((a, b) => b.weightedScore - a.weightedScore)[0];
  }, [evaluated]);

  const selectedEval = useMemo(() => {
    if (!selectedId) return topPick;
    return evaluated.find((e) => e.route.id === selectedId) ?? topPick;
  }, [evaluated, selectedId, topPick]);

  const comparedItems = useMemo(() => {
    return comparedIds
      .map((id) => evaluated.find((e) => e.route.id === id))
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
  }, [comparedIds, evaluated]);

  const toggleCompare = (id: string) => {
    setComparedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(field === "cost" || field === "monthly");
    }
  };

  const front2DCount = evaluated.filter((e) => e.isPareto2D).length;
  const front4DCount = evaluated.filter((e) => e.isPareto4D).length;
  const monthlyInputTotalM = workload.dailyInputM * 30;
  const monthlyOutputTotalM = monthlyInputTotalM * workload.outputRatio;
  const monthlyBilledOutputTotalM =
    monthlyOutputTotalM * workload.reasoningMultiplier;
  const totalWeight = Math.max(
    1,
    weights.quality + weights.speed + weights.concurrency + weights.cost
  );
  const weightPcts = {
    quality: Math.round((weights.quality / totalWeight) * 100),
    speed: Math.round((weights.speed / totalWeight) * 100),
    concurrency: Math.round((weights.concurrency / totalWeight) * 100),
    cost: Math.round((weights.cost / totalWeight) * 100),
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Sticky Compact Header */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            {/* Clean custom SVG geometric Pareto frontier mark */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect
                x="1"
                y="1"
                width="22"
                height="22"
                rx="5"
                stroke="hsl(var(--primary))"
                strokeWidth="1.5"
                fill="hsl(var(--primary) / 0.1)"
              />
              <path
                d="M6 17 L9 11 L14 8 L18 7"
                stroke="hsl(var(--primary))"
                strokeWidth="1.75"
                strokeDasharray="2.5 1.5"
                strokeLinecap="round"
              />
              <circle cx="6" cy="17" r="2" fill="hsl(var(--primary))" />
              <circle cx="9" cy="11" r="2" fill="hsl(var(--primary))" />
              <circle cx="14" cy="8" r="2" fill="hsl(var(--primary))" />
              <circle cx="18" cy="7" r="2" fill="hsl(var(--primary))" />
              <circle cx="14.5" cy="15.5" r="1.5" fill="hsl(var(--muted-foreground))" opacity="0.6" />
            </svg>
            <div>
              <h1 className="text-base font-semibold tracking-tight leading-tight">
                Abliterated LLM Pareto Explorer
              </h1>
              <p className="text-[11px] text-muted-foreground" data-testid="header-disclosure">
                Independent snapshot ({DATASET_METADATA.snapshotDate}) · No affiliate links · No provider relationships · Sources linked per row
              </p>
            </div>
          </div>

          {/* Preset Quick Pills + Methodology + Export CSV + Theme Toggle */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PRESETS.map((p) => (
              <Button
                key={p.id}
                size="sm"
                variant={activePreset === p.id ? "default" : "outline"}
                className="h-7 px-2.5 text-xs"
                onClick={() => applyPreset(p.id)}
                data-testid={`preset-${p.id}`}
              >
                {p.label}
              </Button>
            ))}
            <MethodologyDialog triggerVariant="header" />
            <Button
              size="sm"
              variant="outline"
              className="h-7 gap-1.5 px-2 text-xs"
              onClick={() => downloadRoutesCsv(PROVIDER_ROUTES)}
              title={`Export all ${PROVIDER_ROUTES.length} routes as CSV`}
              data-testid="export-csv-btn"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              onClick={resetAll}
              title="Reset filters and weights"
              aria-label="Reset filters and weights"
              data-testid="reset-btn"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="outline"
              className="h-7 w-7"
              onClick={() => setDarkMode((d) => !d)}
              title="Toggle light/dark mode"
              aria-label="Toggle light/dark mode"
              data-testid="theme-toggle-btn"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] space-y-4 px-4 py-4">
        {/* Top Decision KPI Strip */}
        <section className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Dynamic #1 Recommendation Card */}
          <div
            className="flex flex-col justify-between rounded-lg border border-primary/40 bg-card p-3.5 md:col-span-6 lg:col-span-5 cursor-pointer hover:border-primary/70 transition-colors"
            onClick={() => topPick && setSelectedId(topPick.route.id)}
            data-testid="top-pick-card"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
                <Award className="h-3.5 w-3.5" />
                <span>#1 Weighted Pick</span>
                <span
                  className="rounded border border-border bg-muted/60 px-1.5 py-0 font-mono text-[10px] font-normal normal-case tracking-normal text-muted-foreground"
                  data-testid="active-weights-pill"
                >
                  {weightPcts.quality}Q / {weightPcts.speed}S / {weightPcts.concurrency}C / {weightPcts.cost}$
                </span>
              </div>
              {topPick && (
                <span className="tabular-nums-data rounded bg-primary/15 px-1.5 py-0.5 text-xs font-semibold text-primary">
                  {topPick.weightedScore.toFixed(1)} / 100
                </span>
              )}
            </div>
            {topPick ? (
              <div className="mt-1.5">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-base font-semibold text-foreground">
                    {topPick.route.provider}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {topPick.route.modelName}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                  {qualityMetric === "cleusScore" || qualityMetric === "cleusCodingPct" ? (() => {
                    const cleus = getCleusBenchmark(topPick.route);
                    return (
                      <span>
                        Cleus{" "}
                        <strong className="text-foreground">
                          {cleus
                            ? `${cleus.overallPct.toFixed(1)}% · Code ${cleus.codingPct.toFixed(0)}%`
                            : "N/A"}
                        </strong>
                      </span>
                    );
                  })() : (
                    <span>
                      OU{" "}
                      <strong className="text-foreground">
                        {topPick.route.ouScore !== null
                          ? topPick.route.ouScore.toFixed(1)
                          : topPick.route.cleusScore != null
                            ? `Cleus ${topPick.route.cleusScore}%`
                            : "N/A"}
                      </strong>
                    </span>
                  )}
                  <span>
                    GPQA <strong className="text-foreground">{topPick.route.gpqaPct}%</strong>
                  </span>
                  <span>
                    Speed{" "}
                    <strong className="text-foreground">
                      {topPick.speedValue !== null
                        ? `${Math.round(topPick.speedValue)} tok/s${topPick.route.speedStatus === "self_reported" ? "*" : ""}`
                        : "Unverified"}
                    </strong>
                  </span>
                  <span>
                    Conc{" "}
                    <strong className="text-foreground">
                      {topPick.concurrencyValue !== null ? `${topPick.concurrencyValue}x` : "Unlisted"}
                    </strong>
                  </span>
                  <span>
                    Cost{" "}
                    <strong className="text-primary">
                      {costMode === "monthly_sim"
                        ? `${formatMoney(topPick.monthlySim.monthlyUsd)}/mo`
                        : `${formatMoney(topPick.costValue)}/1M`}
                    </strong>
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2 text-xs text-muted-foreground">
                No routes match active filters. Relax a constraint to compute a recommendation.
              </div>
            )}
          </div>

          {/* 3 Compact Telemetry KPIs */}
          <div className="grid grid-cols-3 gap-3 md:col-span-6 lg:col-span-7">
            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Active Routes
              </div>
              <div className="mt-1 tabular-nums-data text-xl font-semibold text-foreground">
                {evaluated.length}
                <span className="text-xs font-normal text-muted-foreground">
                  {" "}
                  / {PROVIDER_ROUTES.length}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {excludeCautionFailing ? "On-hold / caution / failing hidden" : "All audit states shown"}
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Pareto Frontier
              </div>
              <div className="mt-1 tabular-nums-data text-xl font-semibold text-primary">
                {front2DCount}
                <span className="text-xs font-normal text-muted-foreground">
                  {" "}
                  on 2D · {front4DCount} on 4D
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                Non-dominated on active axes
              </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-3.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Workload Volume
              </div>
              <div className="mt-1 tabular-nums-data text-xl font-semibold text-foreground">
                {(monthlyInputTotalM + monthlyBilledOutputTotalM).toFixed(0)}M
                <span className="text-xs font-normal text-muted-foreground">
                  {workload.reasoningMultiplier > 1 ? " billed/mo" : " tok/mo"}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">
                {workload.dailyInputM}M/d in ·{" "}
                {workload.reasoningMultiplier > 1
                  ? `${workload.reasoningMultiplier.toFixed(1)}x reasoning (${workload.reasoningScope === "locked_high" ? "locked-high" : "all"})`
                  : `${workload.targetConcurrency}x target conc`}
              </div>
            </div>
          </div>
        </section>

        {/* Primary 12-Col Workbench: Chart + Controls/Inspector */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left 8 cols: Interactive Pareto Scatter Plot */}
          <div className="space-y-4 lg:col-span-8">
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              {/* Chart Axis & Mode Toolbar */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">X:</span>
                    <Select value={xAxis} onValueChange={(v) => setXAxis(v as AxisKey)}>
                      <SelectTrigger className="h-7 w-[135px] text-xs" data-testid="select-xaxis">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(AXES).map((ax) => (
                          <SelectItem key={ax.key} value={ax.key} className="text-xs">
                            {ax.shortLabel}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Y:</span>
                    <Select
                      value={yAxis}
                      onValueChange={(v) => {
                        const ax = v as AxisKey;
                        setYAxis(ax);
                        if (ax === "gpqa") setQualityMetric("gpqaPct");
                        if (ax === "quality") setQualityMetric("ouScore");
                        if (ax === "cleus") setQualityMetric("cleusScore");
                        if (ax === "cleus_coding") setQualityMetric("cleusCodingPct");
                      }}
                    >
                      <SelectTrigger className="h-7 w-[135px] text-xs" data-testid="select-yaxis">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.values(AXES).map((ax) => (
                          <SelectItem key={ax.key} value={ax.key} className="text-xs">
                            {ax.shortLabel}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* One-click Quality Y-axis quick switcher */}
                  <div
                    className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
                    role="group"
                    aria-label="Quick quality metric Y-axis"
                  >
                    {(
                      [
                        { axis: "quality" as AxisKey, metric: "ouScore" as QualityMetric, label: "OU" },
                        { axis: "cleus" as AxisKey, metric: "cleusScore" as QualityMetric, label: "Cleus" },
                        { axis: "cleus_coding" as AxisKey, metric: "cleusCodingPct" as QualityMetric, label: "Cleus Code" },
                        { axis: "gpqa" as AxisKey, metric: "gpqaPct" as QualityMetric, label: "GPQA" },
                      ] as const
                    ).map((q) => {
                      const active = yAxis === q.axis;
                      return (
                        <button
                          key={q.axis}
                          type="button"
                          data-testid={`quick-y-${q.axis}`}
                          onClick={() => {
                            setYAxis(q.axis);
                            setQualityMetric(q.metric);
                            setLogY(false);
                          }}
                          className={cn(
                            "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                            active
                              ? "bg-primary text-primary-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {q.label}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-medium text-muted-foreground">Size:</span>
                    <Select
                      value={sizeAxis}
                      onValueChange={(v) =>
                        setSizeAxis(v as "uniform" | "concurrency" | "speed" | "quality")
                      }
                    >
                      <SelectTrigger className="h-7 w-[115px] text-xs" data-testid="select-size">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="concurrency" className="text-xs">
                          Concurrency
                        </SelectItem>
                        <SelectItem value="speed" className="text-xs">
                          Speed (tok/s)
                        </SelectItem>
                        <SelectItem value="quality" className="text-xs">
                          Quality
                        </SelectItem>
                        <SelectItem value="uniform" className="text-xs">
                          Uniform
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Cost Mode & Scale Toggles */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="inline-flex rounded-md border border-border bg-muted/40 p-0.5">
                    <button
                      type="button"
                      onClick={() => setCostMode("blended_1m")}
                      data-testid="cost-mode-blended"
                      className={cn(
                        "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                        costMode === "blended_1m"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      $/1M Blended
                    </button>
                    <button
                      type="button"
                      onClick={() => setCostMode("monthly_sim")}
                      data-testid="cost-mode-monthly"
                      className={cn(
                        "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                        costMode === "monthly_sim"
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Monthly Sim
                    </button>
                  </div>

                  <Button
                    size="sm"
                    variant={logX ? "secondary" : "ghost"}
                    className="h-6 px-2 font-mono text-[11px]"
                    onClick={() => setLogX((v) => !v)}
                    data-testid="toggle-log-x"
                  >
                    Log X
                  </Button>
                  <Button
                    size="sm"
                    variant={logY ? "secondary" : "ghost"}
                    className="h-6 px-2 font-mono text-[11px]"
                    onClick={() => setLogY((v) => !v)}
                    data-testid="toggle-log-y"
                  >
                    Log Y
                  </Button>
                  <Button
                    size="sm"
                    variant={showDominated ? "secondary" : "ghost"}
                    className="h-6 px-2 text-[11px]"
                    onClick={() => setShowDominated((v) => !v)}
                    data-testid="toggle-dominated"
                  >
                    {showDominated ? "All pts" : "Front only"}
                  </Button>
                  <Button
                    size="sm"
                    variant={showLabels ? "secondary" : "ghost"}
                    className="h-6 px-2 text-[11px]"
                    onClick={() => setShowLabels((v) => !v)}
                  >
                    Labels
                  </Button>
                </div>
              </div>

              <div
                className="mb-2 flex flex-wrap items-center justify-between gap-1 text-[11px] text-muted-foreground"
                data-testid="weights-vs-route-note"
              >
                <span>
                  <strong className="font-medium text-foreground">Quality (OU / Cleus / GPQA)</strong>{" "}
                  = per-weights (hosts sharing a checkpoint share its score) ·{" "}
                  <strong className="font-medium text-foreground">Speed, precision, uptime &amp; trust</strong>{" "}
                  = per-route.
                </span>
              </div>

              <ParetoScatterChart
                evaluated={evaluated}
                xAxis={xAxis}
                yAxis={yAxis}
                sizeAxis={sizeAxis}
                costMode={costMode}
                workload={workload}
                trustSelfReportedSpeed={trustSelfReportedSpeed}
                logX={logX}
                logY={logY}
                showDominated={showDominated}
                showLabels={showLabels}
                selectedId={selectedEval?.route.id ?? null}
                comparedIds={comparedIds}
                onSelect={(id) => setSelectedId(id)}
              />
            </div>

            {/* Route Inspector right below Chart on desktop for zero-scroll context */}
            <RouteInspector
              evaluated={selectedEval}
              isCompared={selectedEval ? comparedIds.includes(selectedEval.route.id) : false}
              onToggleCompare={toggleCompare}
            />
          </div>

          {/* Right 4 cols: Interactive Weight Sliders, Workload Simulator & Hard Filters */}
          <aside className="space-y-4 lg:col-span-4">
            {/* 4-Axis Weight Sliders */}
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    4-Axis Priority Weights
                  </h2>
                </div>
                <span className="text-[11px] text-muted-foreground">Live utility score</span>
              </div>

              <div className="space-y-3">
                {(
                  [
                    { key: "quality", label: "Quality (OU / GPQA)" },
                    { key: "speed", label: "Speed (tok/s)" },
                    { key: "concurrency", label: "Concurrency (parallel)" },
                    { key: "cost", label: "Cost Efficiency" },
                  ] as const
                ).map((item) => {
                  const total = Math.max(
                    1,
                    weights.quality + weights.speed + weights.concurrency + weights.cost
                  );
                  const pct = Math.round((weights[item.key] / total) * 100);
                  return (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">{item.label}</span>
                        <span className="tabular-nums-data font-medium text-foreground">
                          {pct}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={weights[item.key]}
                        data-testid={`weight-${item.key}`}
                        onChange={(e) => {
                          setActivePreset("custom");
                          setWeights((prev) => ({
                            ...prev,
                            [item.key]: Number(e.target.value),
                          }));
                        }}
                        className="pareto-slider w-full"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Workload Cost Simulator (Sub vs PAYG Break-Even) */}
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Workload Cost Simulator
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setCostMode((m) => (m === "monthly_sim" ? "blended_1m" : "monthly_sim"))
                  }
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  {costMode === "monthly_sim" ? "Plotting Monthly $" : "Plot Monthly $ on Chart"}
                </button>
              </div>
              <p className="mb-3 text-[11px] text-muted-foreground">
                Models NanoGPT $12 flat cap + PAYG overflow, Experiential $20 Pro credit, and Lyber/Silk/Boundless credit multipliers.
              </p>

              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Daily Input Tokens</span>
                    <span className="tabular-nums-data font-medium text-foreground">
                      {workload.dailyInputM}M/day ({monthlyInputTotalM.toFixed(0)}M/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={40}
                    step={1}
                    value={workload.dailyInputM}
                    data-testid="sim-daily-input"
                    onChange={(e) =>
                      setWorkload((w) => ({ ...w, dailyInputM: Number(e.target.value) }))
                    }
                    className="pareto-slider w-full"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Output / Input Ratio</span>
                    <span className="tabular-nums-data font-medium text-foreground">
                      {Math.round(workload.outputRatio * 100)}% ({monthlyOutputTotalM.toFixed(0)}M out/mo)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={5}
                    value={Math.round(workload.outputRatio * 100)}
                    data-testid="sim-output-ratio"
                    onChange={(e) =>
                      setWorkload((w) => ({
                        ...w,
                        outputRatio: Number(e.target.value) / 100,
                      }))
                    }
                    className="pareto-slider w-full"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-muted-foreground">Reasoning Multiplier</span>
                    <div className="flex items-center gap-1.5">
                      <span className="tabular-nums-data font-medium text-foreground">
                        {workload.reasoningMultiplier.toFixed(1)}x
                        {workload.reasoningMultiplier > 1
                          ? ` (${monthlyBilledOutputTotalM.toFixed(0)}M out)`
                          : " (off)"}
                      </span>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={60}
                    step={5}
                    value={Math.round(workload.reasoningMultiplier * 10)}
                    data-testid="sim-reasoning-multiplier"
                    onChange={(e) =>
                      setWorkload((w) => ({
                        ...w,
                        reasoningMultiplier: Number(e.target.value) / 10,
                      }))
                    }
                    className="pareto-slider w-full"
                  />
                  <div className="flex items-center justify-between pt-0.5 text-[10.5px]">
                    <span className="text-muted-foreground">
                      Billed thinking + answer output
                    </span>
                    <div className="inline-flex rounded border border-border bg-muted/40 p-0.5">
                      <button
                        type="button"
                        data-testid="reasoning-scope-all"
                        onClick={() =>
                          setWorkload((w) => ({ ...w, reasoningScope: "all" }))
                        }
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                          workload.reasoningScope === "all"
                            ? "bg-card text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        All routes
                      </button>
                      <button
                        type="button"
                        data-testid="reasoning-scope-locked"
                        onClick={() =>
                          setWorkload((w) => ({ ...w, reasoningScope: "locked_high" }))
                        }
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors",
                          workload.reasoningScope === "locked_high"
                            ? "bg-amber-500/20 text-amber-300 shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        Locked-high only
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Target Concurrency</span>
                    <span className="tabular-nums-data font-medium text-foreground">
                      {workload.targetConcurrency} parallel reqs
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={64}
                    step={4}
                    value={workload.targetConcurrency}
                    data-testid="sim-concurrency"
                    onChange={(e) =>
                      setWorkload((w) => ({
                        ...w,
                        targetConcurrency: Number(e.target.value),
                      }))
                    }
                    className="pareto-slider w-full"
                  />
                </div>
              </div>
            </div>

            {/* Hard Constraint Filters */}
            <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
              <div className="mb-3 flex items-center gap-1.5">
                <Filter className="h-3.5 w-3.5 text-primary" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Constraint Filters
                </h2>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Billing Model</Label>
                    <Select
                      value={billingFilter}
                      onValueChange={(v) => setBillingFilter(v as "all" | "payg" | "sub")}
                    >
                      <SelectTrigger className="h-7 text-xs" data-testid="filter-billing">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-xs">
                          All Billing
                        </SelectItem>
                        <SelectItem value="payg" className="text-xs">
                          PAYG / Hybrid
                        </SelectItem>
                        <SelectItem value="sub" className="text-xs">
                          Subs / Hybrid
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-[11px] text-muted-foreground">Model Family</Label>
                    <Select
                      value={familyFilter}
                      onValueChange={(v) => setFamilyFilter(v as "all" | ModelFamily)}
                    >
                      <SelectTrigger className="h-7 text-xs" data-testid="filter-family">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all" className="text-xs">
                          All Models
                        </SelectItem>
                        <SelectItem value="DeepSeek V4.1 Flash" className="text-xs">
                          DeepSeek V4.1 Flash
                        </SelectItem>
                        <SelectItem value="GLM 5.3 Flash" className="text-xs">
                          GLM 5.3 Flash
                        </SelectItem>
                        <SelectItem value="GLM 5.3" className="text-xs">
                          GLM 5.3
                        </SelectItem>
                        <SelectItem value="Kimi K3.1 Pro" className="text-xs">
                          Kimi K3.1 Pro
                        </SelectItem>
                        <SelectItem value="HY4 Flash" className="text-xs">
                          HY4 Flash
                        </SelectItem>
                        <SelectItem value="HY4" className="text-xs">
                          HY4
                        </SelectItem>
                        <SelectItem value="Qwen 3.8 27B" className="text-xs">
                          Qwen 3.8 27B
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-border/60 pt-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-trust-self" className="text-xs text-foreground cursor-pointer">
                      Trust self-reported tok/s (Lyber/Boundless)
                    </Label>
                    <Switch
                      id="f-trust-self"
                      checked={trustSelfReportedSpeed}
                      onCheckedChange={setTrustSelfReportedSpeed}
                      data-testid="filter-trust-self-speed"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-verified-speed" className="text-xs text-foreground cursor-pointer">
                      Verified speed only (RedRouter/OU)
                    </Label>
                    <Switch
                      id="f-verified-speed"
                      checked={verifiedSpeedOnly}
                      onCheckedChange={setVerifiedSpeedOnly}
                      data-testid="filter-verified-speed"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-exclude-caution" className="text-xs text-foreground cursor-pointer">
                      Hide on-hold / caution / failing
                    </Label>
                    <Switch
                      id="f-exclude-caution"
                      checked={excludeCautionFailing}
                      onCheckedChange={setExcludeCautionFailing}
                      data-testid="filter-exclude-caution"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-exclude-kyb" className="text-xs text-foreground cursor-pointer">
                      Hide KYB org-gated (Boundless)
                    </Label>
                    <Switch
                      id="f-exclude-kyb"
                      checked={excludeKybGated}
                      onCheckedChange={setExcludeKybGated}
                      data-testid="filter-exclude-kyb"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-zdr" className="text-xs text-foreground cursor-pointer">
                      Zero Data Retention (ZDR) only
                    </Label>
                    <Switch
                      id="f-zdr"
                      checked={zdrOnly}
                      onCheckedChange={setZdrOnly}
                      data-testid="filter-zdr"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="f-anthropic" className="text-xs text-foreground cursor-pointer">
                      Anthropic /v1/messages (Claude Code)
                    </Label>
                    <Switch
                      id="f-anthropic"
                      checked={anthropicOnly}
                      onCheckedChange={setAnthropicOnly}
                      data-testid="filter-anthropic"
                    />
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </section>

        {/* Pinned Comparison Strip (visible when >= 1 pinned) */}
        <CompareStrip
          items={comparedItems}
          onRemove={(id) => setComparedIds((p) => p.filter((x) => x !== id))}
          onClear={() => setComparedIds([])}
          onSelect={(id) => setSelectedId(id)}
        />

        {/* Full Sortable Provider Matrix Table */}
        <section className="rounded-lg border border-border bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                Provider Decision Matrix
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Click any row to inspect details. Pin up to 4 routes with the compare button. Asterisk (*) = self-reported speed not verified on RedRouter.
              </p>
            </div>
            <div className="text-[11px] text-muted-foreground font-mono">
              Showing {sortedEvaluated.length} routes · Sorted by {sortField}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs" data-testid="provider-table">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-[11px] uppercase tracking-wider text-muted-foreground">
                  <th className="w-9 px-3 py-2.5 text-center">Pin</th>
                  <th className="px-3 py-2.5">Provider / Route</th>
                  <th className="px-3 py-2.5">Frontier</th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort("weightedScore")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Score <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th
                    className="px-3 py-2.5"
                    title="OU, Cleus, and GPQA measure underlying model weights; speed, precision, uptime, and trust are per-route."
                  >
                    <button
                      type="button"
                      onClick={() => handleSort("quality")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Weights Quality ({qualityMetric === "cleusScore" || qualityMetric === "cleusCodingPct" ? "Cleus / Code" : "OU / GPQA"}) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort("speed")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Speed (tok/s) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort("concurrency")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Conc. <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort("cost")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      In / Out ($/1M) <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">
                    <button
                      type="button"
                      onClick={() => handleSort("monthly")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      Sim Monthly <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sortedEvaluated.map((ev) => {
                  const r = ev.route;
                  const isSelected = selectedEval?.route.id === r.id;
                  const isPinned = comparedIds.includes(r.id);
                  const underConc = ev.meetsConcurrencyTarget === false;

                  return (
                    <tr
                      key={r.id}
                      onClick={() => setSelectedId(r.id)}
                      data-testid={`table-row-${r.id}`}
                      className={cn(
                        "cursor-pointer transition-colors hover:bg-muted/40",
                        isSelected && "bg-primary/10"
                      )}
                    >
                      <td
                        className="px-3 py-2.5 text-center"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCompare(r.id);
                        }}
                      >
                        <button
                          type="button"
                          aria-label={`Compare ${r.shortLabel}`}
                          className={cn(
                            "inline-flex h-5 w-5 items-center justify-center rounded border transition-colors",
                            isPinned
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-primary/60"
                          )}
                        >
                          {isPinned ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <GitCompare className="h-3 w-3" />
                          )}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-foreground">{r.provider}</span>
                          {r.trust === "gated" && (
                            <Lock className="h-3 w-3 text-amber-400" aria-label="KYB org only" />
                          )}
                          {(r.trust === "caution" || r.trust === "failing") && (
                            <AlertTriangle
                              className={cn(
                                "h-3 w-3",
                                r.trust === "failing" ? "text-destructive" : "text-amber-400"
                              )}
                            />
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>{r.modelName}</span>
                          <span className="rounded border border-border/80 bg-muted/70 px-1 py-0 font-mono text-[10px] text-foreground/90">
                            {r.quant}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        {r.trust === "failing" ? (
                          <Badge variant="destructive" className="text-[10px] py-0">
                            Failing
                          </Badge>
                        ) : r.availabilityStatus === "on_hold" ? (
                          <Badge
                            variant="outline"
                            className="border-amber-500/50 bg-amber-500/15 text-amber-400 text-[10px] py-0"
                          >
                            On hold
                          </Badge>
                        ) : ev.isPareto2D ? (
                          <Badge className="bg-primary/15 text-primary border-primary/30 hover:bg-primary/20 text-[10px] py-0">
                            2D Front
                          </Badge>
                        ) : ev.isPareto4D ? (
                          <Badge
                            variant="outline"
                            className="border-sky-500/40 text-sky-400 text-[10px] py-0"
                          >
                            4D Front
                          </Badge>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">Dominated</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data font-semibold text-foreground">
                        {ev.weightedScore.toFixed(1)}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data whitespace-nowrap">
                        {qualityMetric === "cleusScore" || qualityMetric === "cleusCodingPct" ? (() => {
                          const cleus = getCleusBenchmark(r);
                          if (!cleus) {
                            return <span className="text-muted-foreground">No Cleus</span>;
                          }
                          return (
                            <>
                              <span className="font-medium text-foreground">
                                {cleus.overallPct.toFixed(1)}%
                              </span>
                              <span
                                className={cn(
                                  "ml-1",
                                  cleus.codingPct < 70
                                    ? "font-semibold text-amber-400"
                                    : "text-muted-foreground"
                                )}
                                title={`Cleus Coding: ${cleus.codingPassed} hidden tests · Edgy: ${cleus.uncensoredLabel}`}
                              >
                                / {cleus.codingPct.toFixed(0)}% code
                              </span>
                            </>
                          );
                        })() : (
                          <>
                            {r.ouScore !== null ? (
                              <span className="font-medium text-foreground">{r.ouScore.toFixed(1)}</span>
                            ) : r.cleusScore != null ? (
                              <span
                                className="text-amber-400"
                                title="Not on OpenUncensored yet; showing independent Cleus 179-task score"
                              >
                                C:{r.cleusScore}%
                              </span>
                            ) : (
                              <span className="text-muted-foreground">No OU</span>
                            )}
                            <span className="text-muted-foreground">
                              {" "}
                              / {r.gpqaPct}%{r.gpqaEstimated ? "*" : ""}
                            </span>
                          </>
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data whitespace-nowrap">
                        {r.speedTps !== null ? (
                          <span
                            className={cn(
                              r.speedStatus === "self_reported"
                                ? "text-amber-400"
                                : "text-foreground"
                            )}
                            title={
                              r.speedStatus === "self_reported"
                                ? "Self-reported speed (not independently verified on RedRouter)"
                                : undefined
                            }
                          >
                            {Math.round(r.speedTps)}
                            {r.speedStatus === "self_reported" ? "*" : ""}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Unlisted</span>
                        )}
                        {r.uptime72hPct !== null && (
                          <span
                            className={cn(
                              "ml-1 text-[10px]",
                              r.uptime72hPct < 98 ? "text-destructive" : "text-muted-foreground"
                            )}
                          >
                            ({r.uptime72hPct.toFixed(0)}%)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data whitespace-nowrap">
                        {ev.concurrencyValue !== null ? (
                          <span
                            className={cn(
                              underConc ? "text-amber-400" : "text-foreground"
                            )}
                            title={
                              underConc
                                ? `Below ${workload.targetConcurrency}x target concurrency`
                                : undefined
                            }
                          >
                            {ev.concurrencyValue}x
                            {r.concurrencyMax && r.concurrencyMax > ev.concurrencyValue
                              ? `–${r.concurrencyMax}x`
                              : ""}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Unlisted</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data whitespace-nowrap text-foreground">
                        {formatMoney(r.inputPer1M)} / {formatMoney(r.outputPer1M)}
                        {r.billing === "sub" && (
                          <span className="ml-1 text-[10px] text-primary">sub</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 tabular-nums-data whitespace-nowrap font-medium text-foreground">
                        {formatMoney(ev.monthlySim.monthlyUsd)}/mo
                      </td>
                      <td
                        className="px-3 py-2.5 whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={r.providerUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-primary hover:underline"
                        >
                          Link
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Provenance & Methodology Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3 pb-6 text-[11px] text-muted-foreground">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-medium text-foreground">Primary Sources:</span>
            {DATASET_METADATA.sourcesSummary.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-primary hover:underline"
              >
                {s.label} ({s.observedAt})
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <MethodologyDialog triggerVariant="footer" />
            <span>·</span>
            <span>
              Blended cost assumes 3:1 input:output ratio. Self-reported speeds marked with *.
            </span>
          </div>
        </footer>
      </main>
    </div>
  );
}
