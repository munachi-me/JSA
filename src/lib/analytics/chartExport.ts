import type { Cell, ChartData } from "../engine/types";

const spreadsheetFormula = /^[\s\u0000-\u001f]*[=+@-]/;

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let text = String(value);
  if (typeof value === "string" && spreadsheetFormula.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function toCsv(
  columns: readonly string[],
  rows: readonly Record<string, unknown>[],
  labels: Readonly<Record<string, string>> = {},
): string {
  const header = columns.map((column) => labels[column] ?? column);
  return (
    "\uFEFF" +
    [header, ...rows.map((row) => columns.map((column) => row[column]))]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")
  );
}

export function chartDataToCsv(chartData: ChartData): string {
  if (chartData.kind === "category") {
    return toCsv(
      ["label", "value"],
      chartData.points.map((point) => ({ label: point.label, value: point.value })),
      { label: chartData.dimensionLabel || "Category", value: chartData.measureLabel || "Value" },
    );
  }
  if (chartData.kind === "multi") {
    const columns = ["category", ...chartData.series.map((_, index) => `series_${index}`)];
    const labels: Record<string, string> = { category: chartData.dimensionLabel || "Category" };
    chartData.series.forEach((series, index) => {
      labels[`series_${index}`] = series.name;
    });
    const rows = chartData.categories.map((category, rowIndex) => {
      const row: Record<string, unknown> = { category };
      chartData.series.forEach((series, index) => {
        row[`series_${index}`] = series.values[rowIndex] ?? null;
      });
      return row;
    });
    return toCsv(columns, rows, labels);
  }
  if (chartData.kind === "scatter") {
    return toCsv(
      ["x", "y"],
      chartData.points.map((point) => ({ x: point.x, y: point.y })),
      { x: chartData.xLabel || "X", y: chartData.yLabel || "Y" },
    );
  }
  if (chartData.kind === "histogram") {
    return toCsv(
      ["start", "end", "count"],
      chartData.bins.map((bin) => ({ start: bin.x0, end: bin.x1, count: bin.count })),
      { start: "Bin start", end: "Bin end", count: "Count" },
    );
  }
  if (chartData.kind === "table") {
    const columns = chartData.columns.map((_, index) => `c${index}`);
    const labels: Record<string, string> = {};
    chartData.columns.forEach((column, index) => {
      labels[`c${index}`] = column.name;
    });
    const rows = chartData.rows.map((values) => {
      const row: Record<string, unknown> = {};
      columns.forEach((key, index) => {
        row[key] = (values[index] ?? null) as Cell;
      });
      return row;
    });
    return toCsv(columns, rows, labels);
  }
  return toCsv(
    ["name", "value"],
    [{ name: chartData.name, value: chartData.value ?? chartData.formatted }],
    { name: "KPI", value: "Value" },
  );
}
