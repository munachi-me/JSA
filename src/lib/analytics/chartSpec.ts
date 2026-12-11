import { isDateType, isNumericType } from "../engine/dataTypes";
import type { ChartSpec, ChartType, Column, Dataset, WorkspaceDataset } from "../engine/types";
import { SERIES_TYPES, typeInfo } from "./chartRegistry";

export const SPEC_VERSION = 1 as const;

export function makeSpec(partial: Partial<ChartSpec> = {}): ChartSpec {
  return {
    schemaVersion: SPEC_VERSION,
    title: "",
    description: "",
    type: "bar",
    source: { kind: "data" },
    dimension: "",
    series: "",
    measures: [{ op: "count", column: "", as: "" }],
    x: "",
    y: "",
    column: "",
    bins: "",
    kpiId: "",
    columns: [],
    filters: [],
    filterMode: "all",
    timeGrain: "month",
    sort: { by: "auto", dir: "desc" },
    limit: 20,
    legend: true,
    showValues: false,
    axis: { xTitle: "", yTitle: "", zeroBaseline: true },
    colors: [],
    tooltip: true,
    ...partial,
  };
}

const firstOf = (dataset: Dataset, predicate: (column: Column) => boolean): string =>
  dataset.columns.find(predicate)?.id ?? "";

const isGroupable = (column: Column): boolean =>
  ["categorical", "text", "boolean", "date", "time", "datetime"].includes(column.type);

type MutableSpec = { -readonly [K in keyof ChartSpec]: ChartSpec[K] };

export function normalizeSpec(dataset: WorkspaceDataset, spec: ChartSpec): ChartSpec {
  const next: MutableSpec = {
    ...spec,
    measures: spec.measures?.length ? spec.measures : makeSpec().measures,
  };
  const has = (id: string): boolean => dataset.columns.some((column) => column.id === id);
  const info = typeInfo(next.type);

  if (next.source.kind === "analysis") {
    const analysisId = next.source.kind === "analysis" ? next.source.analysisId : "";
    const chosen = dataset.analyses.find((item) => item.id === analysisId);
    if (!chosen) return next;
    if (!chosen.groupBy.includes(next.dimension)) next.dimension = chosen.groupBy[0] ?? "";
    if (next.series && !chosen.groupBy.includes(next.series)) next.series = "";
    if (!chosen.measures.some((measure) => measure.as === next.measures[0]?.as)) {
      next.measures = [{ op: "sum", column: "", as: chosen.measures[0]?.as ?? "" }];
    }
    return next;
  }

  if (!info) return next;

  if (info.family === "category") {
    if (!has(next.dimension)) next.dimension = firstOf(dataset, isGroupable) || dataset.columns[0]?.id || "";
    if (!has(next.series) || !SERIES_TYPES.includes(next.type) || next.series === next.dimension) next.series = "";
    if (info.needsSeries && !next.series) {
      next.series = dataset.columns.find((column) => isGroupable(column) && column.id !== next.dimension)?.id ?? "";
    }
    const measure = next.measures[0];
    if (measure && measure.op !== "count" && !has(measure.column ?? "")) {
      next.measures = [{ ...measure, column: firstOf(dataset, (column) => isNumericType(column.type)) }];
    }
  }

  const numeric = firstOf(dataset, (column) => isNumericType(column.type));
  if (info.family === "scatter") {
    if (!has(next.x)) next.x = numeric;
    if (!has(next.y)) next.y = dataset.columns.filter((column) => isNumericType(column.type))[1]?.id ?? numeric;
  }
  if (info.family === "histogram" && !has(next.column)) next.column = numeric;
  if (info.family === "kpi" && !dataset.kpis?.some((kpi) => kpi.id === next.kpiId)) next.kpiId = dataset.kpis?.[0]?.id ?? "";
  return next;
}

export const defaultSpecFor = (dataset: WorkspaceDataset): ChartSpec =>
  normalizeSpec(dataset, makeSpec({ title: `${dataset.name} overview` }));

export function suggestChartType(dataset: WorkspaceDataset, spec: ChartSpec): ChartType | null {
  const info = typeInfo(spec.type);
  const dimension = dataset.columns.find((column) => column.id === spec.dimension);
  if (info?.family === "category" && isDateType(dimension) && !["line", "area"].includes(spec.type)) {
    return "line";
  }
  return null;
}

export function validateSpec(dataset: WorkspaceDataset, spec: ChartSpec): string[] {
  const errors: string[] = [];
  const info = typeInfo(spec.type);
  if (!info) return [`Unknown chart type “${spec.type}”.`];
  const column = (id: string): Column | undefined => dataset.columns.find((candidate) => candidate.id === id);

  const require = (id: string, label: string, predicate?: (column: Column) => boolean, description?: string): void => {
    const resolved = column(id);
    if (!id) errors.push(`Choose a ${label}.`);
    else if (!resolved) errors.push(`The ${label} column no longer exists.`);
    else if (predicate && !predicate(resolved)) errors.push(`The ${label} “${resolved.name}” must be ${description}.`);
  };

  if (info.family === "category") {
    const measure = spec.measures[0];
    if (spec.source.kind === "analysis") {
      const analysis = dataset.analyses.find((item) => item.id === (spec.source.kind === "analysis" ? spec.source.analysisId : ""));
      if (!analysis) return ["The saved analysis for this chart no longer exists."];
      if (!analysis.groupBy.length) return ["This analysis has no groups to chart. Add a group-by column to it first."];
      if (!analysis.groupBy.includes(spec.dimension)) errors.push("Choose a dimension from the analysis’ group-by columns.");
      if (spec.series && !analysis.groupBy.includes(spec.series)) errors.push("The series must be one of the analysis’ group-by columns.");
      if (!analysis.measures.some((item) => item.as === measure?.as)) errors.push("Choose one of the analysis’ measures.");
    } else {
      require(spec.dimension, "dimension");
      if (!measure) errors.push("Choose a measure.");
      else if (measure.op !== "count") {
        require(
          measure.column ?? "",
          "measure column",
          (resolved) => isNumericType(resolved.type) || ["distinct", "countNonMissing"].includes(measure.op),
          "numeric for this aggregation",
        );
      }
    }
    if (info.needsSeries && !spec.series) errors.push(`${info.label} needs a series column.`);
    if (spec.series && spec.series === spec.dimension) errors.push("The series must differ from the dimension.");
  } else if (info.family === "scatter") {
    require(spec.x, "X column", (resolved) => isNumericType(resolved.type), "numeric");
    require(spec.y, "Y column", (resolved) => isNumericType(resolved.type), "numeric");
  } else if (info.family === "histogram") {
    require(spec.column, "column", (resolved) => isNumericType(resolved.type), "numeric");
    if (spec.bins !== "" && spec.bins !== undefined && !(Number.isInteger(Number(spec.bins)) && Number(spec.bins) >= 1 && Number(spec.bins) <= 100)) {
      errors.push("Bins must be a whole number from 1 to 100.");
    }
  } else if (info.family === "kpi") {
    if (!dataset.kpis?.some((kpi) => kpi.id === spec.kpiId)) errors.push("Choose a saved KPI. Define one on the Analysis page first.");
  }

  if (spec.limit !== "" && spec.limit !== undefined && spec.limit !== null && !(Number(spec.limit) >= 1)) {
    errors.push("Top-N must be 1 or more.");
  }
  return errors;
}
