import type { ChartConfig } from "@munachi-me/numviz";
import type { ChartData, ChartSpec, ChartType } from "@/lib/engine/types";

export type ThemeMode = "light" | "dark";

const PALETTE = ["#4f46e5", "#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6", "#ec4899"];

const NUMVIZ_TYPES: Record<ChartType, ChartConfig["type"]> = {
  bar: "bar",
  hbar: "horizontal-bar",
  line: "line",
  area: "area",
  pie: "pie",
  donut: "doughnut",
  stacked: "stacked-bar",
  grouped: "grouped-bar",
  scatter: "scatter",
  histogram: "histogram",
  table: "bar",
  kpi: "bar",
};

export function buildChartConfig(data: ChartData, spec: ChartSpec, mode: ThemeMode, height = 360): ChartConfig | null {
  if (data.kind === "table" || data.kind === "kpi" || data.empty) return null;

  const palette = spec.colors.length ? [...spec.colors] : PALETTE;
  const theme = {
    mode,
    accent: palette[0] ?? "#4f46e5",
    chartPalette: palette,
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    borderRadius: 10,
  } as const;

  const common = {
    theme,
    height,
    palette,
    legend: spec.legend && data.kind === "multi",
    labels: spec.showValues,
    tooltip: spec.tooltip,
    animation: true,
    ariaLabel: spec.title || `${spec.type} chart`,
  } satisfies Partial<ChartConfig>;

  if (data.kind === "scatter") {
    return {
      ...common,
      type: "scatter",
      data: data.points.map((point) => ({ x: point.x, y: point.y })),
      x: "x",
      y: "y",
      xAxis: { title: spec.axis.xTitle || data.xLabel },
      yAxis: { title: spec.axis.yTitle || data.yLabel },
    };
  }

  if (data.kind === "histogram") {
    return {
      ...common,
      type: "histogram",
      data: data.values.map((value) => ({ value })),
      y: "value",
      ...(spec.bins ? { bins: Number(spec.bins) } : {}),
      xAxis: { title: spec.axis.xTitle || data.label },
      yAxis: { title: spec.axis.yTitle || "Rows" },
    };
  }

  if (data.kind === "multi") {
    const fields = data.series.map((_, index) => `s${index}`);
    const rows = data.categories.map((category, rowIndex) => {
      const row: Record<string, unknown> = { category };
      data.series.forEach((series, index) => {
        row[`s${index}`] = series.values[rowIndex] ?? null;
      });
      return row;
    });
    return {
      ...common,
      type: NUMVIZ_TYPES[spec.type],
      data: rows,
      x: "category",
      y: fields[0] ?? "category",
      series: data.series.map((series, index) => ({
        field: fields[index] ?? `s${index}`,
        label: series.name,
        color: palette[index % palette.length],
      })),
      xAxis: { title: spec.axis.xTitle || data.dimensionLabel },
      yAxis: { title: spec.axis.yTitle || data.measureLabel, ...(spec.axis.zeroBaseline ? { min: 0 } : {}) },
    };
  }

  return {
    ...common,
    type: NUMVIZ_TYPES[spec.type],
    data: data.points.map((point) => ({ label: point.label, value: point.value })),
    x: "label",
    y: "value",
    xAxis: { title: spec.axis.xTitle || data.dimensionLabel },
    yAxis: { title: spec.axis.yTitle || data.measureLabel, ...(spec.axis.zeroBaseline ? { min: 0 } : {}) },
  };
}
