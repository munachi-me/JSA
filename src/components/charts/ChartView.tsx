"use client";

import { Chart } from "@munachi-me/numviz/react";
import type { ChartConfig } from "@munachi-me/numviz";
import { ChartBar } from "lucide-react";
import { useTheme } from "@/lib/providers/ThemeProvider";
import type { ChartData, ChartSpec, ChartType } from "@/lib/engine/types";
import { EmptyState, InlineAlert } from "@/components/ui/primitives";
import { DataTableView } from "./DataTableView";
import { KpiCard } from "./KpiCard";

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

export interface ChartViewProps {
  readonly data: ChartData;
  readonly spec: ChartSpec;
  readonly height?: number;
}

export function ChartView({ data, spec, height = 360 }: ChartViewProps) {
  const { resolvedTheme } = useTheme();
  const palette = spec.colors.length ? [...spec.colors] : PALETTE;
  const theme = {
    mode: resolvedTheme,
    accent: palette[0] ?? "#4f46e5",
    chartPalette: palette,
    fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
    borderRadius: 10,
  } as const;

  if (data.kind === "table") {
    return (
      <div className="chart-table">
        <DataTableView
          columns={data.columns.map((column) => ({ key: column.id, label: column.name, numeric: column.numeric }))}
          rows={data.rows}
          emptyMessage="No rows matched this table’s filters."
        />
        <ChartNotes warnings={data.warnings} rowsUsed={data.rowsUsed} rowsTotal={data.rowsTotal} />
      </div>
    );
  }

  if (data.kind === "kpi") {
    return (
      <div className="chart-kpi">
        <KpiCard
          name={data.name}
          description={data.description}
          value={data.value}
          formatted={data.formatted}
          status={data.status}
          format={data.format}
          currency={data.currency}
          precision={data.precision}
        />
        <ChartNotes warnings={data.warnings} />
      </div>
    );
  }

  if (data.empty) {
    return (
      <div className="chart-empty">
        <EmptyState
          icon={<ChartBar size={22} aria-hidden />}
          title="Nothing to show"
          description="No rows matched this chart’s fields and filters. Loosen a filter or choose different fields."
        />
        <ChartNotes warnings={data.warnings} />
      </div>
    );
  }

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

  let config: ChartConfig;

  if (data.kind === "scatter") {
    config = {
      ...common,
      type: "scatter",
      data: data.points.map((point) => ({ x: point.x, y: point.y })),
      x: "x",
      y: "y",
      xAxis: { title: spec.axis.xTitle || data.xLabel },
      yAxis: { title: spec.axis.yTitle || data.yLabel },
    };
  } else if (data.kind === "histogram") {
    config = {
      ...common,
      type: "histogram",
      data: data.values.map((value) => ({ value })),
      y: "value",
      ...(spec.bins ? { bins: Number(spec.bins) } : {}),
      xAxis: { title: spec.axis.xTitle || data.label },
      yAxis: { title: spec.axis.yTitle || "Rows" },
    };
  } else if (data.kind === "multi") {
    const fields = data.series.map((series, index) => `s${index}`);
    const rows = data.categories.map((category, rowIndex) => {
      const row: Record<string, unknown> = { category };
      data.series.forEach((series, index) => {
        row[`s${index}`] = series.values[rowIndex] ?? null;
      });
      return row;
    });
    config = {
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
  } else {
    config = {
      ...common,
      type: NUMVIZ_TYPES[spec.type],
      data: data.points.map((point) => ({ label: point.label, value: point.value })),
      x: "label",
      y: "value",
      xAxis: { title: spec.axis.xTitle || data.dimensionLabel },
      yAxis: { title: spec.axis.yTitle || data.measureLabel, ...(spec.axis.zeroBaseline ? { min: 0 } : {}) },
    };
  }

  return (
    <div className="chart-view">
      <Chart {...config} />
      <ChartNotes warnings={data.warnings} rowsUsed={data.rowsUsed} rowsTotal={data.rowsTotal} />
    </div>
  );
}

function ChartNotes({ warnings, rowsUsed, rowsTotal }: { readonly warnings: readonly string[]; readonly rowsUsed?: number; readonly rowsTotal?: number }) {
  if (!warnings.length && (rowsUsed === undefined || rowsTotal === undefined || rowsUsed === rowsTotal)) return null;
  return (
    <div className="chart-notes">
      {rowsUsed !== undefined && rowsTotal !== undefined && rowsUsed !== rowsTotal ? (
        <p className="chart-rows-note">
          Based on {rowsUsed.toLocaleString()} of {rowsTotal.toLocaleString()} rows (filters applied).
        </p>
      ) : null}
      {warnings.map((warning) => (
        <InlineAlert key={warning} tone="warning">{warning}</InlineAlert>
      ))}
    </div>
  );
}
