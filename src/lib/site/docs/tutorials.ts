import type { DocPage } from "./types";

export const TUTORIAL_DOCS: readonly DocPage[] = [
  {
    slug: "tutorial-first-analysis",
    group: "Tutorials",
    title: "Your first analysis",
    summary: "Load the sample sales data, profile a column, compare regions, and save a calculated result.",
    sections: [
      {
        heading: "What you will do",
        body: [
          "In this tutorial you will load the bundled 50-row sample sales dataset, confirm column types, compare revenue by region, and save the analysis for reuse. Every step happens in the workspace. No account, upload or external service is required.",
        ],
      },
      {
        heading: "1. Load the sample data",
        body: [
          "Open /app and choose Try the sample data. JSA loads a sample with order_id, date, product, category, region, quantity and revenue. The original import stays separate from any cleaning you add later.",
        ],
        callout: {
          tone: "info",
          title: "No file needed",
          body: "The sample is bundled with JSA. It is safe to experiment with because it stays in this browser profile.",
        },
      },
      {
        heading: "2. Confirm the dataset shape",
        body: [
          "Open Datasets. Check Rows, Columns, Quality score and Missing cells. For the sample, date should be a date, quantity and revenue should be numeric, and the descriptive fields should be text.",
          "If a type is wrong, use the Type control in the column profile before analysing. Changing a type after saving an analysis can change the meaning of the saved result.",
        ],
        code: {
          title: "Where to look",
          language: "text",
          content: "Workspace → Datasets → column profile → Type",
        },
      },
      {
        heading: "3. Profile a numeric column",
        body: [
          "Open Analysis and choose the Column profile tab. Select revenue. Review count, missing, distinct, mean, median, minimum, maximum, quartiles and standard deviation.",
          "Use the distribution chart to check for skew and outliers. A mean far above the median usually means a small number of large orders are pulling the average up.",
        ],
      },
      {
        heading: "4. Compare regions",
        body: [
          "Scroll to Build a reusable summary. Add region as a dimension, add a measure with Sum of revenue, set Sort by to the revenue measure, and choose Descending.",
          "Run the analysis. The result reports how many rows were used out of the total available. Confirm those counts before interpreting the ranking.",
        ],
      },
      {
        heading: "5. Save and reuse",
        body: [
          "Give the analysis a name such as Revenue by region and save it. Saved analyses keep their definition so the same dimensions, measures and filters can be loaded later.",
          "Use the saved result as evidence for a chart or report instead of retyping the calculation into a title.",
        ],
        callout: {
          tone: "warning",
          title: "Check the denominator",
          body: "A grouped total is only comparable when the filters and row counts are the same across groups. Read the rows-used count shown with the result.",
        },
      },
      {
        heading: "What to check",
        body: [
          "The row count in the result matches the rows you expect after cleaning.",
          "The measure is Sum for revenue, not Count, unless you intentionally want order counts.",
          "The sort direction and Top N setting do not hide groups you need to explain.",
        ],
      },
      {
        heading: "Next",
        body: [
          "Continue with Build a trustworthy chart to turn the saved summary into a Numviz chart, or read Verify a result for a review checklist.",
        ],
      },
    ],
  },
  {
    slug: "tutorial-cleaning-pipeline",
    group: "Tutorials",
    title: "Build a cleaning pipeline",
    summary: "Turn a messy import into a reproducible preparation pipeline without losing the original data.",
    sections: [
      {
        heading: "Why a pipeline",
        body: [
          "Cleaning is a list of steps applied in order to a copy of the imported data. The original import is preserved, every step records rows before and after, and steps can be reordered or removed. This makes the result reproducible and auditable.",
        ],
      },
      {
        heading: "1. Start from the import",
        body: [
          "Open Clean data. The Imported rows card is the original row count. The Current rows card is the result after the pipeline. A difference means a step changed the row count.",
          "Check the dataset explorer first so you know which columns are numeric, dates, text or identifiers.",
        ],
      },
      {
        heading: "2. Decide what to do with missing values",
        body: [
          "Choose Remove rows with missing values or Fill missing values. Make the choice per column rather than applying one rule to the whole file.",
          "Removing rows is simple but can bias a result when missingness is concentrated in one group. Filling with a constant or a measure should be stated in the report.",
        ],
      },
      {
        heading: "3. Standardise text",
        body: [
          "Use Trim whitespace for leading and trailing spaces, Normalize whitespace for repeated internal spaces, and Change text case when categories differ only by case.",
          "These steps prevent North, north and  North  from becoming three separate groups in a report.",
        ],
      },
      {
        heading: "4. Fix types before calculating",
        body: [
          "Use Change column type when a number or date was inferred as text. Use Convert text markers to missing values before filling so placeholders such as N/A, null or - are treated consistently.",
          "Use Change column type deliberately. A text column changed to a number may turn invalid values into missing values, which changes every later count.",
        ],
      },
      {
        heading: "5. Filter with a reason",
        body: [
          "Use Filter rows when the analysis has a defined population, such as excluding cancelled orders or test records. Keep the filter visible in the pipeline and mention it in the report.",
          "Do not filter only to make a result look better. A filter is part of the definition of the population.",
        ],
      },
      {
        heading: "6. Validate the pipeline",
        body: [
          "Use the eye button on a step to inspect the snapshot after that step. Compare rows and columns, then reorder or remove steps if a transformation was applied in the wrong order.",
          "Reset pipeline returns to the original import without deleting the dataset.",
        ],
      },
      {
        heading: "Common mistakes",
        body: [
          "Removing rows before checking why values are missing.",
          "Changing a type after a calculation has already been saved.",
          "Using Replace text without checking the match mode and the affected count.",
          "Leaving a filter in the pipeline but describing the result as the full dataset.",
        ],
      },
      {
        heading: "Next",
        body: [
          "Open Analysis and confirm that the cleaned row count is the denominator used by your summary. Then read Build a trustworthy chart before saving a visualization.",
        ],
      },
    ],
  },
  {
    slug: "tutorial-chart",
    group: "Tutorials",
    title: "Build a trustworthy chart",
    summary: "Choose the right chart type, configure a saved calculation, and verify the Numviz preview before sharing.",
    sections: [
      {
        heading: "Start with the question",
        body: [
          "Choose the question before the chart type. Which region contributes the most revenue? is a ranked category question. How does revenue change over time? is a time-series question. Is quantity related to revenue? is a relationship question.",
          "The chart type should make the comparison obvious without exaggerating it.",
        ],
      },
      {
        heading: "1. Save the calculation first",
        body: [
          "Build the summary on Analysis or define the KPI first. A chart should present a saved calculation, not a separate number typed into a title.",
          "For revenue by region, save a grouped analysis with region as the dimension and Sum of revenue as the measure.",
        ],
      },
      {
        heading: "2. Open the chart builder",
        body: [
          "Go to Visualizations and choose Build a chart. The builder shows starting points based on column types. Load one or configure the chart manually.",
        ],
        code: {
          title: "Where to look",
          language: "text",
          content: "Workspace → Visualizations → Build a chart → Chart settings",
        },
      },
      {
        heading: "3. Choose a chart type",
        body: [
          "Use Bar chart for ranked categories, Horizontal bar chart for long labels, Line chart for ordered time, Stacked bar chart for composition with a split field, and Grouped bar chart for side-by-side comparison.",
          "Use Scatter plot for two numeric measures, Histogram for one numeric distribution, Table for exact values, and KPI card for one saved metric.",
        ],
      },
      {
        heading: "4. Configure the data",
        body: [
          "Choose the data source, categories, measure and optional split. For revenue by region, use region as Categories, Sum of revenue as Measure, and leave Split by empty.",
          "For revenue by month, group the date field by month and use a line chart. Check that the date grain matches the question.",
        ],
      },
      {
        heading: "5. Check the preview",
        body: [
          "The Numviz preview updates as settings change. Check axis titles, units, legend, sorting and Top N.",
          "A truncated Top N chart is a ranking of the largest groups, not the whole dataset. State that in the title or description.",
        ],
        callout: {
          tone: "warning",
          title: "Do not hide the denominator",
          body: "A percentage chart needs a stated base. A filtered chart needs the filter stated in the title or description.",
        },
      },
      {
        heading: "6. Save and reuse",
        body: [
          "Give the chart a clear title and description, then save it. Saved charts are references used by reports.",
          "If the underlying dataset changes, reopen the chart and confirm the preview still answers the intended question.",
        ],
      },
      {
        heading: "Next",
        body: [
          "Add the saved chart to a report, or compare related views in the chart library. Read Assemble a report for the next step.",
        ],
      },
    ],
  },
  {
    slug: "tutorial-report",
    group: "Tutorials",
    title: "Assemble a report",
    summary: "Combine saved charts, KPIs, filters and explanatory text into a report that can be exported or printed.",
    sections: [
      {
        heading: "What a report is",
        body: [
          "A report is a saved layout of references to charts, KPIs, filters, text blocks and insights. Components stay live: they recalculate from the current dataset. A report is not a static screenshot.",
        ],
      },
      {
        heading: "1. Create the report",
        body: [
          "Open Reports and choose New report. Give it a title that states the decision or question, not just the dataset name.",
          "A useful title is specific enough that a reader knows what the report is meant to answer before reading the charts.",
        ],
      },
      {
        heading: "2. Add saved components",
        body: [
          "Choose Add component and select Chart, KPI, Filter, Insight or Text. Only saved charts and KPIs can be referenced, so create those first.",
          "A text block is the place to state the question, the population and any caveat. It is part of the analysis, not decoration.",
        ],
      },
      {
        heading: "3. Add filters",
        body: [
          "Add a filter component for a category, numeric range or date range. Filters apply to the report view and update the components that depend on that column.",
          "Check the Rows in view card after changing a filter. A filter that removes most rows can make a chart technically correct but practically misleading.",
        ],
      },
      {
        heading: "4. Arrange the layout",
        body: [
          "Use Edit layout to move and resize components. Keep the most important KPI or chart first, group related views, and avoid more than one competing primary message.",
          "Use Compact layout to remove gaps after rearranging components.",
        ],
      },
      {
        heading: "5. Export and share",
        body: [
          "Export downloads a JSON bundle containing the report and referenced charts, analyses and KPIs. HTML downloads a standalone report. Print uses the browser print dialog for PDF output.",
        ],
        callout: {
          tone: "warning",
          title: "HTML can contain data",
          body: "A standalone HTML report can include the underlying dataset. Share it only with people authorized to see that data.",
        },
      },
      {
        heading: "6. Review before sharing",
        body: [
          "The report title states the question or decision.",
          "Every chart has a title, unit and stated filter.",
          "KPI targets and directions match the definitions.",
          "Text blocks explain exclusions and caveats.",
          "The row count is the expected cleaned population.",
        ],
      },
      {
        heading: "Next",
        body: [
          "Use Import to load a JSON report bundle into another browser profile, or read Exports and sharing for the full export boundary.",
        ],
      },
    ],
  },
  {
    slug: "tutorial-verify-results",
    group: "Tutorials",
    title: "Verify a result",
    summary: "A practical review checklist for tracing a JSA calculation from the import to the final chart.",
    sections: [
      {
        heading: "Why verification matters",
        body: [
          "A polished chart is not evidence. Verify the calculation before you present it. JSA keeps the original import, the pipeline, saved analyses and the rows-used count so the result can be traced.",
        ],
      },
      {
        heading: "1. Reproduce the population",
        body: [
          "Open Clean data and confirm the current row count. Then open the analysis and compare its rows used and rows total.",
          "If they differ, inspect filters and missing-value steps. The denominator should match the population described in the report.",
        ],
      },
      {
        heading: "2. Check the measure",
        body: [
          "Confirm the operation: Count rows, Count non-missing, Sum, Average, Minimum, Maximum or Median. A sum of revenue and a count of orders answer different questions.",
          "Check the selected column and any denominator in a KPI. A ratio should state both its numerator and its denominator.",
        ],
      },
      {
        heading: "3. Check the grouping",
        body: [
          "Confirm every dimension, date grain and split field. A monthly chart grouped by order date is not the same as a monthly chart grouped by ship date.",
          "Check whether Top N hides groups. If it does, the result is a ranking of the largest groups, not the complete distribution.",
        ],
      },
      {
        heading: "4. Check the arithmetic",
        body: [
          "For a small group, calculate the value independently from the preview rows or a CSV export. Compare the count, sum or average.",
          "Rounding should happen at presentation, not by changing the underlying values. Check the KPI precision and currency settings as well.",
        ],
      },
      {
        heading: "5. Check the visualization",
        body: [
          "Match the chart to the calculation. The chart's category count should match the result rows, and the axis labels should name the measure and unit.",
          "A bar chart of averages is not a bar chart of totals. A stacked chart of counts is not a stacked chart of percentages.",
        ],
      },
      {
        heading: "6. Record the caveat",
        body: [
          "Write down the filter, excluded rows, missing-value treatment and any small group sizes. Put the caveat in the report text so the result is not read as broader than it is.",
        ],
        callout: {
          tone: "info",
          title: "Fast review checklist",
          body: "Population → measure → grouping → arithmetic → visual → caveat.",
        },
      },
      {
        heading: "Next",
        body: [
          "Return to the report and add or update the text block that explains the review. Read Troubleshooting if a count or chart does not match the expected result.",
        ],
      },
    ],
  },
];
