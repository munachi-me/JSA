"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ChevronUp, Download, Save, SlidersHorizontal, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { buildChartData } from "@/lib/analytics/chartData";
import { chartDataToCsv } from "@/lib/analytics/chartExport";
import { CHART_TYPES, typeInfo } from "@/lib/analytics/chartRegistry";
import { defaultSpecFor, makeSpec, normalizeSpec, suggestChartType, validateSpec } from "@/lib/analytics/chartSpec";
import { suggestCharts } from "@/lib/analytics/suggestions";
import { isDateType, isNumericType } from "@/lib/engine/dataTypes";
import type { ChartSpec, Measure, WorkspaceDataset } from "@/lib/engine/types";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { downloadText } from "@/lib/utils";
import { Badge, Button, Card, Field, InlineAlert, Input, PageHeader, SectionHeader, Select } from "@/components/ui/primitives";
import { ChartView } from "@/components/charts/ChartView";
import { ConditionEditor } from "@/components/clean/ConditionEditor";
import { NoDataset } from "@/components/shared/NoDataset";

export function ChartBuilderPage({ chartId }: { readonly chartId: string | null }) {
  const { dataset, ready, missing } = useActiveDataset();
  if (!ready) return <div className="page"><Card><span className="muted">Loading chart builder…</span></Card></div>;
  if (!dataset) return <NoDataset title="Chart builder" missing={missing} />;
  return <Builder key={`${dataset.id}-${chartId ?? "new"}`} dataset={dataset} chartId={chartId} />;
}

function Builder({ dataset, chartId }: { readonly dataset: WorkspaceDataset; readonly chartId: string | null }) {
  const { saveViz } = useWorkspace();
  const { toast } = useToast();
  const router = useRouter();
  const saved = chartId ? dataset.visualizations.find((viz) => viz.id === chartId) ?? null : null;
  const [spec, setSpec] = useState<ChartSpec>(() => (saved ? normalizeSpec(dataset, saved) : defaultSpecFor(dataset)));
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);
  const info = typeInfo(spec.type);
  const analysis = spec.source.kind === "analysis" ? dataset.analyses.find((item) => item.id === (spec.source.kind === "analysis" ? spec.source.analysisId : "")) ?? null : null;
  const dimensionColumns = analysis ? analysis.groupBy.map((id) => dataset.columns.find((column) => column.id === id)).filter((column): column is NonNullable<typeof column> => Boolean(column)) : [...dataset.columns];
  const numericColumns = dataset.columns.filter((column) => isNumericType(column.type));
  const dimension = dataset.columns.find((column) => column.id === spec.dimension);
  const hint = suggestChartType(dataset, spec);
  const validationErrors = validateSpec(dataset, spec);
  const suggestions = useMemo(() => suggestCharts(dataset), [dataset]);
  const measure = spec.measures[0];

  const preview = useMemo(() => {
    try {
      return { data: buildChartData(dataset, spec) };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  }, [dataset, spec]);

  const update = (patch: Partial<ChartSpec>): void => setSpec((current) => normalizeSpec(dataset, { ...current, ...patch }));

  const changeSource = (value: string): void => {
    if (value === "data") {
      update({ source: { kind: "data" }, measures: makeSpec().measures, dimension: "", series: "" });
      return;
    }
    update({ source: { kind: "analysis", analysisId: value }, dimension: "", series: "", measures: [{ op: "sum", column: "", as: "" }] });
  };

  const save = (asNew = false): void => {
    if (validationErrors.length) return;
    const next: ChartSpec = {
      ...spec,
      id: asNew ? undefined : spec.id,
      title: spec.title.trim() || `${dataset.name} chart`,
    };
    saveViz(dataset.id, next);
    toast(asNew ? "Saved a new chart." : "Chart saved.", "success");
    router.push(`/app/visualizations/${dataset.id}`);
  };

  const exportData = (): void => {
    if ("error" in preview || !preview.data) return;
    downloadText(chartDataToCsv(preview.data), `${(spec.title || dataset.name).replace(/[^\w.-]+/g, "-")}-chart-data.csv`, "text/csv;charset=utf-8;");
    toast("Exported plotted data as CSV.", "success");
  };

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Charts", saved ? "Edit chart" : "New chart"]}
        title={saved ? `Edit ${saved.title || "chart"}` : "Build a chart"}
        description="Configure the visualization, inspect the live Numviz preview, and save it to your chart library."
        actions={<Link href={`/app/visualizations/${dataset.id}`} className="btn btn-secondary btn-md"><ArrowLeft size={15} aria-hidden /> Back to charts</Link>}
      />

      {suggestions.length ? (
        <Card>
          <SectionHeader
            eyebrow="Smart suggestions"
            title="Charts for this dataset"
            description="Starting points based on column types. Load one into the builder and review the preview before saving."
            actions={suggestions.length > 2 ? <Button size="sm" onClick={() => setShowAllSuggestions((value) => !value)}>{showAllSuggestions ? "Show less" : `Show all ${suggestions.length}`} {showAllSuggestions ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}</Button> : undefined}
          />
          <div className="smart-suggestion-grid">
            {(showAllSuggestions ? suggestions : suggestions.slice(0, 2)).map((suggestion) => (
              <article className="smart-suggestion-card" key={suggestion.title}>
                <span className="smart-suggestion-icon"><Sparkles size={16} aria-hidden /></span>
                <span className="suggestion-type">{typeInfo(suggestion.spec.type)?.label ?? suggestion.spec.type}</span>
                <h3>{suggestion.title}</h3>
                <p>{suggestion.reason}</p>
                <Button size="sm" onClick={() => setSpec(normalizeSpec(dataset, { ...suggestion.spec, id: undefined }))}><SlidersHorizontal size={13} aria-hidden /> Use suggestion</Button>
              </article>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid grid-2">
        <Card>
          <SectionHeader eyebrow="Configure" title="Chart settings" description="Choose a type and the fields to visualize." actions={<Badge tone="accent">{info?.label ?? spec.type}</Badge>} />
          <div className="stack">
            <Field label="Title"><Input value={spec.title} onChange={(event) => setSpec({ ...spec, title: event.target.value })} /></Field>
            <Field label="Description" optional><Input value={spec.description} onChange={(event) => setSpec({ ...spec, description: event.target.value })} /></Field>
            <div className="form-grid">
              <Field label="Chart type">
                <Select value={spec.type} onChange={(event) => update({ type: event.target.value as ChartSpec["type"] })}>
                  {CHART_TYPES.map((chart) => <option key={chart.id} value={chart.id}>{chart.label}</option>)}
                </Select>
              </Field>
              {info?.family === "category" ? (
                <Field label="Data source">
                  <Select value={analysis?.id ?? "data"} onChange={(event) => changeSource(event.target.value)}>
                    <option value="data">Cleaned data</option>
                    {dataset.analyses.map((item) => <option key={item.id} value={item.id}>Analysis: {item.name}</option>)}
                  </Select>
                </Field>
              ) : null}
            </div>

            {hint ? (
              <InlineAlert tone="warning">
                Dates usually read best as a line over time. <button type="button" className="link-button" onClick={() => update({ type: hint })}>Switch to {typeInfo(hint)?.label.toLowerCase()}</button>
              </InlineAlert>
            ) : null}

            {info?.family === "category" ? (
              <>
                <div className="form-grid">
                  <Field label={spec.type === "pie" || spec.type === "donut" ? "Slices" : "Categories"}>
                    <Select value={spec.dimension} onChange={(event) => update({ dimension: event.target.value })}>
                      {dimensionColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                    </Select>
                  </Field>
                  {dimension && isDateType(dimension) && !analysis ? (
                    <Field label="Group dates by">
                      <Select value={spec.timeGrain} onChange={(event) => update({ timeGrain: event.target.value as ChartSpec["timeGrain"] })}>
                        {["day", "month", "quarter", "year"].map((grain) => <option key={grain} value={grain}>{grain}</option>)}
                      </Select>
                    </Field>
                  ) : null}
                  {info.series ? (
                    <Field label={`Split by${info.needsSeries ? "" : " (optional)"}`}>
                      <Select value={spec.series} onChange={(event) => update({ series: event.target.value })}>
                        {!info.needsSeries ? <option value="">None</option> : null}
                        {dimensionColumns.filter((column) => column.id !== spec.dimension).map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                      </Select>
                    </Field>
                  ) : null}
                </div>
                <div className="form-grid">
                  {analysis ? (
                    <Field label="Measure">
                      <Select value={measure?.as ?? ""} onChange={(event) => update({ measures: [{ op: "sum", column: "", as: event.target.value }] })}>
                        {analysis.measures.map((item) => <option key={item.as} value={item.as}>{item.as}</option>)}
                      </Select>
                    </Field>
                  ) : (
                    <>
                      <Field label="Measure">
                        <Select value={measure?.op ?? "count"} onChange={(event) => update({ measures: [{ ...(measure ?? { column: "", as: "" }), op: event.target.value as Measure["op"], as: "" }] })}>
                          {["count", "countNonMissing", "distinct", "sum", "avg", "min", "max", "median"].map((operation) => <option key={operation} value={operation}>{operation}</option>)}
                        </Select>
                      </Field>
                      {measure && measure.op !== "count" ? (
                        <Field label="Measure column">
                          <Select value={measure.column ?? ""} onChange={(event) => update({ measures: [{ ...measure, column: event.target.value, as: "" }] })}>
                            {(measure.op === "distinct" || measure.op === "countNonMissing" ? dataset.columns : numericColumns).map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                          </Select>
                        </Field>
                      ) : null}
                    </>
                  )}
                </div>
              </>
            ) : null}

            {info?.family === "scatter" ? (
              <div className="form-grid">
                <Field label="X column"><Select value={spec.x} onChange={(event) => update({ x: event.target.value })}>{numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</Select></Field>
                <Field label="Y column"><Select value={spec.y} onChange={(event) => update({ y: event.target.value })}>{numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</Select></Field>
              </div>
            ) : null}

            {info?.family === "histogram" ? (
              <div className="form-grid">
                <Field label="Column"><Select value={spec.column} onChange={(event) => update({ column: event.target.value })}>{numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</Select></Field>
                <Field label="Bins" optional><Input type="number" min={1} max={100} value={String(spec.bins)} placeholder="Auto" onChange={(event) => update({ bins: event.target.value })} /></Field>
              </div>
            ) : null}

            {info?.family === "table" ? (
              <div className="field">
                <span className="field-label">Columns (none selected = first 8)</span>
                <div className="check-grid">
                  {dataset.columns.map((column) => (
                    <label className="check" key={column.id}>
                      <input type="checkbox" checked={spec.columns.includes(column.id)} onChange={(event) => update({ columns: event.target.checked ? [...spec.columns, column.id] : spec.columns.filter((id) => id !== column.id) })} />
                      {column.name}
                    </label>
                  ))}
                </div>
              </div>
            ) : null}

            {info?.family === "kpi" ? (
              dataset.kpis.length ? (
                <Field label="KPI"><Select value={spec.kpiId} onChange={(event) => update({ kpiId: event.target.value })}>{dataset.kpis.map((kpi) => <option key={kpi.id} value={kpi.id}>{kpi.name}</option>)}</Select></Field>
              ) : (
                <InlineAlert tone="info">No KPIs defined yet. Create one on the <Link href={`/app/analysis/${dataset.id}`} className="link-button">Analysis page</Link>.</InlineAlert>
              )
            ) : null}

            {!analysis && info?.family !== "kpi" ? (
              <details>
                <summary className="muted small">Filters {spec.filters.length ? `(${spec.filters.length})` : ""}</summary>
                <ConditionEditor columns={dataset.columns} value={spec.filters} onChange={(filters) => update({ filters })} />
              </details>
            ) : null}

            {info?.family === "category" || info?.family === "table" ? (
              <div className="form-grid">
                <Field label="Sort">
                  <Select value={spec.sort.by} onChange={(event) => update({ sort: { ...spec.sort, by: event.target.value } })}>
                    <option value="auto">Automatic</option>
                    {info.family === "category" ? (
                      <>
                        <option value="value">By value</option>
                        <option value="label">By label</option>
                      </>
                    ) : (
                      dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)
                    )}
                  </Select>
                </Field>
                <Field label="Direction">
                  <Select value={spec.sort.dir} onChange={(event) => update({ sort: { ...spec.sort, dir: event.target.value as "asc" | "desc" } })}>
                    <option value="desc">Descending</option>
                    <option value="asc">Ascending</option>
                  </Select>
                </Field>
                {info.family === "category" ? (
                  <Field label="Top N" optional><Input type="number" min={1} value={String(spec.limit)} placeholder="All" onChange={(event) => update({ limit: event.target.value })} /></Field>
                ) : null}
              </div>
            ) : null}

            {info && !["table", "kpi"].includes(info.family) ? (
              <details>
                <summary className="muted small">Appearance</summary>
                <div className="stack" style={{ marginTop: 10 }}>
                  <div className="form-grid">
                    <Field label="Primary colour"><input type="color" className="color-input" value={spec.colors[0] ?? "#4f46e5"} onChange={(event) => update({ colors: [event.target.value] })} /></Field>
                    <Field label="Horizontal axis title"><Input value={spec.axis.xTitle} onChange={(event) => update({ axis: { ...spec.axis, xTitle: event.target.value } })} placeholder="Optional" /></Field>
                    <Field label="Vertical axis title"><Input value={spec.axis.yTitle} onChange={(event) => update({ axis: { ...spec.axis, yTitle: event.target.value } })} placeholder="Optional" /></Field>
                  </div>
                  <div className="row">
                    {spec.type === "line" || spec.type === "scatter" ? (
                      <label className="check"><input type="checkbox" checked={spec.axis.zeroBaseline} onChange={(event) => update({ axis: { ...spec.axis, zeroBaseline: event.target.checked } })} /> Start value axis at zero</label>
                    ) : null}
                    <label className="check"><input type="checkbox" checked={spec.legend} onChange={(event) => update({ legend: event.target.checked })} /> Show legend</label>
                    <label className="check"><input type="checkbox" checked={spec.showValues} onChange={(event) => update({ showValues: event.target.checked })} /> Show data values</label>
                  </div>
                </div>
              </details>
            ) : null}

            {validationErrors.length ? (
              <InlineAlert tone="warning" title="Finish configuring this chart before saving">
                <ul className="plain-list">{validationErrors.map((error) => <li key={error}>{error}</li>)}</ul>
              </InlineAlert>
            ) : null}

            <div className="row">
              <Button variant="primary" onClick={() => save(false)} disabled={validationErrors.length > 0}><Save size={15} aria-hidden /> {spec.id ? "Update chart" : "Save chart"}</Button>
              {spec.id ? <Button onClick={() => save(true)} disabled={validationErrors.length > 0}>Save as new</Button> : null}
              <Button onClick={exportData} disabled={"error" in preview || !preview.data}><Download size={15} aria-hidden /> Export plotted data</Button>
            </div>
          </div>
        </Card>

        <Card>
          <SectionHeader eyebrow="Live preview" title={spec.title.trim() || "Your chart"} description="Updates as you adjust the settings." actions={<Badge tone="success">Live</Badge>} />
          {"error" in preview ? <InlineAlert tone="error">{preview.error}</InlineAlert> : preview.data ? <ChartView data={preview.data} spec={spec} height={380} /> : null}
        </Card>
      </div>
    </div>
  );
}
