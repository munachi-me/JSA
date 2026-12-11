"use client";

import { Chart } from "@munachi-me/numviz/react";
import { ChartBar } from "lucide-react";
import { buildChartConfig } from "@/lib/analytics/numvizConfig";
import { useTheme } from "@/lib/providers/ThemeProvider";
import type { ChartData, ChartSpec } from "@/lib/engine/types";
import { EmptyState, InlineAlert } from "@/components/ui/primitives";
import { DataTableView } from "./DataTableView";
import { KpiCard } from "./KpiCard";

export interface ChartViewProps {
  readonly data: ChartData;
  readonly spec: ChartSpec;
  readonly height?: number;
}

export function ChartView({ data, spec, height = 360 }: ChartViewProps) {
  const { resolvedTheme } = useTheme();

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

  const config = buildChartConfig(data, spec, resolvedTheme, height);
  if (!config) return null;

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
