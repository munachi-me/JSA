import type { DocPage } from "./types";

export const REPORTING_DOCS: readonly DocPage[] = [
  {
    slug: "reports",
    group: "Workspace",
    title: "Reports",
    summary: "Bring calculated results into one responsive report.",
    sections: [
      {
        heading: "Report components",
        body: ["Reports can contain charts, data tables, KPIs, filter controls, text blocks and saved insights. Components are arranged on a 12-column responsive grid."],
      },
      {
        heading: "Editing",
        body: ["Use edit mode to move, resize, rename, duplicate or remove widgets. Filters are bound to the dataset and update the components that depend on them."],
      },
      {
        heading: "Export",
        body: ["A report can be exported as a portable JSON bundle, as a standalone HTML snapshot, or printed. The HTML export embeds the data required to render the report, so treat it as data-bearing content."],
      },
    ],
  },
  {
    slug: "exports",
    group: "Workspace",
    title: "Exports and sharing",
    summary: "Choose the right output and understand what it contains.",
    sections: [
      {
        heading: "Dataset exports",
        body: ["The global export menu writes the cleaned dataset or the original import as CSV or JSON. CSV is useful for spreadsheets; JSON preserves row objects for re-import."],
      },
      {
        heading: "Report exports",
        body: ["Report JSON contains the report definition and the chart, analysis and KPI definitions needed to re-import it. Standalone HTML embeds the data needed to render the report and can be opened without JSA."],
        callout: { tone: "warning", title: "Data-sharing reminder", body: "A standalone HTML report can contain the underlying dataset. Share it only with people who are authorized to see that data." },
      },
      {
        heading: "Printing",
        body: ["Use the print action for a paper or PDF copy. Preview the output and check page breaks, chart sizes and labels before sharing."],
      },
    ],
  },
  {
    slug: "troubleshooting",
    group: "Reference",
    title: "Troubleshooting",
    summary: "Common import, analysis, storage and responsive-layout issues.",
    sections: [
      {
        heading: "A file will not import",
        body: ["Confirm that the file is CSV, TSV or JSON, is not empty, and is under 25 MB. Try the sample dataset to separate a file-specific problem from a workspace problem."],
      },
      {
        heading: "A result looks unexpected",
        body: ["Check column types, missing values, filters, grouping fields and the selected aggregation. Re-run the operation on a small known dataset before relying on the result."],
      },
      {
        heading: "The browser cannot save",
        body: ["JSA stores work in IndexedDB. Private browsing, blocked storage or a full disk can prevent writes. Export important datasets before clearing browser data. The workspace shows a storage banner when a write fails."],
      },
      {
        heading: "A report overflows on mobile",
        body: ["Report widgets collapse to the available width on small screens. If content still overflows, check for a very wide table or a custom text block and report the browser, viewport size and steps to reproduce."],
      },
    ],
  },
];
