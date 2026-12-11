import { describe, expect, it } from "vitest";
import { buildChartData } from "@/lib/analytics/chartData";
import { makeSpec, normalizeSpec } from "@/lib/analytics/chartSpec";
import { generateInsights } from "@/lib/analytics/insights";
import { computeKpi, correlation, describeColumn, flagOutlierValues, periodKeys, runAnalysis } from "@/lib/analytics/numiq";
import { buildChartConfig } from "@/lib/analytics/numvizConfig";
import { createDataset } from "@/lib/engine/dataset";
import { aggregate } from "@/lib/analytics/numiq";
import type { WorkspaceDataset } from "@/lib/engine/types";

const source = createDataset({
  name: "sales-test",
  header: ["region", "revenue", "units", "date"],
  rows: [
    ["North", 100, 2, "2024-01-05"],
    ["South", 200, 3, "2024-01-15"],
    ["North", 300, 5, "2024-02-05"],
    ["South", null, 4, "2024-02-15"],
  ],
});

const workspace = (dataset = source): WorkspaceDataset => ({
  ...dataset,
  sourceRowCount: dataset.rowCount,
  originalDataset: dataset,
  pipeline: { steps: [], results: [] },
  analyses: [],
  kpis: [],
  visualizations: [],
  dashboards: [],
  insights: [],
  insightOptions: {},
});

describe("Numiq-backed descriptive analytics", () => {
  it("describes a numeric column with missing values", () => {
    const stats = describeColumn(source, "c1");
    expect(stats.count).toBe(3);
    expect(stats.missing).toBe(1);
    expect(stats.sum).toBe(600);
    expect(stats.mean).toBe(200);
    expect(stats.median).toBe(200);
    expect(stats.min).toBe(100);
    expect(stats.max).toBe(300);
  });

  it("groups and aggregates through Numiq", () => {
    const result = aggregate(source, {
      groupBy: ["c0"],
      measures: [
        { op: "sum", column: "c1", as: "total" },
        { op: "count", as: "rows" },
      ],
    });
    const north = result.rows.find((row) => row.c0 === "North");
    const south = result.rows.find((row) => row.c0 === "South");
    expect(north?.total).toBe(400);
    expect(north?.rows).toBe(2);
    expect(south?.total).toBe(200);
    expect(south?.rows).toBe(2);
  });

  it("filters, sorts and limits an analysis", () => {
    const result = runAnalysis(source, {
      name: "North revenue",
      filters: [{ column: "c0", op: "eq", value: "North" }],
      filterMode: "all",
      groupBy: ["c0"],
      measures: [{ op: "sum", column: "c1", as: "total" }],
      sortBy: "total",
      sortDir: "desc",
      limit: 1,
    });
    expect(result.rowsUsed).toBe(2);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]?.total).toBe(400);
  });

  it("computes a ratio KPI", () => {
    const result = computeKpi(source, {
      name: "Revenue per row",
      format: "number",
      numerator: { op: "sum", column: "c1", filters: [], mode: "all" },
      denominator: { op: "count", filters: [], mode: "all" },
    });
    expect(result.value).toBe(150);
    expect(result.formatted).toBe("150");
  });

  it("computes Pearson correlation from complete pairs", () => {
    const result = correlation(source, "c1", "c2");
    expect(result.r).toBeCloseTo(0.9819805, 6);
    expect(result.n).toBe(3);
    expect(result.p).toBeGreaterThan(0);
  });

  it("buckets dates by month through Numiq time helpers", () => {
    const keys = periodKeys(source, "c3", "month");
    expect(keys.every((key) => key?.includes("2024"))).toBe(true);
    expect(new Set(keys).size).toBe(2);
  });

  it("flags outliers with Numiq IQR detection", () => {
    const result = flagOutlierValues([1, 2, 3, 4, 100], 1.5);
    expect(result.count).toBe(1);
    expect(result.flags[4]).toBe(true);
  });
});

describe("Numviz-ready chart data", () => {
  it("builds category data from Numiq aggregates", () => {
    const dataset = workspace();
    const spec = normalizeSpec(dataset, makeSpec({
      type: "bar",
      title: "Revenue by region",
      dimension: "c0",
      measures: [{ op: "sum", column: "c1", as: "total" }],
    }));
    const data = buildChartData(dataset, spec);
    expect(data.kind).toBe("category");
    if (data.kind !== "category") throw new Error("expected category data");
    expect(data.points).toHaveLength(2);
    expect(data.total).toBe(600);
    expect(data.points.find((point) => point.label === "North")?.value).toBe(400);
  });

  it("maps category data to a shared Numviz config", () => {
    const dataset = workspace();
    const spec = normalizeSpec(dataset, makeSpec({
      type: "bar",
      title: "Revenue by region",
      dimension: "c0",
      measures: [{ op: "sum", column: "c1", as: "total" }],
    }));
    const data = buildChartData(dataset, spec);
    const config = buildChartConfig(data, spec, "light", 320);
    expect(config?.type).toBe("bar");
    expect(config?.x).toBe("label");
    expect(config?.y).toBe("value");
    expect(config?.height).toBe(320);
    expect(config?.data).toEqual([
      { label: "North", value: 400 },
      { label: "South", value: 200 },
    ]);
  });

  it("generates evidence-based insights", () => {
    const report = generateInsights(workspace(), { minGroupSize: 1, totalCap: 10 });
    expect(report.insights.length).toBeGreaterThan(0);
    expect(report.insights.every((insight) => insight.evidence.length > 0)).toBe(true);
    expect(report.measureOps.c1).toBe("sum");
  });
});
