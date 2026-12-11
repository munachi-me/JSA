import {
  createDataset as createNumiqDataset,
  max as numiqMax,
  mean as numiqMean,
  median as numiqMedian,
  min as numiqMin,
  nunique as numiqNunique,
  parseDelimited,
  parseJSON,
  pearsonCorrelation,
  periodLabel,
  periodStart,
  sum as numiqSum,
  tCdf,
  toCSV,
  toObjects,
  useSampleDataset as getSampleDataset,
  detectOutliers,
  type AggregateSpec,
  type Dataset as NumiqDataset,
  type Row as NumiqRow,
} from "@munachi-me/numiq";
import { createDataset, requireColumn, selectRows } from "../engine/dataset";
import { evaluateFilters } from "../engine/filters";
import { parseDate } from "../engine/dataTypes";
import type {
  AggregationOp,
  AnalysisDefinition,
  AnalysisResult,
  CategoricalStats,
  Cell,
  CorrelationResult,
  Dataset,
  DescriptiveStats,
  KpiDefinition,
  KpiPart,
  KpiResult,
  Measure,
  ResultRow,
  TimeGrain,
} from "../engine/types";
import { formatKpi } from "./format";

const cache = new WeakMap<Dataset, NumiqDataset>();

function toNumiqRows(dataset: Dataset): NumiqRow[] {
  const rows: NumiqRow[] = [];
  for (let index = 0; index < dataset.rowCount; index += 1) {
    const row: NumiqRow = {};
    for (const column of dataset.columns) row[column.name] = dataset.data[column.id]?.[index] ?? null;
    rows.push(row);
  }
  return rows;
}

/** Convert a JSA dataset into a Numiq Dataset. The result is cached per dataset object. */
export function toNumiqDataset(dataset: Dataset): NumiqDataset {
  const cached = cache.get(dataset);
  if (cached) return cached;
  const names = dataset.columns.map((column) => column.name);
  const numiq = createNumiqDataset(toNumiqRows(dataset), {
    columns: names,
    name: dataset.name,
    normalization: { inferTypes: false },
  });
  cache.set(dataset, numiq);
  return numiq;
}

function normaliseRowValue(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  return value;
}

function fromNumiqDataset(numiq: NumiqDataset, name: string): Dataset {
  const rows = numiq.data.map((row) => numiq.columns.map((column) => normaliseRowValue(row[column])));
  const warnings = (numiq.importReport?.warnings ?? []).map((warning) => ({
    type: warning.code,
    message: warning.message,
    ...(warning.row !== undefined ? { row: warning.row } : {}),
  }));
  return createDataset({
    name,
    header: [...numiq.columns],
    rows,
    source: {
      format: numiq.importReport?.format,
      ...(numiq.importReport?.delimiter ? { delimiter: numiq.importReport.delimiter } : {}),
    },
    warnings,
  });
}

export function parseTextToDataset(
  text: string,
  name: string,
  format: "csv" | "tsv" | "json",
): Dataset {
  const base = name.replace(/\.[^.]+$/, "");
  const numiq =
    format === "json"
      ? parseJSON(text, { name: base })
      : parseDelimited(text, { format, name: base, onRaggedRow: "pad" });
  return fromNumiqDataset(numiq, base);
}

export async function loadSampleDataset(): Promise<Dataset> {
  const sample = await getSampleDataset();
  return fromNumiqDataset(sample, "sales-demo");
}

export function describeColumn(dataset: Dataset, columnId: string): DescriptiveStats {
  const column = requireColumn(dataset, columnId);
  const profile = toNumiqDataset(dataset).describe(column.name);
  return {
    count: profile.count,
    missing: profile.missing,
    invalid: 0,
    distinct: profile.unique,
    sum: profile.sum,
    mean: profile.mean,
    median: profile.median,
    min: typeof profile.min === "number" ? profile.min : null,
    max: typeof profile.max === "number" ? profile.max : null,
    range: profile.range,
    variance: profile.variance,
    stdDev: profile.std,
    q1: profile.q1,
    q3: profile.q3,
    iqr: profile.iqr,
    warnings: [],
  };
}

export function modeOfColumn(dataset: Dataset, columnId: string): unknown {
  const column = requireColumn(dataset, columnId);
  return toNumiqDataset(dataset).describe(column.name).mode;
}

export function describeCategorical(dataset: Dataset, columnId: string, topN = 5): CategoricalStats {
  const column = requireColumn(dataset, columnId);
  const numiq = toNumiqDataset(dataset);
  const profile = numiq.describe(column.name);
  const grouped = numiq.groupBy(column.name).aggregate({ count: { op: "count" } });
  const top = grouped.data
    .map((row) => ({
      value: row[column.name] === null || row[column.name] === undefined ? "(missing)" : String(row[column.name]),
      count: Number(row.count ?? 0),
    }))
    .sort((left, right) => right.count - left.count || left.value.localeCompare(right.value))
    .slice(0, topN);
  return { count: profile.count, missing: profile.missing, distinct: profile.unique, top };
}

const numericValues = (values: readonly unknown[]): number[] =>
  values.filter((value): value is number => typeof value === "number" && Number.isFinite(value));

function aggregateValues(op: AggregationOp, values: readonly Cell[]): number | null {
  if (op === "count") return values.length;
  if (op === "countNonMissing") return values.filter((value) => value !== null && value !== undefined).length;
  if (op === "distinct") return numiqNunique(values);
  const numbers = numericValues(values);
  if (op === "sum") return numbers.length ? numiqSum(numbers) : null;
  if (op === "avg") return numiqMean(numbers);
  if (op === "median") return numiqMedian(numbers);
  if (op === "min") {
    const value = numiqMin(numbers);
    return typeof value === "number" ? value : null;
  }
  if (op === "max") {
    const value = numiqMax(numbers);
    return typeof value === "number" ? value : null;
  }
  return null;
}

function numiqSpecForMeasure(dataset: Dataset, measure: Measure): AggregateSpec[string] {
  if (measure.op === "count") return { op: "count" };
  const column = requireColumn(dataset, measure.column ?? "");
  if (measure.op === "countNonMissing") {
    return { column: column.name, fn: (values: readonly unknown[]) => values.length };
  }
  const operation =
    measure.op === "avg" ? "mean" : measure.op === "distinct" ? "nunique" : measure.op;
  return { column: column.name, op: operation };
}

export interface AggregateOptions {
  readonly groupBy: readonly string[];
  readonly measures: readonly Measure[];
  readonly rowIndices?: readonly number[];
}

export interface AggregateOutput {
  readonly columns: readonly string[];
  readonly groupBy: readonly string[];
  readonly measureNames: readonly string[];
  readonly rows: readonly ResultRow[];
  readonly warnings: readonly string[];
  readonly rowsUsed: number;
  readonly rowsTotal: number;
}

const groupKey = (values: readonly Cell[]): string => JSON.stringify(values);

function measureLabel(dataset: Dataset, measure: Measure): string {
  if (measure.as) return measure.as;
  if (measure.op === "count") return "count";
  const column = dataset.columns.find((candidate) => candidate.id === measure.column);
  return `${measure.op} of ${column?.name ?? measure.column ?? ""}`;
}

export function aggregate(dataset: Dataset, options: AggregateOptions): AggregateOutput {
  const { groupBy, measures, rowIndices } = options;
  if (!measures.length) throw new Error("At least one measure is required.");
  for (const id of groupBy) requireColumn(dataset, id);
  for (const measure of measures) {
    if (measure.op !== "count" && measure.op !== "countNonMissing") requireColumn(dataset, measure.column ?? "");
  }

  const subset = rowIndices ? selectRows(dataset, rowIndices) : dataset;
  const warnings: string[] = [];
  const measureNames = measures.map((measure) => measureLabel(dataset, measure));
  const columns = [...groupBy, ...measureNames];
  const groupColumns = groupBy.map((id) => requireColumn(dataset, id).name);
  const hasMeasureFilters = measures.some((measure) => (measure.filters?.length ?? 0) > 0);

  if (!hasMeasureFilters) {
    if (!groupBy.length) {
      const row: ResultRow = {};
      measures.forEach((measure, index) => {
        const values = measure.op === "count"
          ? Array.from({ length: subset.rowCount }, () => 1 as Cell)
          : (subset.data[measure.column ?? ""] ?? []);
        row[measureNames[index] ?? ""] = aggregateValues(measure.op, values);
      });
      if (!subset.rowCount) warnings.push("No rows matched; the result is empty.");
      return {
        columns,
        groupBy,
        measureNames,
        rows: subset.rowCount ? [row] : [],
        warnings,
        rowsUsed: subset.rowCount,
        rowsTotal: dataset.rowCount,
      };
    }

    const spec: Record<string, AggregateSpec[string]> = {};
    measures.forEach((measure, index) => {
      spec[measureNames[index] ?? `measure_${index}`] = numiqSpecForMeasure(subset, measure);
    });
    const numiq = toNumiqDataset(subset);
    const grouped = numiq.groupBy(...groupColumns).aggregate(spec);
    const rows: ResultRow[] = grouped.data.map((row) => {
      const result: ResultRow = {};
      groupBy.forEach((id, index) => {
        const name = groupColumns[index] ?? "";
        const value = row[name];
        result[id] = value === null || value === undefined ? "(missing)" : (value as Cell);
      });
      measureNames.forEach((name) => {
        const value = row[name];
        result[name] = typeof value === "number" || typeof value === "string" || typeof value === "boolean" ? value : null;
      });
      return result;
    });
    if (!rows.length) warnings.push("No rows matched; the result is empty.");
    return {
      columns,
      groupBy,
      measureNames,
      rows,
      warnings,
      rowsUsed: subset.rowCount,
      rowsTotal: dataset.rowCount,
    };
  }

  // Measure-level filters need one pass per measure. Numiq computes every aggregate.
  const baseMeasures = measures.map((measure) =>
    (measure.filters?.length ?? 0) > 0 ? { ...measure, op: "count" as const, column: undefined } : measure,
  );
  const base = aggregate(dataset, { groupBy, measures: baseMeasures, rowIndices });
  const rows = base.rows.map((row) => ({ ...row }));

  measures.forEach((measure, index) => {
    if (!(measure.filters?.length ?? 0)) return;
    const filteredIndices = evaluateFilters(subset, measure.filters ?? [], measure.filterMode ?? "all");
    const filtered = selectRows(subset, filteredIndices);
    const filteredResult = aggregate(filtered, {
      groupBy,
      measures: [{ ...measure, filters: [] }],
    });
    const name = measureNames[index] ?? "";
    const values = new Map<string, Cell>();
    filteredResult.rows.forEach((resultRow) => {
      const keyValues = groupBy.map((id) => resultRow[id] ?? null);
      values.set(groupKey(keyValues), resultRow[name] ?? null);
    });
    rows.forEach((resultRow) => {
      const keyValues = groupBy.map((id) => resultRow[id] ?? null);
      resultRow[name] = values.get(groupKey(keyValues)) ?? null;
    });
  });

  return { ...base, columns, measureNames, rows };
}

export function runAnalysis(dataset: Dataset, definition: AnalysisDefinition): AnalysisResult {
  const indices = evaluateFilters(dataset, definition.filters, definition.filterMode);
  const result = aggregate(dataset, {
    groupBy: definition.groupBy,
    measures: definition.measures,
    rowIndices: indices,
  });
  let rows = [...result.rows];
  const warnings = [...result.warnings];

  if (definition.sortBy) {
    if (!result.columns.includes(definition.sortBy)) {
      throw new Error(`Cannot sort by unknown result column “${definition.sortBy}”.`);
    }
    const direction = definition.sortDir === "asc" ? 1 : -1;
    rows.sort((left, right) => {
      const a = left[definition.sortBy ?? ""] ?? null;
      const b = right[definition.sortBy ?? ""] ?? null;
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      if (typeof a === "number" && typeof b === "number") return (a - b) * direction;
      return String(a).localeCompare(String(b), undefined, { numeric: true }) * direction;
    });
  }

  if (definition.limit && rows.length > definition.limit) {
    warnings.push(`Showing the first ${definition.limit} of ${rows.length} groups.`);
    rows = rows.slice(0, definition.limit);
  }

  return { ...result, rows, warnings };
}

function evaluateKpiPart(dataset: Dataset, part: KpiPart): { value: number | null; rows: number } {
  const indices = evaluateFilters(dataset, part.filters, part.mode ?? "all");
  if (part.op === "count") return { value: indices.length, rows: indices.length };
  const column = requireColumn(dataset, part.column ?? "");
  const values = indices.map((index) => dataset.data[column.id]?.[index] ?? null);
  return { value: aggregateValues(part.op, values), rows: indices.length };
}

export function computeKpi(dataset: Dataset, kpi: KpiDefinition): KpiResult {
  const warnings: string[] = [];
  const numerator = evaluateKpiPart(dataset, kpi.numerator);
  let value = numerator.value;

  if (kpi.denominator) {
    const denominator = evaluateKpiPart(dataset, kpi.denominator);
    if (denominator.value === null || denominator.value === 0) {
      value = null;
      warnings.push("The denominator is zero or has no values, so the ratio cannot be calculated.");
    } else if (numerator.value === null) {
      value = null;
    } else {
      value = numerator.value / denominator.value;
    }
  } else if (value === null) {
    warnings.push("No values matched, so the result is empty.");
  }

  let status: KpiResult["status"] = null;
  if (kpi.target && value !== null) {
    status =
      (kpi.target.direction === "lower" ? value <= kpi.target.value : value >= kpi.target.value)
        ? "met"
        : "not met";
  }

  return {
    value,
    formatted: formatKpi(value, kpi),
    warnings,
    status,
    numeratorRows: numerator.rows,
  };
}

export function correlation(dataset: Dataset, xColumnId: string, yColumnId: string): CorrelationResult {
  const x = dataset.data[xColumnId] ?? [];
  const y = dataset.data[yColumnId] ?? [];
  const result = pearsonCorrelation(x, y);
  if (result.r === null) {
    return {
      r: null,
      n: result.n,
      p: null,
      warnings: [result.reason === "zero-variance" ? "One variable is constant, so correlation is undefined." : "At least 3 complete pairs are needed."],
    };
  }
  if (result.n < 3) {
    return { r: result.r, n: result.n, p: null, warnings: ["At least 3 complete pairs are needed."] };
  }
  const r = Math.max(-1, Math.min(1, result.r));
  const t = Math.abs(r) === 1 ? Number.POSITIVE_INFINITY : r * Math.sqrt((result.n - 2) / (1 - r * r));
  const p = Number.isFinite(t) ? 2 * (1 - tCdf(Math.abs(t), result.n - 2)) : 0;
  return { r, n: result.n, p, warnings: [] };
}

export function periodKeys(dataset: Dataset, columnId: string, grain: TimeGrain): (string | null)[] {
  const values = dataset.data[columnId] ?? [];
  return values.map((value) => {
    const date = parseDate(value);
    if (!date) return null;
    return periodLabel(periodStart(date, grain), grain);
  });
}

export function flagOutlierValues(values: readonly Cell[], multiplier: number): { flags: (boolean | null)[]; lower: number | null; upper: number | null; count: number } {
  const numeric = values.map((value) => (typeof value === "number" ? value : null));
  const result = detectOutliers(numeric, { method: "iqr", threshold: multiplier });
  const flags: (boolean | null)[] = numeric.map((value) => (value === null ? null : false));
  result.outliers.forEach((outlier) => {
    flags[outlier.index] = true;
  });
  return {
    flags,
    lower: result.fences?.lower ?? null,
    upper: result.fences?.upper ?? null,
    count: result.outliers.length,
  };
}

export function datasetToCsv(dataset: Dataset): string {
  return `\uFEFF${toCSV(toNumiqDataset(dataset), { newline: "\r\n" })}`;
}

export function datasetToJson(dataset: Dataset): string {
  return JSON.stringify(toObjects(toNumiqDataset(dataset)), null, 2);
}

export function datasetToObjects(dataset: Dataset): Record<string, unknown>[] {
  return toObjects(toNumiqDataset(dataset));
}
