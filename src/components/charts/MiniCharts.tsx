"use client";

import { Chart } from "@munachi-me/numviz/react";
import { useTheme } from "@/lib/providers/ThemeProvider";

export function HistogramPreview({ values, label, height = 220 }: { readonly values: readonly number[]; readonly label: string; readonly height?: number }) {
  const { resolvedTheme } = useTheme();
  return (
    <Chart
      type="histogram"
      data={values.map((value) => ({ value }))}
      y="value"
      height={height}
      ariaLabel={`Distribution of ${label}`}
      xAxis={{ title: label }}
      yAxis={{ title: "Rows" }}
      theme={{ mode: resolvedTheme, accent: "#4f46e5", borderRadius: 8, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    />
  );
}

export function FrequencyPreview({
  values,
  label,
  height = 240,
}: {
  readonly values: readonly { readonly value: string; readonly count: number }[];
  readonly label: string;
  readonly height?: number;
}) {
  const { resolvedTheme } = useTheme();
  return (
    <Chart
      type="horizontal-bar"
      data={values.map((item) => ({ label: item.value || "(blank)", count: item.count }))}
      x="label"
      y="count"
      height={height}
      ariaLabel={`Most frequent values in ${label}`}
      xAxis={{ title: "Rows" }}
      yAxis={{ title: label }}
      theme={{ mode: resolvedTheme, accent: "#4f46e5", borderRadius: 8, fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    />
  );
}
