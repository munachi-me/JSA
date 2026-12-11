import type { ChartType } from "../engine/types";

export type ChartFamily = "category" | "scatter" | "histogram" | "table" | "kpi";

export interface ChartTypeInfo {
  readonly id: ChartType;
  readonly label: string;
  readonly family: ChartFamily;
  readonly series?: boolean;
  readonly needsSeries?: boolean;
}

export const CHART_TYPES: readonly ChartTypeInfo[] = [
  { id: "bar", label: "Bar chart", family: "category" },
  { id: "hbar", label: "Horizontal bar chart", family: "category" },
  { id: "line", label: "Line chart", family: "category", series: true },
  { id: "area", label: "Area chart", family: "category" },
  { id: "pie", label: "Pie chart", family: "category" },
  { id: "donut", label: "Donut chart", family: "category" },
  { id: "stacked", label: "Stacked bar chart", family: "category", series: true, needsSeries: true },
  { id: "grouped", label: "Grouped bar chart", family: "category", series: true, needsSeries: true },
  { id: "scatter", label: "Scatter plot", family: "scatter" },
  { id: "histogram", label: "Histogram", family: "histogram" },
  { id: "table", label: "Table", family: "table" },
  { id: "kpi", label: "KPI card", family: "kpi" },
];

export const typeInfo = (id: ChartType): ChartTypeInfo | undefined =>
  CHART_TYPES.find((chart) => chart.id === id);

export const SERIES_TYPES: readonly ChartType[] = CHART_TYPES.filter((chart) => chart.series).map((chart) => chart.id);

export const LIMITED_TYPES: readonly ChartType[] = ["bar", "hbar", "pie", "donut", "stacked", "grouped"];
