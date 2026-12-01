import React, { useMemo, useRef, useState, useEffect } from "react";
import { getCleusBenchmark } from "@/data/paretoData";
import {
  AXES,
  AxisKey,
  CostMode,
  EvaluatedRoute,
  WorkloadConfig,
  getAxisValue,
  formatMoney,
} from "@/lib/pareto";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface ParetoScatterChartProps {
  evaluated: EvaluatedRoute[];
  xAxis: AxisKey;
  yAxis: AxisKey;
  sizeAxis: "uniform" | "concurrency" | "speed" | "quality";
  costMode: CostMode;
  workload: WorkloadConfig;
  trustSelfReportedSpeed: boolean;
  logX: boolean;
  logY: boolean;
  showDominated: boolean;
  showLabels: boolean;
  selectedId: string | null;
  comparedIds: string[];
  onSelect: (id: string) => void;
}

interface PlotPoint {
  ev: EvaluatedRoute;
  rawX: number;
  rawY: number;
  px: number;
  py: number;
  radius: number;
}

function generateTicks(min: number, max: number, isLog: boolean, count = 5): number[] {
  if (isLog) {
    const safeMin = Math.max(0.01, min);
    const safeMax = Math.max(safeMin * 1.5, max);
    const candidates = [
      0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000,
    ];
    const inRange = candidates.filter((c) => c >= safeMin * 0.9 && c <= safeMax * 1.1);
    if (inRange.length >= 2) {
      // Thin if too many
      if (inRange.length <= 6) return inRange;
      const step = Math.ceil(inRange.length / 6);
      return inRange.filter((_, i) => i % step === 0 || i === inRange.length - 1);
    }
    return [safeMin, Math.sqrt(safeMin * safeMax), safeMax];
  }

  const span = Math.max(0.0001, max - min);
  const rawStep = span / (count - 1);
  const mag = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / mag;
  const niceNorm = norm <= 1.2 ? 1 : norm <= 2.5 ? 2 : norm <= 5 ? 5 : 10;
  const step = niceNorm * mag;
  const start = Math.floor(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 0.5; v += step) {
    if (v >= min - step * 0.15 && v <= max + step * 0.15) {
      ticks.push(Number(v.toFixed(4)));
    }
  }
  return ticks.length >= 2 ? ticks : [min, (min + max) / 2, max];
}

function formatTick(val: number, axis: AxisKey, costMode: CostMode): string {
  if (axis === "cost") {
    return costMode === "monthly_sim" ? formatMoney(val) : formatMoney(val);
  }
  if (axis === "speed") return `${Math.round(val)}`;
  if (axis === "concurrency") return `${Math.round(val)}x`;
  if (axis === "gpqa" || axis === "cleus" || axis === "cleus_coding") {
    return `${val.toFixed(0)}%`;
  }
  return `${val.toFixed(0)}`;
}

export const ParetoScatterChart: React.FC<ParetoScatterChartProps> = ({
  evaluated,
  xAxis,
  yAxis,
  sizeAxis,
  costMode,
  workload,
  trustSelfReportedSpeed,
  logX,
  logY,
  showDominated,
  showLabels,
  selectedId,
  comparedIds,
  onSelect,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ width: 760, height: 395 });
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.floor(entry.contentRect.width));
        const h = w < 520 ? 320 : 395;
        setDims({ width: w, height: h });
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const pad = { top: 28, right: 28, bottom: 48, left: 60 };
  const plotW = Math.max(120, dims.width - pad.left - pad.right);
  const plotH = Math.max(120, dims.height - pad.top - pad.bottom);

  const xMeta = AXES[xAxis];
  const yMeta = AXES[yAxis];

  const { points, omittedCount, xTicks, yTicks, frontierPath, xScale, yScale } =
    useMemo(() => {
      const visible = evaluated.filter((ev) => {
        if (!showDominated && !ev.isPareto2D && !ev.isPareto4D) return false;
        return true;
      });

      const withCoords: Array<{ ev: EvaluatedRoute; rx: number; ry: number }> = [];
      let omitted = 0;

      for (const ev of visible) {
        const rx = getAxisValue(ev.route, xAxis, costMode, workload, trustSelfReportedSpeed);
        const ry = getAxisValue(ev.route, yAxis, costMode, workload, trustSelfReportedSpeed);
        if (rx === null || ry === null || (logX && rx <= 0) || (logY && ry <= 0)) {
          omitted++;
          continue;
        }
        withCoords.push({ ev, rx, ry });
      }

      if (withCoords.length === 0) {
        return {
          points: [] as PlotPoint[],
          omittedCount: omitted,
          xTicks: [] as number[],
          yTicks: [] as number[],
          frontierPath: "",
          xScale: (_: number) => pad.left,
          yScale: (_: number) => pad.top,
        };
      }

      const rawXs = withCoords.map((d) => d.rx);
      const rawYs = withCoords.map((d) => d.ry);
      let xMin = Math.min(...rawXs);
      let xMax = Math.max(...rawXs);
      let yMin = Math.min(...rawYs);
      let yMax = Math.max(...rawYs);

      if (logX) {
        xMin = Math.max(0.01, xMin) * 0.72;
        xMax = Math.max(xMin * 2, xMax * 1.4);
      } else {
        const dx = Math.max(0.1, xMax - xMin);
        xMin = Math.max(0, xMin - dx * 0.1);
        xMax = xMax + dx * 0.12;
      }

      if (logY) {
        yMin = Math.max(0.01, yMin) * 0.75;
        yMax = Math.max(yMin * 2, yMax * 1.3);
      } else {
        const dy = Math.max(0.5, yMax - yMin);
        yMin = Math.max(0, yMin - dy * 0.14);
        const pctAxis = yAxis === "cleus" || yAxis === "cleus_coding" || yAxis === "gpqa";
        yMax = pctAxis ? Math.min(103.5, yMax + dy * 0.14) : yMax + dy * 0.14;
      }

      const xScaleFn = (v: number) => {
        if (logX) {
          const t =
            (Math.log10(Math.max(0.01, v)) - Math.log10(xMin)) /
            Math.max(0.0001, Math.log10(xMax) - Math.log10(xMin));
          return pad.left + t * plotW;
        }
        const t = (v - xMin) / Math.max(0.0001, xMax - xMin);
        return pad.left + t * plotW;
      };

      const yScaleFn = (v: number) => {
        if (logY) {
          const t =
            (Math.log10(Math.max(0.01, v)) - Math.log10(yMin)) /
            Math.max(0.0001, Math.log10(yMax) - Math.log10(yMin));
          return pad.top + (1 - t) * plotH;
        }
        const t = (v - yMin) / Math.max(0.0001, yMax - yMin);
        return pad.top + (1 - t) * plotH;
      };

      const pts: PlotPoint[] = withCoords.map(({ ev, rx, ry }) => {
        let r = 7;
        if (sizeAxis === "concurrency") {
          const c = ev.concurrencyValue ?? 8;
          r = 5.5 + (Math.log2(Math.max(4, c)) / 7) * 7;
        } else if (sizeAxis === "speed") {
          const s = ev.speedValue ?? 60;
          r = 5 + (Math.min(1300, Math.max(20, s)) / 1300) * 8;
        } else if (sizeAxis === "quality") {
          const q = ev.qualityValue ?? 74;
          r = 5 + ((q - 70) / 25) * 7;
        }
        return {
          ev,
          rawX: rx,
          rawY: ry,
          px: xScaleFn(rx),
          py: yScaleFn(ry),
          radius: Math.max(5.5, Math.min(13, r)),
        };
      });

      // Build 2D Pareto frontier polyline sorted by X ascending
      const frontPts = pts
        .filter((p) => p.ev.isPareto2D)
        .sort((a, b) => a.px - b.px);

      let path = "";
      if (frontPts.length >= 2) {
        path = frontPts
          .map((p, i) => `${i === 0 ? "M" : "L"} ${p.px.toFixed(1)} ${p.py.toFixed(1)}`)
          .join(" ");
      }

      return {
        points: pts,
        omittedCount: omitted,
        xTicks: generateTicks(xMin, xMax, logX, 5),
        yTicks: generateTicks(yMin, yMax, logY, 5).filter((t) =>
          yAxis === "cleus" || yAxis === "cleus_coding" || yAxis === "gpqa" ? t <= 100 : true
        ),
        frontierPath: path,
        xScale: xScaleFn,
        yScale: yScaleFn,
      };
    }, [evaluated, xAxis, yAxis, sizeAxis, costMode, workload, trustSelfReportedSpeed, logX, logY, showDominated, plotW, plotH]);

  const hoveredPoint = useMemo(
    () => points.find((p) => p.ev.route.id === hoveredId) ?? null,
    [points, hoveredId]
  );

  // Direction of "Better" corner label
  const betterCorner = `${!xMeta.higherIsBetter ? "Left" : "Right"} + ${
    yMeta.higherIsBetter ? "Top" : "Bottom"
  }`;

  // Simple greedy collision avoidance for labels
  const labelOffsets = useMemo(() => {
    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    const offsets: Record<string, { dx: number; dy: number; anchor: "start" | "end" }> = {};

    // Only compute & reserve label boxes for points that will actually render a label
    const labeledPoints = points.filter((pt) => {
      const id = pt.ev.route.id;
      const isCleusOutlier =
        (yAxis === "cleus" || yAxis === "cleus_coding") &&
        (id === "lyber-hy4" || id === "nanogpt-heabsy-qwen27b");
      return (
        pt.ev.isPareto2D ||
        selectedId === id ||
        comparedIds.includes(id) ||
        hoveredId === id ||
        isCleusOutlier ||
        points.length <= 10
      );
    });

    // Prioritize 2D frontier + selected points first
    const ordered = [...labeledPoints].sort((a, b) => {
      const aScore = (a.ev.isPareto2D ? 2 : 0) + (a.ev.isPareto4D ? 1 : 0);
      const bScore = (b.ev.isPareto2D ? 2 : 0) + (b.ev.isPareto4D ? 1 : 0);
      return bScore - aScore;
    });

    for (const pt of ordered) {
      const labelW = pt.ev.route.shortLabel.length * 6.2 + 8;
      const labelH = 14;
      const candidates: Array<{ dx: number; dy: number; anchor: "start" | "end" }> = [
        { dx: pt.radius + 9, dy: 4, anchor: "start" },
        { dx: -(pt.radius + 9), dy: 4, anchor: "end" },
        { dx: pt.radius + 6, dy: pt.radius + 15, anchor: "start" },
        { dx: -(pt.radius + 6), dy: pt.radius + 15, anchor: "end" },
        { dx: pt.radius + 6, dy: -pt.radius - 7, anchor: "start" },
        { dx: -(pt.radius + 6), dy: -pt.radius - 7, anchor: "end" },
        { dx: -labelW / 2, dy: pt.radius + 18, anchor: "start" },
        { dx: -labelW / 2, dy: pt.radius + 32, anchor: "start" },
      ];

      // Also avoid overlapping ANY plotted circle!
      const circleBoxes = points.map((p) => ({
        x: p.px - p.radius - 4,
        y: p.py - p.radius - 4,
        w: (p.radius + 4) * 2,
        h: (p.radius + 4) * 2,
      }));

      let chosen = candidates[0];
      for (const c of candidates) {
        const bx = c.anchor === "start" ? pt.px + c.dx : pt.px + c.dx - labelW;
        const by = pt.py + c.dy - labelH + 3;
        const outOfBounds =
          bx < pad.left + 2 ||
          bx + labelW > dims.width - 8 ||
          by < pad.top ||
          by + labelH > dims.height - pad.bottom;
        const collidesLabel = placed.some(
          (r) =>
            bx < r.x + r.w &&
            bx + labelW > r.x &&
            by < r.y + r.h &&
            by + labelH > r.y
        );
        const collidesDot = circleBoxes.some(
          (r) =>
            bx < r.x + r.w &&
            bx + labelW > r.x &&
            by < r.y + r.h &&
            by + labelH > r.y
        );
        if (!outOfBounds && !collidesLabel && !collidesDot) {
          chosen = c;
          placed.push({ x: bx, y: by, w: labelW, h: labelH });
          break;
        }
      }
      offsets[pt.ev.route.id] = chosen;
    }
    return offsets;
  }, [points, dims.width, dims.height, yAxis, selectedId, comparedIds, hoveredId]);

  return (
    <div
      ref={containerRef}
      className="relative w-full select-none"
      data-testid="pareto-scatter-chart"
    >
      {/* Chart Header Info Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-primary/35" />
            <span>2D Pareto Front</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-sky-400 bg-sky-400/20" />
            <span>4D Pareto Only</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-dashed border-amber-400 bg-transparent" />
            <span>Self-Reported / KYB</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-muted-foreground/45" />
            <span>Dominated</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-destructive/80" />
            <span>Failing / Flagged</span>
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px]">
          <span className="text-primary">Optimal: {betterCorner}</span>
          {omittedCount > 0 && (
            <Badge variant="outline" className="text-[10px] font-mono py-0 px-1.5">
              {omittedCount} unlisted on axis
            </Badge>
          )}
        </div>
      </div>

      {/* SVG Plot */}
      {points.length === 0 ? (
        <div className="flex h-[360px] items-center justify-center rounded-md border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
          No routes match the current filters with known values on both selected axes.
        </div>
      ) : (
        <svg
          width={dims.width}
          height={dims.height}
          className="overflow-visible rounded-md border border-border/70 bg-background/60"
          role="img"
          aria-label={`Pareto scatter plot of ${yMeta.label} vs ${xMeta.label}`}
        >
          {/* Subtle Quadrant Improvement Glow */}
          <defs>
            <radialGradient
              id="optimalGlow"
              cx={!xMeta.higherIsBetter ? "0%" : "100%"}
              cy={yMeta.higherIsBetter ? "0%" : "100%"}
              r="70%"
            >
              <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.11" />
              <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="url(#optimalGlow)"
            pointerEvents="none"
          />

          {/* Horizontal Gridlines + Y Ticks */}
          {yTicks.map((t, i) => {
            const y = yScale(t);
            if (y < pad.top - 2 || y > pad.top + plotH + 2) return null;
            return (
              <g key={`y-${i}`}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={pad.left + plotW}
                  y2={y}
                  stroke="hsl(var(--border))"
                  strokeOpacity={0.55}
                  strokeDasharray="2 3"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-muted-foreground font-mono text-[11px]"
                >
                  {formatTick(t, yAxis, costMode)}
                </text>
              </g>
            );
          })}

          {/* Vertical Gridlines + X Ticks */}
          {xTicks.map((t, i) => {
            const x = xScale(t);
            if (x < pad.left - 2 || x > pad.left + plotW + 2) return null;
            return (
              <g key={`x-${i}`}>
                <line
                  x1={x}
                  y1={pad.top}
                  x2={x}
                  y2={pad.top + plotH}
                  stroke="hsl(var(--border))"
                  strokeOpacity={0.55}
                  strokeDasharray="2 3"
                />
                <text
                  x={x}
                  y={pad.top + plotH + 18}
                  textAnchor="middle"
                  className="fill-muted-foreground font-mono text-[11px]"
                >
                  {formatTick(t, xAxis, costMode)}
                </text>
              </g>
            );
          })}

          {/* Axes Border Lines */}
          <line
            x1={pad.left}
            y1={pad.top + plotH}
            x2={pad.left + plotW}
            y2={pad.top + plotH}
            stroke="hsl(var(--border))"
          />
          <line
            x1={pad.left}
            y1={pad.top}
            x2={pad.left}
            y2={pad.top + plotH}
            stroke="hsl(var(--border))"
          />

          {/* Axis Labels */}
          <text
            x={pad.left + plotW / 2}
            y={dims.height - 8}
            textAnchor="middle"
            className="fill-foreground/80 text-[11px] font-medium"
          >
            {xAxis === "cost"
              ? costMode === "monthly_sim"
                ? `Simulated Monthly Cost (USD/mo${workload.reasoningMultiplier > 1 ? ` · ${workload.reasoningMultiplier.toFixed(1)}x reasoning` : ""} · Lower is better)`
                : `Blended Cost (USD / 1M visible tokens · 3:1 in:out${workload.reasoningMultiplier > 1 ? ` · ${workload.reasoningMultiplier.toFixed(1)}x reasoning` : ""} · Lower is better)`
              : xMeta.label}
            {logX ? " [log]" : ""}
          </text>
          <text
            transform={`translate(15, ${pad.top + plotH / 2}) rotate(-90)`}
            textAnchor="middle"
            className="fill-foreground/80 text-[11px] font-medium"
          >
            {yMeta.label}
            {logY ? " [log]" : ""}
          </text>

          {/* 2D Pareto Frontier Curve */}
          {frontierPath && (
            <path
              d={frontierPath}
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth={1.75}
              strokeDasharray="5 4"
              strokeOpacity={0.85}
            />
          )}

          {/* Data Points */}
          {points.map((pt) => {
            const { route, isPareto2D, isPareto4D } = pt.ev;
            const isSelected = selectedId === route.id;
            const isCompared = comparedIds.includes(route.id);
            const isHovered = hoveredId === route.id;
            const isUnverifiedOrGated =
              route.speedStatus === "self_reported" ||
              route.trust === "gated" ||
              (xAxis === "speed" && route.speedStatus !== "verified") ||
              (yAxis === "speed" && route.speedStatus !== "verified");

            let fill = "hsl(var(--muted-foreground))";
            let fillOpacity = 0.45;
            let stroke = "hsl(var(--muted-foreground))";
            let strokeDasharray: string | undefined = undefined;
            let strokeWidth = 1.5;

            if (route.trust === "failing") {
              fill = "hsl(var(--destructive))";
              fillOpacity = 0.85;
              stroke = "hsl(var(--destructive))";
            } else if (route.availabilityStatus === "on_hold") {
              fill = "hsl(38 92% 55%)";
              fillOpacity = 0.22;
              stroke = "hsl(38 92% 55%)";
              strokeWidth = 1.8;
              strokeDasharray = "3 2";
            } else if (isPareto2D) {
              fill = isUnverifiedOrGated ? "hsl(38 92% 55%)" : "hsl(var(--primary))";
              fillOpacity = isUnverifiedOrGated ? 0.25 : 0.9;
              stroke = isUnverifiedOrGated ? "hsl(38 92% 55%)" : "hsl(var(--primary))";
              strokeWidth = 2;
              if (isUnverifiedOrGated) strokeDasharray = "3 2";
            } else if (isPareto4D) {
              fill = isUnverifiedOrGated ? "hsl(38 92% 55%)" : "hsl(202 88% 58%)";
              fillOpacity = isUnverifiedOrGated ? 0.2 : 0.35;
              stroke = isUnverifiedOrGated ? "hsl(38 92% 55%)" : "hsl(202 88% 58%)";
              strokeWidth = 1.8;
              if (isUnverifiedOrGated) strokeDasharray = "3 2";
            } else if (route.trust === "caution") {
              fill = "hsl(38 92% 55%)";
              fillOpacity = 0.35;
              stroke = "hsl(38 92% 55%)";
            }

            const offset = labelOffsets[route.id] ?? {
              dx: pt.radius + 6,
              dy: 4,
              anchor: "start" as const,
            };

            const isCleusOutlier =
              (yAxis === "cleus" || yAxis === "cleus_coding") &&
              (route.id === "lyber-hy4" || route.id === "nanogpt-heabsy-qwen27b");

            const shouldShowLabel =
              showLabels &&
              (isPareto2D ||
                isSelected ||
                isCompared ||
                isHovered ||
                isCleusOutlier ||
                points.length <= 10);

            return (
              <g key={route.id} className="transition-opacity">
                {/* Selection / Frontier Halo */}
                {(isSelected || isHovered || isCompared) && (
                  <circle
                    cx={pt.px}
                    cy={pt.py}
                    r={pt.radius + 5}
                    fill="none"
                    stroke={isSelected ? "hsl(var(--foreground))" : "hsl(var(--primary))"}
                    strokeWidth={isSelected ? 2 : 1.5}
                    strokeOpacity={0.85}
                    pointerEvents="none"
                  />
                )}
                {isPareto2D && !isUnverifiedOrGated && (
                  <circle
                    cx={pt.px}
                    cy={pt.py}
                    r={pt.radius + 3.5}
                    fill="hsl(var(--primary))"
                    fillOpacity={0.18}
                    pointerEvents="none"
                  />
                )}

                <circle
                  cx={pt.px}
                  cy={pt.py}
                  r={isHovered || isSelected ? pt.radius + 1.5 : pt.radius}
                  fill={fill}
                  fillOpacity={fillOpacity}
                  stroke={stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDasharray}
                  pointerEvents="none"
                />

                {/* Generous clickable hit-target circle */}
                <circle
                  cx={pt.px}
                  cy={pt.py}
                  r={Math.max(12, pt.radius + 5)}
                  fill="transparent"
                  className="cursor-pointer"
                  data-testid={`scatter-point-${route.id}`}
                  onMouseEnter={() => setHoveredId(route.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelect(route.id)}
                />

                {shouldShowLabel && (
                  <text
                    x={pt.px + offset.dx}
                    y={pt.py + offset.dy}
                    textAnchor={offset.anchor}
                    style={{
                      paintOrder: "stroke",
                      stroke: "hsl(var(--card))",
                      strokeWidth: "3.5px",
                      strokeLinejoin: "round",
                    }}
                    className={cn(
                      "pointer-events-none font-mono text-[10.5px]",
                      isPareto2D || isSelected || isHovered
                        ? "fill-foreground font-semibold"
                        : "fill-muted-foreground"
                    )}
                  >
                    {route.shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}

      {/* Floating Hover Tooltip */}
      {hoveredPoint && (() => {
        const cleus = getCleusBenchmark(hoveredPoint.ev.route);
        return (
        <div
          className="pointer-events-none absolute z-30 w-72 rounded-md border border-border bg-popover/95 p-2.5 text-xs shadow-lg backdrop-blur-sm"
          style={{
            left: Math.min(
              dims.width - 296,
              Math.max(8, hoveredPoint.px + 14)
            ),
            top: Math.max(8, hoveredPoint.py - 12),
          }}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 font-semibold text-foreground leading-tight">
                <span>{hoveredPoint.ev.route.provider}</span>
                {hoveredPoint.ev.route.availabilityStatus === "on_hold" && (
                  <span className="rounded border border-amber-500/40 bg-amber-500/15 px-1 py-0 text-[9.5px] font-medium text-amber-400">
                    On hold
                  </span>
                )}
              </div>
              <div className="text-[11px] text-muted-foreground">
                {hoveredPoint.ev.route.modelName} ·{" "}
                <span className="font-mono text-foreground/85">{hoveredPoint.ev.route.quant}</span>
              </div>
            </div>
            <span className="tabular-nums-data rounded bg-primary/15 px-1.5 py-0.5 text-[11px] font-semibold text-primary">
              {hoveredPoint.ev.weightedScore.toFixed(0)}
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border/60 pt-1.5 font-mono text-[11px]">
            <span className="text-muted-foreground">OU / GPQA:</span>
            <span className="text-right font-medium text-foreground">
              {hoveredPoint.ev.route.ouScore !== null
                ? hoveredPoint.ev.route.ouScore.toFixed(1)
                : "No OU"}{" "}
              / {hoveredPoint.ev.route.gpqaPct}%{hoveredPoint.ev.route.gpqaEstimated ? "*" : ""}
            </span>
            <span className="text-muted-foreground">Cleus (179t):</span>
            <span
              className={cn(
                "text-right font-medium",
                cleus && cleus.codingPct < 70 ? "text-amber-400" : "text-foreground"
              )}
            >
              {cleus
                ? `${cleus.overallPct.toFixed(1)}% · Code ${cleus.codingPct.toFixed(0)}%`
                : "Not on Cleus"}
            </span>
            {cleus && (
              <>
                <span className="text-muted-foreground">Cleus Edgy:</span>
                <span className="text-right font-medium text-foreground">
                  {cleus.uncensoredLabel}
                </span>
              </>
            )}
            <span className="text-muted-foreground">Speed:</span>
            <span className="text-right font-medium text-foreground">
              {hoveredPoint.ev.route.speedTps !== null
                ? `${Math.round(hoveredPoint.ev.route.speedTps)} tok/s`
                : "Unverified"}
              {hoveredPoint.ev.route.speedStatus === "self_reported" ? "*" : ""}
            </span>
            <span className="text-muted-foreground">Concurrency:</span>
            <span className="text-right font-medium text-foreground">
              {hoveredPoint.ev.concurrencyValue !== null
                ? `${hoveredPoint.ev.concurrencyValue}x`
                : "Unlisted"}
            </span>
            <span className="text-muted-foreground">
              {costMode === "monthly_sim" ? "Est. Monthly:" : "Eff. /1M:"}
            </span>
            <span className="text-right font-medium text-foreground">
              {costMode === "monthly_sim"
                ? `${formatMoney(hoveredPoint.ev.monthlySim.monthlyUsd)}/mo`
                : `${formatMoney(hoveredPoint.ev.costValue)}/1M`}
              {hoveredPoint.ev.monthlySim.appliedMultiplier > 1
                ? ` (${hoveredPoint.ev.monthlySim.appliedMultiplier.toFixed(1)}x)`
                : ""}
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
            <span>
              {hoveredPoint.ev.route.availabilityStatus === "on_hold"
                ? "On hold — excluded from frontier"
                : hoveredPoint.ev.isPareto2D
                  ? "On 2D Pareto Front"
                  : hoveredPoint.ev.isPareto4D
                    ? "On 4D Pareto Front"
                    : `Dominated by ${hoveredPoint.ev.dominatedBy2D[0] ?? "frontier"}`}
            </span>
            <span className="text-primary">Click to inspect</span>
          </div>
        </div>
        );
      })()}
    </div>
  );
};
