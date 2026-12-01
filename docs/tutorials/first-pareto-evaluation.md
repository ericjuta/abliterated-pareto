# Tutorial: Your First Pareto Evaluation

Welcome to the Abliterated LLM Pareto Explorer. In this guided lesson, we will walk through your first end-to-end evaluation together: launching the app locally, exploring the default frontier, simulating a reasoning-heavy workload, comparing routes side by side, and exporting your first CSV snapshot.

You do not need prior experience with the codebase or the scoring engine. Follow each step in order and observe how the chart and inspector respond.

## What you need before starting

- Node.js 20.19+ or 22.12+ installed (`node -v`)
- `npm` and a local copy of this repository

## 1. Start the explorer on your machine

Open a terminal in the repository root, install the project dependencies, and start the local development server:

```bash
npm ci
npm run dev
```

Wait until the terminal prints that the server is listening on port `5000`, then open `http://localhost:5000` in your browser.

You will see the dark-themed **Abliterated LLM Pareto Explorer** workspace. Take a moment to get your bearings: the scatter plot occupies the left panel, the **Balanced Pareto** preset is active in the top bar, and the **Route Inspector** below the plot already highlights **Experiential Labs** (`DeepSeek V4.1 Flash 1017 FP8`).

## 2. Explore the default frontier

Look at the summary strip across the top of the chart. Out of the 24 routes in the dataset, the 13 `clean` routes are plotted immediately.

Click the cyan ring marker for **NanoGPT Pro** (`GLM 5.3 Flash`) on the scatter plot.

Watch the **Route Inspector** panel update. You will see NanoGPT Pro's subscription terms (`$12/mo` flat cap for `60M` input tokens/week), measured throughput, concurrency ceiling, and route notes.

## 3. Switch the vertical axis to coding quality

Now let us see how the frontier changes when we prioritize coding performance. In the toolbar above the scatter plot, click **Cleus Code** in the quick quality switcher (`OU` | `Cleus` | `Cleus Code` | `GPQA`).

Notice how the vertical axis relabels to **Cleus Coding (98 Hidden Tests %)**, the frontier curve redraws immediately, and the top summary strip updates to reflect the new leading routes.

## 4. Test a reasoning-heavy monthly workload

Next, let us switch from per-million-token pricing to a simulated monthly bill and turn on reasoning-token overhead:

1. Click **Monthly Sim** next to **$/1M Blended** in the chart toolbar.
2. In the **Workload Cost Simulator** panel on the right, drag **Daily Input Tokens** to `8M/day (240M/mo)`.
3. Leave **Output / Input Ratio** at `25% (60M out/mo)`.
4. Drag **Reasoning Multiplier** from `1.0x (off)` to `3.0x (180M out)` and keep **All routes** selected.

Observe the horizontal axis change to **Simulated Monthly Cost ($/mo)**. As billed output triples, pay-as-you-go markers slide to the right while **NanoGPT Pro** stays anchored at `$12/mo`.

## 5. Compare four routes side by side

Scroll down to the ranked table below the scatter plot. Find **Abliteration.ai** (`GLM 5.3`) and click its compare button in the first column.

Notice that the **Pinned Comparison Strip** above the table now displays four routes side by side: the three routes pinned by default plus **Abliteration.ai**. You can now scan their quality scores, speed, concurrency, and monthly cost on one screen.

## 6. Save your evaluation as a CSV

Finally, click **Export CSV** in the top header bar.

Your browser saves `abliterated-pareto-2026-12-01.csv`. Open it in a spreadsheet or text editor and confirm that it contains the ranked routes for your `8M/day`, `3.0x` workload along with their simulated monthly cost and Pareto flags.

## Where to go from here

You have now completed your first evaluation workflow in the explorer.

- Read [Pareto Frontier Dominance and Normalization](../explanation/pareto-frontier-and-normalization.md) to learn why the 2D and 4D frontiers differ.
- Follow [How to Simulate Workloads and Reasoning Costs](../how-to/simulate-workload-and-reasoning-costs.md) when you are ready to apply ZDR, Anthropic API, or custom concurrency filters.
- Consult the [CSV Export, UI Controls, and Runtime Reference](../reference/csv-export-and-ui-controls.md) whenever you need to look up a column name or control default.
