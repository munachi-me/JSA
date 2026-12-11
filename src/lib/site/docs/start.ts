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
    slug: "concepts",
    group: "Start here",
    title: "Core concepts",
    summary: "The objects JSA creates, how they relate, and which one to edit when a result changes.",
    sections: [
      {
        heading: "Dataset",
        body: [
          "A dataset is the imported table plus its column metadata, cleaning pipeline, saved analyses, KPIs, charts, insights and reports. Importing a file creates a new dataset. Opening the sample data also creates a dataset.",
          "The original import is kept as the source of truth. Cleaning runs on a copy, so the original rows and column types remain available for comparison and export.",
        ],
      },
      {
        heading: "Pipeline step",
        body: [
          "A pipeline step is one named transformation, such as Filter rows, Trim whitespace or Change column type. Steps run from top to bottom and record how many rows existed before and after each step.",
          "The active dataset is the original import after the current pipeline. Reordering or removing a step recalculates every analysis, chart and report that depends on the dataset.",
        ],
      },
      {
        heading: "Analysis and result",
        body: [
          "An analysis is a reusable definition: dimensions, measures, filters, sort order and an optional limit. A result is the table produced when that definition runs against the current dataset.",
          "Saving an analysis keeps the definition, not a frozen copy of the numbers. That is why a saved result can change after the pipeline changes.",
        ],
      },
      {
        heading: "KPI",
        body: [
          "A KPI is one aggregate or a ratio of two aggregates, each with its own filters. It can include a format, currency, precision, target and target direction.",
          "KPIs are reusable references. A chart, report or insight can point to the same KPI definition instead of duplicating the calculation.",
        ],
      },
      {
        heading: "Visualization",
        body: [
          "A visualization is a saved chart specification. It selects a data source, chart type, categories, measure and presentation options. Numviz renders the preview and the report output from that specification.",
          "A visualization stores the specification, not a screenshot. The preview is recalculated from the current dataset and the saved analysis.",
        ],
      },
      {
        heading: "Insight",
        body: [
          "An insight is a rule-based observation produced from the current dataset and analysis results. It has a title, detail, severity and status.",
          "Insights are starting points for review, not proof. Open the underlying chart or analysis before treating an observation as a conclusion.",
        ],
      },
      {
        heading: "Report",
        body: [
          "A report is a layout of references to charts, KPIs, filters, text blocks and insights. It is the presentation layer, not a second analytical engine.",
          "Reports stay live: changing a saved chart or KPI updates the report the next time it renders. Exporting a report produces a portable bundle or a standalone HTML file.",
        ],
      },
      {
        heading: "Storage and export",
        body: [
          "The workspace is stored in IndexedDB in the current browser profile. There is no JSA server-side account or cloud sync.",
          "A dataset export contains data. A report bundle contains report definitions and referenced definitions. A standalone HTML report can contain the underlying data, so treat it as a data-sharing action.",
        ],
        callout: {
          tone: "warning",
          title: "Know what leaves the browser",
          body: "Dataset CSV, report bundles and standalone HTML files are copies. Check who is authorized to see the data before sharing any export.",
        },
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
