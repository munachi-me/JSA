import type { DocPage } from "./types";

export const PLATFORM_DOCS: readonly DocPage[] = [
  {
    slug: "architecture",
    group: "Reference",
    title: "Architecture",
    summary: "How the public site, the /app workspace, Numiq and Numviz fit together.",
    sections: [
      {
        heading: "One Next.js application",
        body: [
          "The repository is one Next.js App Router project. The public pages live in a site route group with a marketing header and footer. The workspace lives under /app with its own application shell and providers.",
          "The root layout owns fonts, metadata, the theme bootstrap script and the theme provider. The app layout adds the workspace, dialog and toast providers so public pages do not load IndexedDB or workspace state.",
        ],
      },
      {
        heading: "Server and Client Components",
        body: ["Public pages and metadata are Server Components by default. Interactive public components, such as the site navigation and docs search, are Client Components. Workspace features are Client Components because they use IndexedDB, browser APIs and Numviz."],
      },
      {
        heading: "Data flow",
        body: [
          "A file is parsed by Numiq, converted into a JSA dataset, and stored with its pipeline in IndexedDB. The workspace derives a cleaned dataset by replaying the pipeline. Analysis functions call the Numiq integration layer; chart data is converted into a Numviz configuration and rendered by ChartView.",
          "No dataset is sent to the Next.js server. Dynamic /app URLs are shells; the browser resolves the dataset identifier from local storage.",
        ],
      },
    ],
  },
  {
    slug: "numiq-numviz",
    group: "Reference",
    title: "Numiq and Numviz",
    summary: "Package responsibilities, actual imports and where to extend JSA without duplicating the engines.",
    sections: [
      {
        heading: "Numiq — analytical engine",
        body: [
          "Numiq provides parsing, dataset construction, typed profiles, descriptive helpers, aggregation, Pearson correlation, t-distribution p-values, outlier detection, period labels and CSV/object export.",
          "JSA imports Numiq only in src/lib/analytics/numiq.ts. Feature components call JSA functions such as describeColumn, aggregate, runAnalysis, computeKpi, correlation and periodKeys.",
        ],
        code: {
          title: "Numiq imports used by JSA",
          language: "ts",
          content: 'import {\n  createDataset,\n  parseDelimited,\n  parseJSON,\n  pearsonCorrelation,\n  tCdf,\n  detectOutliers,\n  toCSV,\n  toObjects,\n} from "@munachi-me/numiq";',
        },
      },
      {
        heading: "Numviz — visualization engine",
        body: [
          "Numviz provides the Chart component, DataTable and Metric. JSA imports the React Chart in src/components/charts/ChartView.tsx and the table and metric wrappers in DataTableView and KpiCard.",
          "Numviz is browser-oriented. Keep its React imports in Client Components. The report HTML exporter is also a Client Component because it uses the Numviz factories.",
        ],
        code: {
          title: "Numviz imports used by JSA",
          language: "tsx",
          content: 'import { Chart } from "@munachi-me/numviz/react";\nimport { DataTable } from "@munachi-me/numviz/react";\nimport { Metric } from "@munachi-me/numviz/react";',
        },
      },
      {
        heading: "Extension rules",
        body: [
          "Do not fork either package or copy its source into JSA. Do not add a second analytical or visualization engine. If a capability is missing, add a thin adapter in the integration layer or document the limitation.",
          "JSA-specific concepts such as cleaning steps, chart specifications and report layout belong in src/lib/engine. Statistical work belongs in Numiq; rendering belongs in Numviz.",
        ],
      },
    ],
  },
];
