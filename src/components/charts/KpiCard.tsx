"use client";

import { Metric } from "@munachi-me/numviz/react";
import { useTheme } from "@/lib/providers/ThemeProvider";

export interface KpiCardProps {
  readonly name: string;
  readonly description?: string;
  readonly value: number | null;
  readonly formatted?: string;
  readonly status?: "met" | "not met" | null;
  readonly format?: "number" | "currency" | "percent";
  readonly currency?: string;
  readonly precision?: number;
  readonly accent?: string;
}

export function KpiCard({
  name,
  description,
  value,
  formatted,
  status,
  format = "number",
  currency = "USD",
  precision,
  accent = "#4f46e5",
}: KpiCardProps) {
  const { resolvedTheme } = useTheme();
  const formatOptions = precision !== undefined
    ? { minimumFractionDigits: precision, maximumFractionDigits: precision }
    : undefined;

  return (
    <div className="kpi-card-shell">
      <Metric
        name={name}
        description={description}
        data={value === null ? [] : [{ value }]}
        column="value"
        aggregation="sum"
        format={format}
        currency={currency}
        formatOptions={formatOptions}
        emptyMessage={formatted ?? "—"}
        variant="bordered"
        color={accent}
        theme={{ mode: resolvedTheme, accent, borderRadius: 12 }}
      />
      {status ? (
        <span className={status === "met" ? "kpi-status met" : "kpi-status not-met"}>
          {status === "met" ? "Target met" : "Target not met"}
        </span>
      ) : null}
    </div>
  );
}
