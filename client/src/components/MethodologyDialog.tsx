import React from "react";
import { DATASET_METADATA } from "@/data/paretoData";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BookOpen, ExternalLink } from "lucide-react";

interface MethodologyDialogProps {
  triggerVariant?: "header" | "footer";
}

export const MethodologyDialog: React.FC<MethodologyDialogProps> = ({
  triggerVariant = "header",
}) => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {triggerVariant === "header" ? (
          <Button
            size="sm"
            variant="outline"
            className="h-7 gap-1.5 px-2 text-xs"
            data-testid="methodology-btn"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Methodology</span>
          </Button>
        ) : (
          <button
            type="button"
            className="text-primary hover:underline font-medium"
            data-testid="methodology-footer-btn"
          >
            Methodology &amp; Benchmark Caveats
          </button>
        )}
      </DialogTrigger>
      <DialogContent
        className="max-w-xl max-h-[85vh] overflow-y-auto"
        data-testid="methodology-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-base">
            Methodology, Sources &amp; Benchmark Caveats
          </DialogTitle>
          <DialogDescription className="text-xs">
            Independent snapshot ({DATASET_METADATA.snapshotDate}) · No affiliate
            links · No provider relationships · Every row links to primary sources.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 text-xs leading-relaxed text-muted-foreground">
          <section className="rounded-md border border-border/70 bg-background/50 p-3">
            <h3 className="font-semibold text-foreground">
              1. Per-Weights Quality vs. Per-Route Telemetry
            </h3>
            <p className="mt-1">
              <strong className="text-foreground">Quality axes</strong> (OpenUncensored,
              Cleus 179-task, Cleus Coding, and GPQA Diamond) evaluate underlying{" "}
              <strong className="text-foreground">model weights</strong>. Hosts serving
              the same checkpoint therefore share a weight-level quality score (for
              example, Experiential and NanoGPT Heabsy both serve DeepSeek V4.1 Flash
              1017 at OU 81.0).{" "}
              <strong className="text-foreground">
                Speed (tok/s), 72h uptime, quantization/precision (FP8, NVFP4, MXFP4),
                concurrency, availability (&quot;On hold&quot;), and retention policies
              </strong>{" "}
              are measured <strong className="text-foreground">per route</strong>.
              Lower-precision serving (such as NVFP4 or mixed FP8/NVFP4 routing on
              NanoGPT Pro GLM 5.3 Flash) can slightly diverge from FP8 reference weights.
            </p>
          </section>

          <section className="rounded-md border border-border/70 bg-background/50 p-3">
            <h3 className="font-semibold text-foreground">
              2. Vendor-Operated Benchmark Disclosure
            </h3>
            <p className="mt-1">
              All three primary hosted-API telemetry sources are{" "}
              <strong className="text-foreground">vendor-operated</strong>:{" "}
              <strong className="text-foreground">OpenUncensored</strong> (operated by
              Experiential Labs / dealignai),{" "}
              <strong className="text-foreground">Cleus</strong> (operated by Cleus AI),
              and <strong className="text-foreground">RedRouter</strong> (operated by
              RedRouter). Because no single neutral body continuously polls every hosted
              uncensored endpoint, this explorer surfaces all three side-by-side: switch
              quality axes in one click (OU, Cleus, Cleus Code, GPQA), toggle{" "}
              <strong className="text-foreground">Verified speed only</strong> vs.{" "}
              <strong className="text-foreground">Trust self-reported tok/s</strong>,
              and adjust the 4-axis priority weights freely (default Balanced profile is
              30% Quality / 25% Speed / 20% Concurrency / 25% Cost).
            </p>
          </section>

          <section className="rounded-md border border-border/70 bg-background/50 p-3">
            <h3 className="font-semibold text-foreground">
              3. Why UGI Leaderboard Is Referenced, Not Plotted as an Axis
            </h3>
            <p className="mt-1">
              The volunteer-run{" "}
              <a
                href="https://huggingface.co/spaces/DontPlanToEnd/UGI-Leaderboard"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-primary hover:underline"
              >
                UGI Leaderboard
                <ExternalLink className="h-2.5 w-2.5" />
              </a>{" "}
              is a valuable independent reference for local/open uncensored weights, but
              it uses a private question set and does not cover most live hosted API
              abliterated routes (such as DeepSeek V4.1 Flash 1017 FP8, GLM 5.3 Flash,
              Kimi K3.1 Pro, and HY4). Rather than interpolating or mixing incompatible
              coverage onto a numeric axis, we cite UGI for context and plot only
              metrics with verifiable hosted-family coverage.
            </p>
          </section>

          <section className="rounded-md border border-border/70 bg-background/50 p-3">
            <h3 className="font-semibold text-foreground">
              4. Availability, Retention &amp; Reasoning Multiplier Math
            </h3>
            <p className="mt-1">
              Routes marked <strong className="text-foreground">On hold</strong> (such
              as Lyber HY4 Flash as of Dec 1, 2026) or{" "}
              <strong className="text-foreground">Failing</strong> (0% 72h RedRouter
              success) are hidden by default and excluded from dominating active 2D/4D
              Pareto routes even when shown. Experiential Labs retains prompts on
              default PAYG and requires the $20/mo Pro plan or dedicated ZDR routes for
              Zero Data Retention. The Reasoning Multiplier (1.0x–6.0x) scales billed
              output tokens per visible output token while preserving flat input-cap
              subscription mechanics.
            </p>
          </section>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-[11px]">
            <span className="font-medium text-foreground">Sources:</span>
            {DATASET_METADATA.sourcesSummary.map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 text-primary hover:underline"
              >
                {s.label}
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
