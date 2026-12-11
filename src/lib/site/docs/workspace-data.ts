import type { DocPage } from "./types";

export const DATA_DOCS: readonly DocPage[] = [
  {
    slug: "importing-data",
    group: "Workspace",
    title: "Importing data",
    summary: "Supported formats, limits and what to check after an import.",
    sections: [
      {
        heading: "Supported formats",
        body: [
          "JSA accepts CSV, TSV and JSON files up to 25 MB. CSV and TSV files use the first row as column headers. JSON files should contain an array of objects whose keys become columns.",
          "The sample sales dataset is available from the workspace home page and is useful for learning the workflow without preparing a file.",
        ],
      },
      {
        heading: "What to check",
        body: ["Review the row count, column names, inferred types, missing values and import warnings. A column that looks numeric may contain invalid text, and a date column may need an explicit type override."],
      },
      {
        heading: "Privacy",
        body: ["The file is read in the browser and stored in IndexedDB. It is not uploaded to a JSA server. Export a copy if you need a portable backup before clearing browser storage."],
      },
    ],
  },
  {
    slug: "data-preparation",
    group: "Workspace",
    title: "Data preparation",
    summary: "Build a visible pipeline and keep the original import intact.",
    sections: [
      {
        heading: "Pipeline steps",
        body: [
          "The cleaning pipeline supports filtering rows, handling missing values, removing duplicates, trimming and replacing text, converting types, calculating columns, extracting dates, flagging outliers, sorting, conditional columns, splitting and combining columns, renaming, reordering and deleting columns.",
          "Steps can be reordered, removed or cleared. The pipeline is replayed against the original dataset, so a change early in the pipeline is reflected everywhere downstream.",
        ],
      },
      {
        heading: "Validate each change",
        body: ["After a transformation, inspect the resulting row count and preview. Pay particular attention to filters, formulas and conditions that may match no rows or more rows than intended."],
      },
      {
        heading: "Original versus cleaned",
        body: ["The global export menu can export either the current cleaned dataset or the untouched original import. Use the original when you need to verify a transformation or restart the pipeline."],
      },
    ],
  },
];
