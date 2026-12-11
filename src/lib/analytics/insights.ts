import { isNumericType } from "../engine/dataTypes";
import type { ChartSpec, Dataset, Insight, InsightOptions, InsightReport, WorkspaceDataset } from "../engine/types";
import { describeColumn, toNumiqDataset, aggregate } from "./numiq";

export const DEFAULT_INSIGHT_OPTIONS: Required<Omit<InsightOptions, "measureOps">> = {
  minGroupSize: 5,
  maxCategories: 30,
  maxDims: 5,
  maxMeasures: 6,
  alpha: 0.05,
  perRuleCap: 5,
  totalCap: 40,
  missingThreshold: 0.05,
};

const INTENSIVE = /price|rate|ratio|pct|percent|score|age|avg|average|margin|discount|temperature|tenure|rating|per_|_per/i;

export function defaultMeasureOps(dataset: WorkspaceDataset): Record<string, "sum" | "mean"> {
  const result: Record<string, "sum" | "mean"> = {};
  for (const column of dataset.columns) {
    if (isNumericType(column.type)) result[column.id] = INTENSIVE.test(column.name) ? "mean" : "sum";
  }
  return result;
}

const columnIdForName = (dataset: Dataset, name: string): string =>
  dataset.columns.find((column) => column.name === name)?.id ?? "";

const formatLabel = (label: string): string =>
  label.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, (character) => character.toUpperCase());

const evidenceList = (evidence: Readonly<Record<string, unknown>>): Insight["evidence"] =>
  Object.entries(evidence).map(([label, value]) => ({
    label: formatLabel(label),
    value: value !== null && typeof value === "object" ? JSON.stringify(value) : value,
  }));

const severityScore = (severity: string): number =>
  severity === "warning" ? 80 : severity === "notice" ? 60 : 45;

function chartSpecFor(
  dataset: Dataset,
  kind: string,
  evidence: Readonly<Record<string, unknown>>,
  title: string,
): Partial<ChartSpec> | undefined {
  if (kind === "correlation") {
    const left = columnIdForName(dataset, String(evidence.left ?? ""));
    const right = columnIdForName(dataset, String(evidence.right ?? ""));
    if (left && right) return { type: "scatter", title, x: left, y: right };
  }
  if (kind === "trend") {
    const time = columnIdForName(dataset, String(evidence.timeColumn ?? ""));
    const measure = columnIdForName(dataset, String(evidence.measure ?? ""));
    if (time && measure) return { type: "line", title, dimension: time, timeGrain: "month", measures: [{ op: "sum", column: measure, as: "" }] };
  }
  if (kind === "dominance") {
    const column = columnIdForName(dataset, String(evidence.column ?? ""));
    if (column) return { type: "bar", title, dimension: column, measures: [{ op: "count", column: "", as: "" }] };
  }
  if (kind === "outliers") {
    const column = columnIdForName(dataset, String(evidence.column ?? ""));
    if (column) return { type: "histogram", title, column };
  }
  return undefined;
}

function mapNumiqInsight(dataset: Dataset, insight: { readonly kind: string; readonly severity: string; readonly title: string; readonly detail: string; readonly evidence: Readonly<Record<string, unknown>>; readonly columns: readonly string[] }): Insight {
  const kind: Insight["kind"] =
    insight.kind === "correlation" || insight.kind === "trend"
      ? "association"
      : insight.kind === "missing-data" || insight.kind === "outliers"
        ? "quality"
        : "fact";
  const columns = insight.columns.join(", ");
  return {
    id: `numiq:${insight.kind}:${columns}:${insight.title}`,
    rule: insight.kind,
    kind,
    score: severityScore(insight.severity),
    title: insight.title,
    description: insight.detail,
    metric: insight.columns.join(" / "),
    subject: insight.kind.replace("-", " "),
    evidence: evidenceList(insight.evidence),
    calculation: "Computed by Numiq from the current dataset. Every value is derived from the rows shown in the workspace.",
    limitations: [
      "Describes this dataset only; it does not establish cause and effect.",
      "Filtering or cleaning the data can change or remove this finding.",
    ],
    followUp:
      insight.kind === "correlation"
        ? "Open Analysis to inspect the relationship and consider a scatter plot."
        : insight.kind === "trend"
          ? "Open the chart builder to inspect the trend over time."
          : insight.kind === "outliers"
            ? "Inspect the flagged rows before deciding whether they are errors."
            : undefined,
    chartSpec: chartSpecFor(dataset, insight.kind, insight.evidence, insight.title),
  };
}

function topBottomInsights(dataset: WorkspaceDataset, options: Required<Omit<InsightOptions, "measureOps">> & { measureOps: Readonly<Record<string, "sum" | "mean">> }): Insight[] {
  const insights: Insight[] = [];
  const stats = dataset.columns.map((column) => ({ column, stats: describeColumn(dataset, column.id) }));
  const measures = stats
    .filter(({ column, stats }) => isNumericType(column.type) && stats.distinct >= 2)
    .slice(0, options.maxMeasures);
  const dimensions = stats
    .filter(({ column, stats }) => {
      if (!["categorical", "text", "boolean"].includes(column.type)) return false;
      if (stats.distinct < 2 || stats.distinct > options.maxCategories) return false;
      return stats.distinct / Math.max(1, stats.count) <= 0.5;
    })
    .sort((left, right) => left.stats.distinct - right.stats.distinct)
    .slice(0, options.maxDims);

  for (const dimension of dimensions) {
    for (const measure of measures) {
      if (dimension.column.id === measure.column.id) continue;
      const op = options.measureOps[measure.column.id] ?? "sum";
      const result = aggregate(dataset, {
        groupBy: [dimension.column.id],
        measures: [
          { op: op === "sum" ? "sum" : "avg", column: measure.column.id, as: "value" },
          { op: "count", as: "n" },
        ],
      });
      const groups = result.rows
        .map((row) => ({
          key: String(row[dimension.column.id] ?? "(missing)"),
          value: typeof row.value === "number" ? row.value : null,
          rows: typeof row.n === "number" ? row.n : 0,
        }))
        .filter((group) => group.value !== null && group.rows >= options.minGroupSize) as { key: string; value: number; rows: number }[];
      if (groups.length < 2) continue;
      const highest = groups.reduce((best, group) => (group.value > best.value ? group : best), groups[0] as { key: string; value: number; rows: number });
      const lowest = groups.reduce((best, group) => (group.value < best.value ? group : best), groups[0] as { key: string; value: number; rows: number });
      if (highest.value === lowest.value) continue;
      const spread = (highest.value - lowest.value) / Math.max(Math.abs(highest.value), Math.abs(lowest.value));
      const operationWord = op === "sum" ? "total" : "average";
      const title = `${highest.key} has the highest ${operationWord} ${measure.column.name} across ${dimension.column.name}`;
      insights.push({
        id: `topBottom:${dimension.column.id}:${measure.column.id}:${op}`,
        rule: "topBottom",
        kind: "fact",
        score: 25 + 40 * Math.min(1, spread),
        title,
        description: `${highest.key}: ${highest.value.toLocaleString(undefined, { maximumFractionDigits: 3 })} (${highest.rows.toLocaleString()} rows). Lowest is ${lowest.key}: ${lowest.value.toLocaleString(undefined, { maximumFractionDigits: 3 })} (${lowest.rows.toLocaleString()} rows)${lowest.value > 0 && highest.value > 0 ? `, so the highest is ${(highest.value / lowest.value).toFixed(2)}× the lowest` : ""}.`,
        metric: `${operationWord} ${measure.column.name}`,
        subject: `${highest.key} vs ${lowest.key}`,
        evidence: [
          { label: `Highest (${highest.key})`, value: highest.value },
          { label: `Lowest (${lowest.key})`, value: lowest.value },
          { label: "Rows in highest group", value: highest.rows },
          { label: "Rows in lowest group", value: lowest.rows },
          { label: "Groups compared", value: groups.length },
        ],
        calculation: `For each “${dimension.column.name}” group with at least ${options.minGroupSize} rows, Numiq computes the ${operationWord} of “${measure.column.name}”; the largest and smallest are reported.`,
        limitations: [
          op === "sum"
            ? "Totals depend on how many rows each group has, so a larger group can rank higher without performing better per row."
            : "Averages from small groups can swing widely.",
          "Describes this dataset only; it does not test whether the difference is larger than chance.",
        ],
        chartSpec: {
          type: "bar",
          title,
          dimension: dimension.column.id,
          measures: [{ op: op === "sum" ? "sum" : "avg", column: measure.column.id, as: "" }],
        },
      });
    }
  }
  return insights;
}

function qualityInsights(dataset: WorkspaceDataset): Insight[] {
  const profile = toNumiqDataset(dataset).profile();
  const insights: Insight[] = [];
  if (profile.summary.duplicateRows > 0) {
    const duplicateRows = profile.summary.duplicateRows;
    const ratio = dataset.rowCount ? duplicateRows / dataset.rowCount : 0;
    insights.push({
      id: "duplicates",
      rule: "duplicateRows",
      kind: "quality",
      score: 50 + 40 * Math.min(1, ratio * 20),
      title: `${duplicateRows.toLocaleString()} duplicate row${duplicateRows === 1 ? "" : "s"} found`,
      description: `${duplicateRows.toLocaleString()} rows (${(ratio * 100).toFixed(2)}%) match an earlier row in every column, so counts and totals include them twice.`,
      metric: "Rows",
      subject: "Exact duplicates",
      evidence: [
        { label: "Duplicate rows", value: duplicateRows },
        { label: "Total rows", value: dataset.rowCount },
      ],
      calculation: "Numiq compares every column of each row against earlier rows.",
      limitations: ["Identical rows can be legitimate (for example, two identical orders). Check before removing."],
      followUp: "If they are not legitimate, remove them with the duplicate step on the Clean page.",
    });
  }
  if (profile.summary.constantColumns.length) {
    insights.push({
      id: "constant-columns",
      rule: "constantColumns",
      kind: "quality",
      score: 35,
      title: `${profile.summary.constantColumns.length} column${profile.summary.constantColumns.length === 1 ? "" : "s"} never change`,
      description: `${profile.summary.constantColumns.join(", ")} hold the same value in every row, so they cannot distinguish records.`,
      metric: "Columns",
      subject: "Constant columns",
      evidence: [{ label: "Columns", value: profile.summary.constantColumns.length }],
      calculation: "Numiq profiles each column and counts distinct present values.",
      limitations: ["A constant column may still be useful as metadata; it just cannot separate rows."],
    });
  }
  return insights;
}

export function generateInsights(dataset: WorkspaceDataset, options: InsightOptions = {}): InsightReport {
  const resolved = { ...DEFAULT_INSIGHT_OPTIONS, ...options };
  const measureOps = { ...defaultMeasureOps(dataset), ...(options.measureOps ?? {}) };
  const numiqReport = toNumiqDataset(dataset).insights({
    maxInsights: Math.max(resolved.totalCap * 2, 20),
    minGroupSize: resolved.minGroupSize,
    maxCategoryRatio: 0.5,
  });

  const mapped = numiqReport.insights
    .filter((insight) => !["category-extreme", "group-change"].includes(insight.kind))
    .map((insight) => mapNumiqInsight(dataset, insight));

  const candidates = [
    ...mapped,
    ...topBottomInsights(dataset, { ...resolved, measureOps }),
    ...qualityInsights(dataset),
  ];

  const seen = new Set<string>();
  const unique = candidates.filter((insight) => {
    if (seen.has(insight.id)) return false;
    seen.add(insight.id);
    return true;
  });
  unique.sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));

  const perRule = new Map<string, number>();
  const insights: Insight[] = [];
  for (const insight of unique) {
    const count = perRule.get(insight.rule) ?? 0;
    if (count >= resolved.perRuleCap || insights.length >= resolved.totalCap) continue;
    perRule.set(insight.rule, count + 1);
    insights.push(insight);
  }

  return {
    insights,
    skipped: numiqReport.skipped.map((skipped) => `${skipped.kind}: ${skipped.reason}`),
    measureOps,
    truncated: unique.length > insights.length ? unique.length - insights.length : 0,
  };
}
