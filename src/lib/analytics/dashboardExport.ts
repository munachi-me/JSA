"use client";

import { createChart, createMetric, createTable } from "@munachi-me/numviz";
import type { ChartConfig, TableColumnConfig } from "@munachi-me/numviz";
import { buildChartData } from "@/lib/analytics/chartData";
import { normalizeSpec } from "@/lib/analytics/chartSpec";
import { computeKpi } from "@/lib/analytics/numiq";
import { buildChartConfig } from "@/lib/analytics/numvizConfig";
import { controlConditions, type FilterValues } from "@/lib/engine/dashboard";
import type { ChartData, ChartSpec, DashboardComponent, DashboardDoc, Insight, KpiDefinition, WorkspaceDataset } from "@/lib/engine/types";

const escapeHtml = (value: unknown): string =>
  String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);

function withHost<T>(render: (host: HTMLDivElement) => T): T {
  const host = document.createElement("div");
  host.style.position = "absolute";
  host.style.left = "-100000px";
  host.style.top = "0";
  host.style.width = "720px";
  document.body.appendChild(host);
  try {
    return render(host);
  } finally {
    host.remove();
  }
}

function chartSvg(config: ChartConfig): string {
  return withHost((host) => {
    const chart = createChart(config).render(host);
    const svg = chart.toSVG();
    chart.destroy();
    return svg;
  });
}

function tableHtml(data: Extract<ChartData, { kind: "table" }>): string {
  const columns: TableColumnConfig[] = data.columns.map((column) => ({
    key: column.id,
    label: column.name,
    align: column.numeric ? "right" : "left",
  }));
  return withHost((host) => {
    const table = createTable({
      data: data.rows,
      columns,
      sortable: false,
      searchable: false,
      pagination: false,
      striped: true,
      theme: { mode: "light" },
    }).render(host);
    const html = table.toHTML();
    table.destroy();
    return html;
  });
}

function kpiHtml(kpi: KpiDefinition, result: ReturnType<typeof computeKpi>): string {
  const metric = withHost((host) => {
    const instance = createMetric({
      name: kpi.name,
      title: kpi.name,
      data: result.value === null ? [] : [{ value: result.value }],
      column: "value",
      aggregation: "sum",
      description: kpi.description,
      format: kpi.format === "currency" ? "currency" : kpi.format === "percent" ? "percent" : "number",
      currency: kpi.currencyCode,
      formatOptions: { maximumFractionDigits: kpi.precision ?? 2 },
      emptyMessage: "No value",
      variant: "bordered",
      theme: { mode: "light" },
    }).render(host);
    const html = instance.element?.outerHTML ?? "";
    instance.destroy();
    return html;
  });
  return metric || `<div class="metric-fallback"><span>${escapeHtml(kpi.name)}</span><strong>${escapeHtml(result.formatted)}</strong></div>`;
}

function insightHtml(insight: Insight): string {
  const evidence = insight.evidence
    .map((item) => `<li><span>${escapeHtml(item.label)}</span><strong>${escapeHtml(item.value)}</strong></li>`)
    .join("");
  return `<div class="insight"><p class="insight-kind">${escapeHtml(insight.kind)}</p><h3>${escapeHtml(insight.title)}</h3><p>${escapeHtml(insight.description)}</p>${evidence ? `<ul class="insight-evidence">${evidence}</ul>` : ""}<p class="insight-calculation">${escapeHtml(insight.calculation)}</p></div>`;
}

function filterHtml(component: DashboardComponent, dataset: WorkspaceDataset, values: FilterValues): string {
  const column = dataset.columns.find((item) => item.id === component.config.column);
  if (!column) return `<p class="warning">A filter points to a missing column.</p>`;
  const value = values[component.id];
  const selected = [value?.value, value?.value2].filter((item): item is string => Boolean(item && item.trim()));
  return `<div class="filter"><strong>${escapeHtml(column.name)}</strong><span>${selected.length ? selected.map(escapeHtml).join(" – ") : "All values"}</span></div>`;
}

function widgetBody(component: DashboardComponent, dataset: WorkspaceDataset, conditions: ReturnType<typeof controlConditions>, values: FilterValues, insights: readonly Insight[]): string {
  if (component.type === "text") return `<div class="text-block">${escapeHtml(component.config.text || "No text.")}</div>`;
  if (component.type === "filter") return filterHtml(component, dataset, values);
  if (component.type === "insight") {
    const insight = insights.find((item) => item.id === component.config.insightId) ?? dataset.insights.find((item) => item.id === component.config.insightId)?.insight;
    return insight ? insightHtml(insight) : `<p class="warning">This insight is no longer available.</p>`;
  }

  if (component.type === "kpi") {
    const kpi = dataset.kpis.find((item) => item.id === component.config.kpiId);
    if (!kpi) return `<p class="warning">This component points to a KPI that no longer exists.</p>`;
    const filtered: KpiDefinition = {
      ...kpi,
      numerator: { ...kpi.numerator, filters: [...kpi.numerator.filters, ...conditions] },
      denominator: kpi.denominator ? { ...kpi.denominator, filters: [...kpi.denominator.filters, ...conditions] } : undefined,
    };
    return kpiHtml(kpi, computeKpi(dataset, filtered));
  }

  const viz = dataset.visualizations.find((item) => item.id === component.config.vizId);
  if (!viz) return `<p class="warning">This component points to a chart that no longer exists.</p>`;
  try {
    const spec: ChartSpec = normalizeSpec(dataset, {
      ...viz,
      type: component.type === "table" ? "table" : viz.type,
      filters: [...viz.filters, ...conditions],
    });
    const data = buildChartData(dataset, spec);
    if (data.kind === "table") return tableHtml(data);
    if (data.kind === "kpi") return kpiHtml({ name: data.name, description: data.description, format: data.format, currencyCode: data.currency, precision: data.precision, numerator: { op: "count", column: "", filters: [] } }, { value: data.value, formatted: data.formatted, warnings: [], status: data.status, numeratorRows: 0 });
    const config = buildChartConfig(data, spec, "light", Math.max(220, component.layout.h * 64 - 72));
    return config ? chartSvg(config) : `<p class="warning">This chart has no data to show.</p>`;
  } catch (error) {
    return `<p class="warning">${escapeHtml(error instanceof Error ? error.message : "This chart could not be rendered.")}</p>`;
  }
}

export function buildDashboardHtml(dashboard: DashboardDoc, dataset: WorkspaceDataset, filterValues: FilterValues = {}): string {
  const conditions = controlConditions(dataset, dashboard.components, filterValues);
  const insights = dataset.insights.filter((item) => item.status === "saved" && item.insight).map((item) => item.insight as Insight);
  const widgets = dashboard.components
    .filter((component) => component.type !== "filter")
    .map((component) => {
      const body = widgetBody(component, dataset, conditions, filterValues, insights);
      return `<article class="widget" style="grid-column: ${component.layout.x + 1} / span ${component.layout.w}; grid-row: ${component.layout.y + 1} / span ${component.layout.h};"><header><h2>${escapeHtml(component.title || component.type)}</h2><span>${escapeHtml(component.type)}</span></header><div class="widget-body">${body}</div></article>`;
    })
    .join("");

  const filterBar = dashboard.components
    .filter((component) => component.type === "filter")
    .map((component) => filterHtml(component, dataset, filterValues))
    .join("");

  return `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(dashboard.title)} · JSA</title>
<style>
:root { color-scheme: light; --bg: #fafafa; --surface: #ffffff; --border: #e4e4e7; --text: #18181b; --muted: #71717a; --accent: #4f46e5; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
.page { max-width: 1440px; margin: 0 auto; padding: 40px 32px 64px; }
.page-header { display: flex; justify-content: space-between; gap: 24px; align-items: flex-end; margin-bottom: 24px; }
.page-header h1 { margin: 0 0 6px; font-size: 28px; letter-spacing: -0.02em; }
.page-header p { margin: 0; color: var(--muted); font-size: 14px; }
.badge { border: 1px solid var(--border); border-radius: 999px; padding: 6px 10px; color: var(--muted); font-size: 12px; white-space: nowrap; }
.filter-bar { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; }
.filter { display: flex; flex-direction: column; gap: 2px; border: 1px solid var(--border); background: var(--surface); border-radius: 10px; padding: 8px 12px; font-size: 12px; }
.filter strong { font-size: 12px; }
.filter span { color: var(--muted); }
.grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-auto-rows: ${dashboard.rowHeight}px; gap: 16px; }
.widget { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; overflow: hidden; display: flex; flex-direction: column; min-width: 0; }
.widget header { display: flex; justify-content: space-between; gap: 12px; align-items: baseline; margin-bottom: 10px; }
.widget h2 { margin: 0; font-size: 13px; letter-spacing: -0.01em; }
.widget header span { color: var(--muted); font-size: 10px; text-transform: uppercase; letter-spacing: 0.08em; }
.widget-body { flex: 1; min-height: 0; overflow: auto; }
.widget-body svg { width: 100%; height: auto; max-height: 100%; }
table { width: 100%; border-collapse: collapse; font-size: 12px; }
th, td { padding: 7px 8px; border-bottom: 1px solid var(--border); text-align: left; white-space: nowrap; }
th { color: var(--muted); font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; }
.text-block { white-space: pre-wrap; line-height: 1.6; font-size: 14px; }
.insight h3 { margin: 4px 0 8px; font-size: 15px; }
.insight p { margin: 0 0 10px; color: var(--muted); font-size: 13px; line-height: 1.5; }
.insight-kind { text-transform: uppercase; letter-spacing: 0.08em; font-size: 10px !important; color: var(--accent) !important; }
.insight-evidence { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 4px; font-size: 12px; }
.insight-evidence li { display: flex; justify-content: space-between; gap: 12px; border-bottom: 1px solid var(--border); padding-bottom: 4px; }
.insight-calculation { font-size: 11px !important; }
.metric-fallback { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: var(--muted); }
.metric-fallback strong { font-size: 24px; color: var(--text); }
.warning { color: #b45309; font-size: 12px; }
footer { margin-top: 28px; color: var(--muted); font-size: 11px; }
@media (max-width: 900px) {
  .page { padding: 24px 16px 48px; }
  .page-header { align-items: flex-start; flex-direction: column; }
  .grid { display: block; }
  .widget { margin-bottom: 16px; min-height: 260px; }
}
@media print {
  body { background: #fff; }
  .page { max-width: none; padding: 0; }
  .widget { break-inside: avoid; }
}
</style>
</head>
<body>
<main class="page">
  <header class="page-header">
    <div><h1>${escapeHtml(dashboard.title)}</h1><p>${escapeHtml(dashboard.description || dataset.name)}</p></div>
    <span class="badge">JSA · ${escapeHtml(dataset.name)}</span>
  </header>
  ${filterBar ? `<div class="filter-bar">${filterBar}</div>` : ""}
  <section class="grid">${widgets || `<p class="warning">This dashboard has no components.</p>`}</section>
  <footer>Exported from JSA · ${escapeHtml(new Date().toLocaleString())} · ${escapeHtml(dataset.rowCount.toLocaleString())} rows</footer>
</main>
</body>
</html>`;
}
