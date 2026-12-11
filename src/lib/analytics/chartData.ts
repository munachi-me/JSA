import { addColumn } from "../engine/dataset";
import { isDateType, isNumericType, parseNumber } from "../engine/dataTypes";
import { evaluateFilters } from "../engine/filters";
import { sortIndices } from "../engine/sorting";
import type {
  CategoryChartData,
  CategoryPoint,
  ChartData,
  ChartSpec,
  Dataset,
  HistogramBin,
  HistogramChartData,
  KpiChartData,
  MultiChartData,
  ResultRow,
  ScatterChartData,
  SeriesData,
  TableChartData,
  WorkspaceDataset,
} from "../engine/types";
import { aggregate, computeKpi, periodKeys, runAnalysis } from "./numiq";
import { typeInfo, LIMITED_TYPES } from "./chartRegistry";
import { validateSpec } from "./chartSpec";

export const SCATTER_CAP = 2000;
export const TABLE_CAP = 100;

const collate = (a: string, b: string): number => a.localeCompare(b, undefined, { numeric: true });
const compareNumbers = (a: number | null, b: number | null): number =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : a - b;

interface ResultTable {
  readonly rows: readonly ResultRow[];
  readonly dimKey: string;
  readonly serKey: string | null;
  readonly valKey: string;
  readonly rowsUsed: number;
  readonly rowsTotal: number;
  readonly warnings: readonly string[];
  readonly timeish: boolean;
  readonly measureLabel: string;
  readonly dimensionLabel: string;
  readonly additive: boolean;
  readonly categoryOrder?: string;
}

function resultTable(dataset: WorkspaceDataset, spec: ChartSpec): ResultTable {
  const measure = spec.measures[0];
  if (!measure) throw new Error("Choose a measure.");

  if (spec.source.kind === "analysis") {
    const analysis = dataset.analyses.find((item) => item.id === (spec.source.kind === "analysis" ? spec.source.analysisId : ""));
    if (!analysis) throw new Error("The saved analysis for this chart no longer exists.");
    const result = runAnalysis(dataset, analysis);
    return {
      rows: result.rows,
      dimKey: spec.dimension,
      serKey: spec.series || null,
      valKey: measure.as,
      rowsUsed: result.rowsUsed,
      rowsTotal: result.rowsTotal,
      warnings: result.warnings,
      timeish: false,
      measureLabel: measure.as,
      dimensionLabel: spec.dimension,
      additive: true,
    };
  }

  const indices = evaluateFilters(dataset, spec.filters, spec.filterMode);
  const dimensionColumn = dataset.columns.find((column) => column.id === spec.dimension);
  const timeish = isDateType(dimensionColumn);
  let work: Dataset = dataset;
  let dimKey = spec.dimension;
  if (timeish) {
    const keys = periodKeys(dataset, dimKey, spec.timeGrain);
    const added = addColumn(dataset, "__period", "categorical", keys);
    work = added.dataset;
    dimKey = added.column.id;
  }

  const result = aggregate(work, {
    groupBy: [dimKey, ...(spec.series ? [spec.series] : [])],
    measures: [{ column: measure.column, op: measure.op, as: "value" }],
    rowIndices: indices,
  });
  const measureColumn = dataset.columns.find((column) => column.id === measure.column);
  return {
    rows: result.rows,
    dimKey,
    serKey: spec.series || null,
    valKey: "value",
    rowsUsed: result.rowsUsed,
    rowsTotal: result.rowsTotal,
    warnings: result.warnings,
    timeish,
    measureLabel: measure.op === "count" ? "Count" : `${measure.op} of ${measureColumn?.name ?? ""}`,
    dimensionLabel: timeish && dimensionColumn ? `${dimensionColumn.name} (by ${spec.timeGrain})` : dimensionColumn?.name ?? "",
    additive: measure.op === "sum" || measure.op === "count",
    categoryOrder: dimensionColumn?.sortOrder,
  };
}

function orderLabels(
  labels: readonly string[],
  totals: ReadonlyMap<string, number | null>,
  spec: ChartSpec,
  timeish: boolean,
  categoryOrder?: string,
): string[] {
  const by = spec.sort.by;
  const direction = spec.sort.dir;
  const lineLike = spec.type === "line" || spec.type === "area";
  const result = [...labels];
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const monthIndex = (value: string): number => {
    const text = value.replace(/\.$/, "").toLowerCase();
    const full = months.findIndex((month) => month.toLowerCase() === text);
    return full >= 0 ? full : ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(text);
  };
  const weekdayIndex = (value: string): number => {
    const text = value.replace(/\.$/, "").toLowerCase();
    const full = weekdays.findIndex((day) => day.toLowerCase() === text);
    return full >= 0 ? full : ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(text);
  };

  if (categoryOrder && by !== "value") {
    const index = categoryOrder === "month" ? monthIndex : categoryOrder === "weekday" ? weekdayIndex : null;
    if (index) {
      result.sort((a, b) => index(a) - index(b));
      if (by === "label" && direction === "desc") result.reverse();
      return result;
    }
  }

  if ((timeish || lineLike) && by !== "value") {
    result.sort(collate);
    if (by === "label" && direction === "desc") result.reverse();
  } else if (by === "label") {
    result.sort((a, b) => collate(a, b) * (direction === "asc" ? 1 : -1));
  } else {
    result.sort(
      (a, b) =>
        compareNumbers(totals.get(b) ?? null, totals.get(a) ?? null) *
          (by === "value" && direction === "asc" ? -1 : 1) || collate(a, b),
    );
  }
  return result;
}

function buildCategory(dataset: WorkspaceDataset, spec: ChartSpec): CategoryChartData | MultiChartData {
  const table = resultTable(dataset, spec);
  const warnings = [...table.warnings];
  const dimensionLabel = table.dimensionLabel || dataset.columns.find((column) => column.id === table.dimKey)?.name || "";
  const label = (value: unknown): string => String(value);
  const totals = new Map<string, number | null>();
  const cells = new Map<string, number | null>();

  for (const row of table.rows) {
    const dimension = label(row[table.dimKey]);
    const series = table.serKey ? label(row[table.serKey]) : "";
    const raw = row[table.valKey];
    const value = typeof raw === "number" ? raw : null;
    cells.set(`${dimension}\u0000${series}`, value);
    if (value !== null) totals.set(dimension, (totals.get(dimension) ?? 0) + value);
    else if (!totals.has(dimension)) totals.set(dimension, null);
  }

  let categories = orderLabels(
    [...new Set(table.rows.map((row) => label(row[table.dimKey])))],
    totals,
    spec,
    table.timeish,
    table.categoryOrder,
  );
  const base = {
    warnings,
    rowsUsed: table.rowsUsed,
    rowsTotal: table.rowsTotal,
    measureLabel: table.measureLabel,
    dimensionLabel,
    empty: false,
    truncated: null as { shown: number; total: number } | null,
    chart: spec.type,
  };
  if (!categories.length) return { ...base, kind: "category", points: [], empty: true };

  const limit = spec.limit === "" || !spec.limit ? null : Number(spec.limit);
  let other: number | null = null;
  if (limit && LIMITED_TYPES.includes(spec.type) && categories.length > limit) {
    base.truncated = { shown: limit, total: categories.length };
    const dropped = categories.slice(limit);
    categories = categories.slice(0, limit);
    const pieLike = spec.type === "pie" || spec.type === "donut";
    if (pieLike && table.additive && [...totals.values()].every((value) => value === null || value >= 0)) {
      other = dropped.reduce((sum, category) => sum + (totals.get(category) ?? 0), 0);
      warnings.push(`Showing the top ${limit} of ${base.truncated.total} categories; the rest are combined as “Other”.`);
    } else {
      warnings.push(`Showing the top ${limit} of ${base.truncated.total} categories.${pieLike ? " Shares are relative to the categories shown." : ""}`);
    }
  }

  if (table.serKey) {
    const serKey = table.serKey;
    const seriesNames = [...new Set(table.rows.map((row) => label(row[serKey])))].sort(collate);
    const series: SeriesData[] = seriesNames.map((name) => ({
      name,
      values: categories.map((category) => cells.get(`${category}\u0000${name}`) ?? null),
    }));
    return { ...base, kind: "multi", categories, series };
  }

  let points: CategoryPoint[] = categories.map((category) => ({
    label: category,
    value: cells.get(`${category}\u0000`) ?? null,
  }));
  const nulls = points.filter((point) => point.value === null).length;
  if (nulls) {
    warnings.push(
      `${nulls} categor${nulls === 1 ? "y has" : "ies have"} no value for this measure and ${nulls === 1 ? "is" : "are"} left blank.`,
    );
  }
  if (spec.type === "pie" || spec.type === "donut") {
    const negatives = points.filter((point) => point.value !== null && point.value < 0).length;
    if (negatives) {
      warnings.push(
        `Pie and donut charts cannot show negative values; ${negatives} categor${negatives === 1 ? "y was" : "ies were"} left out. Try a bar chart.`,
      );
    }
    points = points.filter((point) => point.value !== null && point.value > 0);
    if (other !== null) points.push({ label: "Other", value: other });
    if (!points.length) return { ...base, kind: "category", points: [], empty: true };
  }

  return {
    ...base,
    kind: "category",
    points,
    total: points.reduce((sum, point) => sum + (point.value ?? 0), 0),
  };
}

function buildScatter(dataset: WorkspaceDataset, spec: ChartSpec): ScatterChartData {
  const indices = evaluateFilters(dataset, spec.filters, spec.filterMode);
  const warnings: string[] = [];
  const points: { x: number; y: number }[] = [];
  let dropped = 0;
  for (const index of indices) {
    const x = dataset.data[spec.x]?.[index] ?? null;
    const y = dataset.data[spec.y]?.[index] ?? null;
    if (typeof x === "number" && typeof y === "number" && Number.isFinite(x) && Number.isFinite(y)) {
      points.push({ x, y });
    } else {
      dropped += 1;
    }
  }
  if (dropped) {
    warnings.push(
      `${dropped} row${dropped === 1 ? "" : "s"} with a missing X or Y value ${dropped === 1 ? "was" : "were"} left out.`,
    );
  }
  let truncated: ScatterChartData["truncated"] = null;
  let shown = points;
  if (points.length > SCATTER_CAP) {
    const step = points.length / SCATTER_CAP;
    shown = Array.from({ length: SCATTER_CAP }, (_, index) => points[Math.floor(index * step)]).filter(
      (point): point is { x: number; y: number } => Boolean(point),
    );
    truncated = { shown: SCATTER_CAP, total: points.length, sampled: true };
    warnings.push(`Showing an evenly spaced sample of ${SCATTER_CAP.toLocaleString()} of ${points.length.toLocaleString()} points.`);
  }
  const name = (id: string): string => dataset.columns.find((column) => column.id === id)?.name ?? id;
  return {
    kind: "scatter",
    chart: "scatter",
    points: shown,
    xLabel: name(spec.x),
    yLabel: name(spec.y),
    empty: !shown.length,
    warnings,
    truncated,
    rowsUsed: indices.length,
    rowsTotal: dataset.rowCount,
  };
}

function buildHistogram(dataset: WorkspaceDataset, spec: ChartSpec): HistogramChartData {
  const indices = evaluateFilters(dataset, spec.filters, spec.filterMode);
  const values = indices
    .map((index) => parseNumber(dataset.data[spec.column]?.[index] ?? null))
    .filter((value): value is number => value !== null && Number.isFinite(value));
  const warnings: string[] = [];
  const missing = indices.length - values.length;
  if (missing) warnings.push(`${missing} missing or invalid value${missing === 1 ? " was" : "s were"} left out.`);
  const label = dataset.columns.find((column) => column.id === spec.column)?.name ?? "";
  const base = {
    kind: "histogram" as const,
    chart: "histogram" as const,
    label,
    values,
    warnings,
    truncated: null,
    rowsUsed: indices.length,
    rowsTotal: dataset.rowCount,
  };
  if (!values.length) return { ...base, bins: [], empty: true };

  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return { ...base, bins: [{ x0: min, x1: max, count: values.length }], empty: false };
  }
  const binCount = spec.bins ? Number(spec.bins) : Math.min(100, Math.ceil(Math.log2(values.length) + 1));
  const width = (max - min) / binCount;
  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, index) => ({
    x0: min + index * width,
    x1: index === binCount - 1 ? max : min + (index + 1) * width,
    count: 0,
  }));
  for (const value of values) {
    const index = Math.min(binCount - 1, Math.floor((value - min) / width));
    const bin = bins[index];
    if (bin) bins[index] = { ...bin, count: bin.count + 1 };
  }
  return { ...base, bins, empty: false };
}

function buildTable(dataset: WorkspaceDataset, spec: ChartSpec): TableChartData {
  const indices = evaluateFilters(dataset, spec.filters, spec.filterMode);
  let order = indices;
  if (dataset.columns.some((column) => column.id === spec.sort.by)) {
    const keep = new Set(indices);
    order = sortIndices(dataset, spec.sort.by, spec.sort.dir).filter((index) => keep.has(index));
  }
  const columnIds = (spec.columns.length ? spec.columns : dataset.columns.slice(0, 8).map((column) => column.id)).filter(
    (id) => Boolean(dataset.data[id]),
  );
  const shown = order.slice(0, TABLE_CAP);
  const warnings =
    order.length > TABLE_CAP ? [`Showing the first ${TABLE_CAP} of ${order.length.toLocaleString()} rows.`] : [];
  return {
    kind: "table",
    chart: "table",
    columns: columnIds.map((id) => {
      const column = dataset.columns.find((candidate) => candidate.id === id);
      return { id, name: column?.name ?? id, numeric: isNumericType(column?.type ?? "text") };
    }),
    rows: shown.map((index) => columnIds.map((id) => dataset.data[id]?.[index] ?? null)),
    empty: !shown.length,
    warnings,
    truncated: order.length > TABLE_CAP ? { shown: TABLE_CAP, total: order.length } : null,
    rowsUsed: indices.length,
    rowsTotal: dataset.rowCount,
  };
}

function buildKpi(dataset: WorkspaceDataset, spec: ChartSpec): KpiChartData {
  const kpi = dataset.kpis.find((item) => item.id === spec.kpiId);
  if (!kpi) throw new Error("Choose a saved KPI. Define one on the Analysis page first.");
  const result = computeKpi(dataset, kpi);
  return {
    kind: "kpi",
    chart: "kpi",
    name: kpi.name,
    description: kpi.description,
    formatted: result.formatted,
    value: result.value,
    status: result.status,
    format: kpi.format,
    currency: kpi.currencyCode,
    precision: kpi.precision,
    warnings: result.warnings,
    empty: false,
    truncated: null,
  };
}

export function buildChartData(dataset: WorkspaceDataset, spec: ChartSpec): ChartData {
  const errors = validateSpec(dataset, spec);
  if (errors.length) throw new Error(errors.join(" "));
  const info = typeInfo(spec.type);
  if (!info) throw new Error(`Unknown chart type “${spec.type}”.`);
  switch (info.family) {
    case "category":
      return buildCategory(dataset, spec);
    case "scatter":
      return buildScatter(dataset, spec);
    case "histogram":
      return buildHistogram(dataset, spec);
    case "table":
      return buildTable(dataset, spec);
    case "kpi":
      return buildKpi(dataset, spec);
    default:
      throw new Error(`Unknown chart type “${spec.type}”.`);
  }
}

