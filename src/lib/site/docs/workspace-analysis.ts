import type { DocPage } from "./types";

export const ANALYSIS_DOCS: readonly DocPage[] = [
  {
    slug: "analysis",
    group: "Workspace",
    title: "Analysis",
    summary: "Profiles, grouped summaries, correlations and KPIs powered by Numiq.",
    sections: [
      {
        heading: "Column profiles",
        body: ["Profiles report count, missing values, distinct values and distribution. Numeric profiles include sum, mean, median, min, max and standard deviation through Numiq."],
      },
      {
        heading: "Grouped analysis",
        body: ["Choose one or more dimensions and a measure, then apply an aggregation such as count, sum, mean, median, min, max or distinct. Sort and limit the result to focus on the groups that matter."],
      },
      {
        heading: "Correlation",
        body: ["Numeric columns can be compared with Pearson correlation. JSA also reports a two-tailed p-value using Numiq's t-distribution helper. Correlation is not causation; check the sample size and the shape of the data."],
      },
      {
        heading: "KPIs",
        body: ["A KPI combines a numerator and denominator with an aggregation, format, precision and optional currency. Saved KPIs can be placed on reports and exported with a report bundle."],
      },
    ],
  },
  {
    slug: "visualizations",
    group: "Workspace",
    title: "Visualizations",
    summary: "Build charts from calculated results with Numviz.",
    sections: [
      {
        heading: "Supported charts",
        body: ["JSA supports bar, grouped bar, stacked bar, horizontal bar, line, area, pie, doughnut, scatter and histogram charts, plus sortable and searchable data tables."],
      },
      {
        heading: "Chart builder",
        body: ["The chart builder maps a dataset dimension and measure to a saved chart specification. Charts can use analysis results or direct column aggregations, and the same chart specification can be reused on a report."],
      },
      {
        heading: "Numviz boundary",
        body: ["Numviz renders the chart. JSA's src/lib/analytics/numvizConfig.ts converts a JSA chart specification and calculated chart data into a Numviz ChartConfig. Feature components do not depend on Numviz internals."],
        code: {
          title: "Numviz React import",
          language: "tsx",
          content: 'import { Chart } from "@munachi-me/numviz/react";\n\n<Chart {...config} />',
        },
      },
    ],
  },
];
