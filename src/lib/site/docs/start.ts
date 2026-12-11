import type { DocPage } from "./types";

export const START_DOCS: readonly DocPage[] = [
  {
    slug: "introduction",
    group: "Start here",
    title: "Introduction",
    summary: "What JSA is, how the platform is organized, and where the analytics engine ends and the workspace begins.",
    sections: [
      {
        heading: "One platform, two surfaces",
        body: [
          "JSA is one Next.js application with two connected surfaces. The public website explains the product, documents the workflow and links into the workspace. The workspace under /app is the local-first analytics application.",
          "There is no separate website deployment, subdomain or iframe. Both surfaces share the same design tokens, components, typography and theme provider.",
        ],
      },
      {
        heading: "What the workspace does",
        body: [
          "JSA imports tabular data, applies a reproducible cleaning pipeline, profiles columns, runs grouped analysis and correlations, defines reusable KPIs, builds charts, reviews rule-based insights, and assembles reports.",
          "The original import is preserved. Every transformation is a visible step in the pipeline, and every chart is built from calculated data.",
        ],
      },
      {
        heading: "Numiq and Numviz",
        body: [
          "Numiq (@munachi-me/numiq) is the analytical foundation: parsing, dataset construction, descriptive profiles, aggregation, correlation, outlier detection, period helpers and export.",
          "Numviz (@munachi-me/numviz) is the visualization foundation: charts, data tables and metric cards. Numviz is browser-oriented and is loaded in Client Components.",
          "JSA keeps the integration in src/lib/analytics/numiq.ts and src/lib/analytics/numvizConfig.ts rather than spreading package internals through feature components.",
        ],
      },
      {
        heading: "No account, no upload",
        body: [
          "JSA is local-first. Datasets, pipelines, analyses, charts and reports are stored in IndexedDB in the current browser profile. There is no JSA backend API and no file upload endpoint.",
          "Authentication routes are intentionally absent because the current product has no accounts. Opening /app goes directly to the workspace.",
        ],
      },
    ],
  },
  {
    slug: "quick-start",
    group: "Start here",
    title: "Quick start",
    summary: "Go from a dataset to a calculated chart and a report in a few focused steps.",
    sections: [
      {
        heading: "1. Open the workspace",
        body: ["Open /app. No sign-in is required. If this is your first visit, import a CSV, TSV or JSON file or load the bundled sample sales dataset."],
      },
      {
        heading: "2. Inspect the dataset",
        body: ["The dataset explorer shows row counts, column types, missing values and preview rows. Check that dates, numbers and categories were inferred correctly before cleaning."],
      },
      {
        heading: "3. Prepare the data",
        body: ["Add pipeline steps on the Clean data page. Each step is visible and replayable, and the original import remains available for comparison and export."],
      },
      {
        heading: "4. Analyse and visualise",
        body: ["Use the Analysis page for profiles, grouped summaries, correlations and KPIs. Save a chart from the Visualizations workspace when the result is ready to present."],
      },
      {
        heading: "5. Assemble and export",
        body: ["Bring charts, tables, KPIs, filters and saved insights into a report on the Reports page. Export the report as JSON or standalone HTML, or print it."],
        code: {
          title: "The core workflow",
          language: "text",
          content: "Import → Prepare → Analyse → Visualise → Report → Export",
        },
      },
    ],
  },
];
