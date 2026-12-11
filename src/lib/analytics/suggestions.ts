import { isDateType, isNumericType } from "../engine/dataTypes";
import { analyzeDataset } from "../engine/profile";
import type { AnalysisDefinition, ChartSpec, KpiDefinition, WorkspaceDataset } from "../engine/types";
import { makeSpec, normalizeSpec } from "./chartSpec";

const groupable = (column: { readonly type: string }): boolean =>
  ["categorical", "text", "boolean", "date", "datetime", "time"].includes(column.type);

const hasKpi = (dataset: WorkspaceDataset, name: string, op: string, column?: string): boolean =>
  dataset.kpis.some((kpi) => kpi.name === name && kpi.numerator.op === op && (kpi.numerator.column ?? "") === (column ?? ""));

export interface KpiSuggestion {
  readonly name: string;
  readonly description: string;
  readonly format: KpiDefinition["format"];
  readonly numerator: KpiDefinition["numerator"];
  readonly denominator?: KpiDefinition["denominator"];
  readonly reason: string;
}

export function suggestKpis(dataset: WorkspaceDataset): KpiSuggestion[] {
  if (!dataset.columns.length) return [];
  const suggestions: KpiSuggestion[] = [];
  const add = (name: string, description: string, numerator: KpiDefinition["numerator"], format: KpiDefinition["format"] = "number"): void => {
    if (!hasKpi(dataset, name, numerator.op, numerator.column)) {
      suggestions.push({ name, description, format, numerator, denominator: undefined, reason: description });
    }
  };

  add("Total records", `Counts all ${dataset.rowCount.toLocaleString()} rows in the current dataset.`, { op: "count", filters: [] });
  for (const column of dataset.columns.filter((candidate) => isNumericType(candidate.type)).slice(0, 4)) {
    add(`Total ${column.name}`, `Adds the non-missing values in ${column.name}.`, { op: "sum", column: column.id, filters: [] });
    add(`Average ${column.name}`, `Shows the mean of valid numeric values in ${column.name}.`, { op: "avg", column: column.id, filters: [] });
  }
  for (const column of dataset.columns.filter((candidate) => groupable(candidate) && !isDateType(candidate)).slice(0, 3)) {
    add(`Unique ${column.name}`, `Counts the distinct non-missing values in ${column.name}.`, { op: "distinct", column: column.id, filters: [] });
  }
  return suggestions.slice(0, 8);
}

export interface ChartSuggestion {
  readonly title: string;
  readonly reason: string;
  readonly spec: ChartSpec;
}

export function suggestCharts(dataset: WorkspaceDataset): ChartSuggestion[] {
  if (!dataset.columns.length) return [];
  const numeric = dataset.columns.filter((column) => isNumericType(column.type));
  const dimensions = dataset.columns.filter(groupable);
  const date = dimensions.find(isDateType);
  const category = dimensions.find((column) => !isDateType(column));
  const suggestions: ChartSuggestion[] = [];
  const add = (title: string, reason: string, spec: Partial<ChartSpec>): void => {
    suggestions.push({ title, reason, spec: normalizeSpec(dataset, makeSpec(spec)) });
  };

  const first = numeric[0];
  if (date && first) {
    add(`${first.name} over time`, `A line chart can reveal changes and trends in ${first.name} across ${date.name}.`, {
      type: "line",
      title: `${first.name} over time`,
      dimension: date.id,
      timeGrain: "month",
      measures: [{ op: "sum", column: first.id, as: "" }],
      sort: { by: "auto", dir: "asc" },
    });
  }
  if (category && first) {
    add(`${first.name} by ${category.name}`, `Compare the total ${first.name} across ${category.name} categories.`, {
      type: "bar",
      title: `${first.name} by ${category.name}`,
      dimension: category.id,
      measures: [{ op: "sum", column: first.id, as: "" }],
      sort: { by: "auto", dir: "desc" },
    });
  }
  if (numeric.length >= 2 && numeric[0] && numeric[1]) {
    add(`${numeric[0].name} vs ${numeric[1].name}`, `A scatter plot helps inspect whether ${numeric[0].name} and ${numeric[1].name} move together.`, {
      type: "scatter",
      title: `${numeric[0].name} vs ${numeric[1].name}`,
      x: numeric[0].id,
      y: numeric[1].id,
    });
  }
  if (first) {
    add(`${first.name} distribution`, `A histogram shows how values of ${first.name} are distributed.`, {
      type: "histogram",
      title: `${first.name} distribution`,
      column: first.id,
    });
  }
  if (category) {
    add(`Records by ${category.name}`, `Count records in each ${category.name} category to see which groups are most common.`, {
      type: "bar",
      title: `Records by ${category.name}`,
      dimension: category.id,
      measures: [{ op: "count", column: "", as: "" }],
      sort: { by: "auto", dir: "desc" },
    });
  }
  return suggestions.slice(0, 5);
}

export interface AnalysisSuggestion {
  readonly id: string;
  readonly category: string;
  readonly title: string;
  readonly reason: string;
  readonly action: "clean" | "dataset" | "analysis" | "correlation" | "chart";
  readonly actionLabel: string;
  readonly x?: string;
  readonly y?: string;
  readonly definition?: AnalysisDefinition;
}

export function suggestAnalyses(dataset: WorkspaceDataset): AnalysisSuggestion[] {
  if (!dataset.columns.length) return [];
  const suggestions: AnalysisSuggestion[] = [];
  const numeric = dataset.columns.filter((column) => isNumericType(column.type));
  const dimensions = dataset.columns.filter((column) => groupable(column) && !isDateType(column));
  const dates = dataset.columns.filter(isDateType);
  const report = analyzeDataset(dataset);

  const qualityFindings = report.recommendations.filter((recommendation) => recommendation.id !== "healthy");
  if (qualityFindings.length) {
    qualityFindings.slice(0, 3).forEach((finding) => {
      suggestions.push({
        id: `quality-${finding.id}`,
        category: "Data quality",
        title: finding.title,
        reason: finding.detail,
        action: finding.action === "clean" ? "clean" : "dataset",
        actionLabel: finding.action === "clean" ? "Review cleaning" : "Inspect finding",
      });
    });
  } else {
    suggestions.push({
      id: "quality-review",
      category: "Data quality",
      title: "Review dataset health",
      reason: "Open the Dataset Explorer to review completeness, duplicates, column profiles, and potential outliers.",
      action: "dataset",
      actionLabel: "Review data quality",
    });
  }

  if (numeric.length >= 2 && numeric[0] && numeric[1]) {
    suggestions.push({
      id: `relationship-${numeric[0].id}-${numeric[1].id}`,
      category: "Investigation",
      title: `${numeric[0].name} vs ${numeric[1].name}`,
      reason: "Check whether these numeric variables move together. Correlation shows association, not causation.",
      action: "correlation",
      x: numeric[0].id,
      y: numeric[1].id,
      actionLabel: "Investigate relationship",
    });
  }
  if (dates[0] && numeric[0]) {
    suggestions.push({
      id: `trend-${dates[0].id}-${numeric[0].id}`,
      category: "Investigation",
      title: `${numeric[0].name} over time`,
      reason: `Look for trends or changes in ${numeric[0].name} across ${dates[0].name}.`,
      action: "chart",
      actionLabel: "Build trend chart",
    });
  }

  dimensions.slice(0, 3).forEach((dimension) => {
    const measure = numeric[0];
    const measureDefinition = measure
      ? { op: "sum" as const, column: measure.id, as: `Total ${measure.name}` }
      : { op: "count" as const, column: "", as: "Record count" };
    suggestions.push({
      id: `group-${dimension.id}`,
      category: "Grouped analysis",
      title: measure ? `${measure.name} by ${dimension.name}` : `Records by ${dimension.name}`,
      reason: measure
        ? `Compare total ${measure.name} across ${dimension.name} groups.`
        : `Compare the number of records in each ${dimension.name} group.`,
      action: "analysis",
      actionLabel: "Run grouped analysis",
      definition: {
        name: measure ? `${measure.name} by ${dimension.name}` : `Records by ${dimension.name}`,
        filters: [],
        filterMode: "all",
        groupBy: [dimension.id],
        measures: [measureDefinition],
        sortBy: measureDefinition.as,
        sortDir: "desc",
        limit: 20,
      },
    });
  });

  return suggestions.slice(0, 8);
}
