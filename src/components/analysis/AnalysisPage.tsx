"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Calculator,
  ChevronDown,
  ChevronUp,
  Database,
  Download,
  GitCompare,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { computeKpi, correlation, describeCategorical, describeColumn, runAnalysis } from "@/lib/analytics/numiq";
import { suggestAnalyses, suggestKpis } from "@/lib/analytics/suggestions";
import { formatValue, safeFileName } from "@/lib/analytics/format";
import { isNumericType } from "@/lib/engine/dataTypes";
import { analysisReportMarkdown, buildAnalysisReport } from "@/lib/engine/reporting";
import type { AnalysisDefinition, AnalysisResult, KpiDefinition, Measure } from "@/lib/engine/types";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useDialogs } from "@/lib/providers/DialogProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { downloadJson, downloadText } from "@/lib/utils";
import { toCsv } from "@/lib/analytics/chartExport";
import { Button, Card, EmptyState, Field, InlineAlert, Input, PageHeader, SectionHeader, Select, StatCard, Tabs } from "@/components/ui/primitives";
import { ConditionEditor } from "@/components/clean/ConditionEditor";
import { DataTableView } from "@/components/charts/DataTableView";
import { FrequencyPreview, HistogramPreview } from "@/components/charts/MiniCharts";
import { NoDataset } from "@/components/shared/NoDataset";
import { PartEditor } from "./PartEditor";

const blankDefinition = (): AnalysisDefinition => ({
  name: "",
  filters: [],
  filterMode: "all",
  groupBy: [],
  measures: [{ op: "count", column: "", as: "count" }],
  sortBy: "",
  sortDir: "desc",
  limit: undefined,
});

const blankKpi = (): KpiDefinition => ({
  name: "",
  description: "",
  format: "number",
  currencyCode: "USD",
  precision: 2,
  numerator: { op: "count", filters: [], mode: "all" },
  denominator: undefined,
  target: undefined,
});

const measureLabel = (measure: Measure, columns: readonly { id: string; name: string }[]): string => {
  if (measure.as) return measure.as;
  if (measure.op === "count") return "count";
  const column = columns.find((item) => item.id === measure.column);
  return `${measure.op} of ${column?.name ?? measure.column ?? ""}`;
};

function normaliseDefinition(definition: AnalysisDefinition, columns: readonly { id: string; name: string }[]): AnalysisDefinition {
  const used = new Map<string, number>();
  const measures = definition.measures.map((measure) => {
    const base = measureLabel(measure, columns);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return { ...measure, as: count ? `${base} (${count + 1})` : base };
  });
  return {
    ...definition,
    measures,
    limit: definition.limit && definition.limit > 0 ? definition.limit : undefined,
    sortBy: definition.sortBy || undefined,
  };
}

export function AnalysisPage() {
  const { dataset, ready, missing } = useActiveDataset();
  if (!ready) return <div className="page"><Card><span className="muted">Loading dataset…</span></Card></div>;
  if (!dataset) return <NoDataset title="Analysis" missing={missing} />;
  return <AnalysisWorkspace key={dataset.id} dataset={dataset} />;
}

function AnalysisWorkspace({ dataset }: { readonly dataset: NonNullable<ReturnType<typeof useActiveDataset>["dataset"]> }) {
  const { saveAnalysis, deleteAnalysis, saveKpi, updateKpi, deleteKpi } = useWorkspace();
  const { toast } = useToast();
  const dialogs = useDialogs();
  const [definition, setDefinition] = useState<AnalysisDefinition>(blankDefinition);
  const [limitInput, setLimitInput] = useState("");
  const [output, setOutput] = useState<{ readonly ok: true; readonly result: AnalysisResult; readonly definition: AnalysisDefinition } | { readonly ok: false; readonly error: string } | null>(null);
  const [kpi, setKpi] = useState<KpiDefinition>(blankKpi);
  const [editingKpiId, setEditingKpiId] = useState<string | null>(null);
  const [kpiError, setKpiError] = useState<string | null>(null);
  const [showAllRecommendations, setShowAllRecommendations] = useState(false);
  const [showAllKpiSuggestions, setShowAllKpiSuggestions] = useState(false);
  const [profileColumnId, setProfileColumnId] = useState(
    dataset.columns.find((column) => isNumericType(column.type))?.id ?? dataset.columns[0]?.id ?? "",
  );
  const [correlationX, setCorrelationX] = useState(dataset.columns.find((column) => isNumericType(column.type))?.id ?? "");
  const [correlationY, setCorrelationY] = useState(dataset.columns.filter((column) => isNumericType(column.type))[1]?.id ?? dataset.columns.find((column) => isNumericType(column.type))?.id ?? "");
  const [tab, setTab] = useState("recommended");

  const numericColumns = dataset.columns.filter((column) => isNumericType(column.type));
  const recommendations = useMemo(() => suggestAnalyses(dataset), [dataset]);
  const kpiSuggestions = useMemo(() => suggestKpis(dataset), [dataset]);
  const profileColumn = dataset.columns.find((column) => column.id === profileColumnId) ?? dataset.columns[0];
  const profileStats = profileColumn ? describeColumn(dataset, profileColumn.id) : null;
  const profileCategorical = profileColumn && ["categorical", "text", "boolean"].includes(profileColumn.type) ? describeCategorical(dataset, profileColumn.id, 5) : null;
  const numericValues = profileColumn && isNumericType(profileColumn.type)
    ? (dataset.data[profileColumn.id] ?? []).filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    : [];
  const correlationResult = correlationX && correlationY ? correlation(dataset, correlationX, correlationY) : null;

  const update = (patch: Partial<AnalysisDefinition>): void => setDefinition((current) => ({ ...current, ...patch }));

  const run = (candidate: AnalysisDefinition = definition): void => {
    try {
      const normalised = normaliseDefinition({ ...candidate, limit: candidate.limit ?? (limitInput ? Number(limitInput) : undefined) }, dataset.columns);
      if (normalised.measures.some((measure) => measure.op !== "count" && !measure.column)) {
        throw new Error("Choose a column for every measure.");
      }
      setOutput({ ok: true, result: runAnalysis(dataset, normalised), definition: normalised });
    } catch (error) {
      setOutput({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  };

  const load = (analysis: AnalysisDefinition): void => {
    const next = { ...analysis, limit: analysis.limit ?? undefined, sortBy: analysis.sortBy ?? "" };
    setDefinition(next);
    setLimitInput(analysis.limit ? String(analysis.limit) : "");
    run(next);
    setTab("build");
  };

  const save = (): void => {
    if (!definition.name.trim()) {
      setOutput({ ok: false, error: "Name the analysis before saving it." });
      return;
    }
    try {
      const normalised = normaliseDefinition({ ...definition, limit: limitInput ? Number(limitInput) : undefined }, dataset.columns);
      const result = runAnalysis(dataset, normalised);
      saveAnalysis(dataset.id, { ...normalised, name: definition.name.trim() });
      setOutput({ ok: true, result, definition: normalised });
      toast(`Saved analysis “${definition.name.trim()}”.`, "success");
    } catch (error) {
      setOutput({ ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  };

  const submitKpi = (): void => {
    try {
      if (!kpi.name.trim()) throw new Error("Name the KPI.");
      const candidate: KpiDefinition = {
        ...kpi,
        name: kpi.name.trim(),
        precision: Number(kpi.precision ?? 2),
        currencyCode: kpi.currencyCode || "USD",
        denominator: kpi.denominator,
        target: kpi.target,
      };
      computeKpi(dataset, candidate);
      if (editingKpiId) updateKpi(dataset.id, editingKpiId, { ...candidate, id: editingKpiId });
      else saveKpi(dataset.id, candidate);
      setKpi(blankKpi());
      setEditingKpiId(null);
      setKpiError(null);
      toast(editingKpiId ? "KPI updated." : "KPI saved.", "success");
    } catch (error) {
      setKpiError(error instanceof Error ? error.message : "This KPI definition is invalid.");
    }
  };

  const editKpi = (saved: KpiDefinition): void => {
    setEditingKpiId(saved.id ?? null);
    setKpi({ ...saved, numerator: { ...saved.numerator }, denominator: saved.denominator ? { ...saved.denominator } : undefined });
    setKpiError(null);
    document.getElementById("kpi-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const resultColumns = output?.ok
    ? output.result.columns.map((column) => ({
        key: column,
        label: output.result.groupBy.includes(column) ? dataset.columns.find((item) => item.id === column)?.name ?? column : column,
      }))
    : [];
  const resultRows = output?.ok
    ? output.result.rows.map((row) => output.result.columns.map((column) => row[column] ?? null))
    : [];

  const exportResults = (): void => {
    if (!output?.ok) return;
    const labels = Object.fromEntries(resultColumns.map((column) => [column.key, column.label]));
    downloadText(toCsv(output.result.columns, output.result.rows, labels), `${safeFileName(output.definition.name)}.csv`, "text/csv;charset=utf-8;");
    toast("Exported analysis results as CSV.", "success");
  };

  const exportReport = (format: "json" | "md"): void => {
    if (!output?.ok) return;
    const report = buildAnalysisReport({ dataset, definition: output.definition, result: output.result });
    if (format === "json") downloadJson(report, `${safeFileName(output.definition.name)}-report.json`);
    else downloadText(analysisReportMarkdown(report), `${safeFileName(output.definition.name)}-report.md`, "text/markdown;charset=utf-8;");
    toast(`Exported analysis report as ${format.toUpperCase()}.`, "success");
  };

  const previewKpi = (): string => {
    try {
      return computeKpi(dataset, { ...kpi, precision: Number(kpi.precision ?? 2), currencyCode: kpi.currencyCode || "USD" }).formatted;
    } catch {
      return "—";
    }
  };

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Analysis"]}
        title={dataset.name}
        description="Profile columns, compare groups, build reusable KPIs and export reproducible analysis reports."
        actions={
          <>
            <Link href={`/app/clean/${dataset.id}`} className="btn btn-secondary btn-md"><SlidersHorizontal size={15} aria-hidden /> Clean data</Link>
            <Link href={`/app/visualizations/${dataset.id}`} className="btn btn-primary btn-md"><BarChart3 size={15} aria-hidden /> Charts <ArrowRight size={14} aria-hidden /></Link>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="Rows" value={dataset.rowCount.toLocaleString()} hint="After cleaning" icon={<Database size={17} aria-hidden />} />
        <StatCard label="Numeric columns" value={numericColumns.length.toLocaleString()} hint="Available for measures" icon={<Calculator size={17} aria-hidden />} tone="success" />
        <StatCard label="Saved analyses" value={dataset.analyses.length.toLocaleString()} hint="Reusable definitions" icon={<GitCompare size={17} aria-hidden />} tone="warning" />
        <StatCard label="Saved KPIs" value={dataset.kpis.length.toLocaleString()} hint="Available to charts" icon={<BarChart3 size={17} aria-hidden />} tone="neutral" />
      </div>

      <Card>
        <SectionHeader eyebrow="Recommended next steps" title="Investigate this dataset" description="Suggestions are derived from column types and data-quality checks. Nothing is saved automatically." />
        <div className="smart-suggestion-grid">
          {(showAllRecommendations ? recommendations : recommendations.slice(0, 3)).map((suggestion) => (
            <article className="smart-suggestion-card" key={suggestion.id}>
              <span className="smart-suggestion-icon">
                {suggestion.category === "Data quality" ? <ShieldCheck size={16} aria-hidden /> : suggestion.category === "Investigation" ? <GitCompare size={16} aria-hidden /> : <Sparkles size={16} aria-hidden />}
              </span>
              <span className="suggestion-type">{suggestion.category}</span>
              <h3>{suggestion.title}</h3>
              <p>{suggestion.reason}</p>
              {suggestion.action === "analysis" && suggestion.definition ? (
                <Button size="sm" onClick={() => load(suggestion.definition as AnalysisDefinition)}>{suggestion.actionLabel}</Button>
              ) : null}
              {suggestion.action === "correlation" ? (
                <Button size="sm" onClick={() => { setCorrelationX(suggestion.x ?? ""); setCorrelationY(suggestion.y ?? ""); document.getElementById("correlation-tool")?.scrollIntoView({ behavior: "smooth" }); }}>{suggestion.actionLabel}</Button>
              ) : null}
              {suggestion.action === "chart" ? <Link href={`/app/visualizations/builder/${dataset.id}`} className="btn btn-secondary btn-sm">Open chart builder</Link> : null}
              {suggestion.action === "dataset" || suggestion.action === "clean" ? (
                <Link href={suggestion.action === "clean" ? `/app/clean/${dataset.id}` : `/app/datasets/${dataset.id}`} className="btn btn-secondary btn-sm">{suggestion.actionLabel}</Link>
              ) : null}
            </article>
          ))}
        </div>
        {recommendations.length > 3 ? (
          <Button size="sm" onClick={() => setShowAllRecommendations((value) => !value)}>
            {showAllRecommendations ? "Show less" : `Show all ${recommendations.length}`} {showAllRecommendations ? <ChevronUp size={14} aria-hidden /> : <ChevronDown size={14} aria-hidden />}
          </Button>
        ) : null}
      </Card>

      <Card>
        <SectionHeader eyebrow="Explore" title="Column profile and correlation" description="Numiq computes the descriptive statistics and Pearson correlation below." />
        <Tabs
          label="Exploration tools"
          value={tab === "recommended" || tab === "build" ? "profile" : tab}
          onChange={setTab}
          tabs={[
            { id: "profile", label: "Column profile" },
            { id: "correlation", label: "Correlation" },
          ]}
        />
        {tab !== "correlation" ? (
          <div className="stack">
            <Field label="Column">
              <Select value={profileColumnId} onChange={(event) => setProfileColumnId(event.target.value)}>
                {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name} · {column.type}</option>)}
              </Select>
            </Field>
            {profileColumn && profileStats ? (
              <>
                <div className="profile-grid">
                  {[
                    ["Valid values", profileStats.count],
                    ["Missing", profileStats.missing],
                    ["Distinct", profileStats.distinct],
                    ...(isNumericType(profileColumn.type)
                      ? [
                          ["Mean", profileStats.mean],
                          ["Median", profileStats.median],
                          ["Min", profileStats.min],
                          ["Max", profileStats.max],
                          ["Std. deviation", profileStats.stdDev],
                          ["Q1 / Q3", profileStats.q1 === null ? "—" : `${formatValue(profileStats.q1)} / ${formatValue(profileStats.q3)}`],
                        ]
                      : []),
                  ].map(([label, value]) => (
                    <div className="profile-stat" key={String(label)}>
                      <span>{label}</span>
                      <strong>{formatValue(value)}</strong>
                    </div>
                  ))}
                </div>
                {numericValues.length ? <HistogramPreview values={numericValues} label={profileColumn.name} /> : null}
                {profileCategorical?.top.length ? <FrequencyPreview values={profileCategorical.top} label={profileColumn.name} /> : null}
                {profileColumn.type === "identifier" ? (
                  <p className="muted small">This column looks like an identifier (high cardinality), so a frequency chart would not be informative.</p>
                ) : null}
              </>
            ) : null}
          </div>
        ) : (
          <div className="stack" id="correlation-tool">
            <div className="form-grid">
              <Field label="X column">
                <Select value={correlationX} onChange={(event) => setCorrelationX(event.target.value)}>
                  {numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </Select>
              </Field>
              <Field label="Y column">
                <Select value={correlationY} onChange={(event) => setCorrelationY(event.target.value)}>
                  {numericColumns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </Select>
              </Field>
            </div>
            {correlationResult ? (
              correlationResult.r === null ? (
                <InlineAlert tone="warning">{correlationResult.warnings.join(" ")}</InlineAlert>
              ) : (
                <div className="profile-grid">
                  <div className="profile-stat"><span>Pearson r</span><strong>{correlationResult.r.toFixed(4)}</strong></div>
                  <div className="profile-stat"><span>Complete pairs</span><strong>{correlationResult.n.toLocaleString()}</strong></div>
                  <div className="profile-stat"><span>p-value</span><strong>{correlationResult.p === null ? "—" : correlationResult.p < 0.0001 ? "< 0.0001" : correlationResult.p.toFixed(4)}</strong></div>
                  <div className="profile-stat"><span>Strength</span><strong>{Math.abs(correlationResult.r) >= 0.7 ? "Strong" : Math.abs(correlationResult.r) >= 0.4 ? "Moderate" : "Weak"}</strong></div>
                </div>
              )
            ) : <p className="muted small">Choose two numeric columns to compute Pearson correlation.</p>}
            <InlineAlert tone="info">Correlation measures association, not causation. Numiq reports the coefficient and pair count; the p-value uses its Student-t distribution.</InlineAlert>
          </div>
        )}
      </Card>

      <Card id="kpi-editor">
        <SectionHeader
          eyebrow="Reusable metric"
          title={editingKpiId ? `Edit KPI: ${kpi.name || "Untitled"}` : "Define a KPI"}
          description="A KPI is one aggregate or a ratio of two aggregates, each with its own filters."
          actions={editingKpiId ? <Button size="sm" onClick={() => { setEditingKpiId(null); setKpi(blankKpi()); }}>Cancel editing</Button> : undefined}
        />
        <div className="kpi-editor">
          <div className="stack">
            <div className="form-grid">
              <Field label="KPI name"><Input value={kpi.name} onChange={(event) => setKpi({ ...kpi, name: event.target.value })} placeholder="e.g. Total revenue" /></Field>
              <Field label="Description" optional><Input value={kpi.description ?? ""} onChange={(event) => setKpi({ ...kpi, description: event.target.value })} placeholder="What does this metric tell you?" /></Field>
            </div>
            <PartEditor dataset={dataset} title="Primary value" part={kpi.numerator} onChange={(numerator) => setKpi({ ...kpi, numerator })} />
            <label className="check">
              <input
                type="checkbox"
                checked={Boolean(kpi.denominator)}
                onChange={(event) => setKpi({ ...kpi, denominator: event.target.checked ? { op: "count", filters: [], mode: "all" } : undefined })}
              />
              Calculate a ratio or rate
            </label>
            {kpi.denominator ? <PartEditor dataset={dataset} title="Denominator" part={kpi.denominator} onChange={(denominator) => setKpi({ ...kpi, denominator })} /> : null}
            <div className="form-grid">
              <Field label="Value format">
                <Select value={kpi.format} onChange={(event) => setKpi({ ...kpi, format: event.target.value as KpiDefinition["format"] })}>
                  <option value="number">Number</option>
                  <option value="percent">Percentage</option>
                  <option value="currency">Currency</option>
                </Select>
              </Field>
              {kpi.format === "currency" ? (
                <Field label="Currency">
                  <Select value={kpi.currencyCode ?? "USD"} onChange={(event) => setKpi({ ...kpi, currencyCode: event.target.value })}>
                    {["USD", "NGN", "GBP", "EUR", "INR", "CAD", "AUD", "JPY"].map((code) => <option key={code} value={code}>{code}</option>)}
                  </Select>
                </Field>
              ) : null}
              <Field label="Decimal places">
                <Select value={String(kpi.precision ?? 2)} onChange={(event) => setKpi({ ...kpi, precision: Number(event.target.value) })}>
                  {Array.from({ length: 11 }, (_, index) => <option key={index} value={index}>{index}</option>)}
                </Select>
              </Field>
              <Field label="Target value" optional>
                <Input
                  type="number"
                  step="any"
                  value={kpi.target?.value ?? ""}
                  onChange={(event) => setKpi({ ...kpi, target: event.target.value === "" ? undefined : { value: Number(event.target.value), direction: kpi.target?.direction ?? "higher" } })}
                  placeholder="Set a goal"
                />
              </Field>
              <Field label="Target direction">
                <Select value={kpi.target?.direction ?? "higher"} onChange={(event) => setKpi({ ...kpi, target: kpi.target ? { ...kpi.target, direction: event.target.value as "higher" | "lower" } : undefined })}>
                  <option value="higher">Higher is better</option>
                  <option value="lower">Lower is better</option>
                </Select>
              </Field>
            </div>
            {kpiError ? <InlineAlert tone="error">{kpiError}</InlineAlert> : null}
            <div className="row">
              <Button variant="primary" onClick={submitKpi}>{editingKpiId ? "Save changes" : "Save KPI"}</Button>
              <span className="muted small">Saved KPIs keep their IDs, so report references stay intact.</span>
            </div>
          </div>
          <aside className="kpi-preview">
            <span className="eyebrow">Live preview</span>
            <span className="muted small">{kpi.name.trim() || "Your KPI name"}</span>
            <strong className="kpi-preview-value">{previewKpi()}</strong>
            {kpi.description ? <p className="muted small">{kpi.description}</p> : null}
            <span className="muted small">{dataset.name} · {kpi.denominator ? "Ratio" : kpi.numerator.op}</span>
          </aside>
        </div>
        <div className="stack" style={{ marginTop: 18 }}>
          <div className="row-between">
            <strong>Saved KPIs</strong>
            <span className="muted small">{dataset.kpis.length} saved</span>
          </div>
          {dataset.kpis.length ? (
            <div className="smart-suggestion-grid">
              {dataset.kpis.map((saved) => {
                let formatted = "—";
                try { formatted = computeKpi(dataset, saved).formatted; } catch { formatted = "—"; }
                return (
                  <article className="smart-suggestion-card" key={saved.id}>
                    <span className="suggestion-type">KPI</span>
                    <h3>{saved.name}</h3>
                    <p>{saved.description || `${saved.format} metric`}</p>
                    <strong>{formatted}</strong>
                    <div className="row">
                      <Button size="sm" onClick={() => editKpi(saved)}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => void dialogs.confirm(`Delete KPI “${saved.name}”?`, { title: "Delete KPI", confirmText: "Delete", tone: "warning" }).then((confirmed) => { if (confirmed && saved.id) { deleteKpi(dataset.id, saved.id); toast("KPI deleted.", "success"); } })}>
                        <Trash2 size={13} aria-hidden />
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : <p className="muted small">No KPIs yet. Define one above or add a suggestion below.</p>}
        </div>
        {kpiSuggestions.length ? (
          <div className="stack" style={{ marginTop: 18 }}>
            <div className="row-between">
              <strong>Suggested KPIs</strong>
              {kpiSuggestions.length > 2 ? <Button size="sm" onClick={() => setShowAllKpiSuggestions((value) => !value)}>{showAllKpiSuggestions ? "Show less" : `Show all ${kpiSuggestions.length}`}</Button> : null}
            </div>
            <div className="smart-suggestion-grid">
              {(showAllKpiSuggestions ? kpiSuggestions : kpiSuggestions.slice(0, 2)).map((suggestion) => (
                <article className="smart-suggestion-card" key={`${suggestion.name}-${suggestion.numerator.column ?? "rows"}`}>
                  <span className="smart-suggestion-icon"><BarChart3 size={16} aria-hidden /></span>
                  <h3>{suggestion.name}</h3>
                  <p>{suggestion.description}</p>
                  <Button size="sm" onClick={() => { saveKpi(dataset.id, { name: suggestion.name, description: suggestion.description, format: suggestion.format, numerator: suggestion.numerator, denominator: suggestion.denominator }); toast(`Added KPI “${suggestion.name}”.`, "success"); }}>
                    <Plus size={13} aria-hidden /> Add KPI
                  </Button>
                </article>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <Card>
        <SectionHeader eyebrow="Group and compare" title="Build a reusable summary" description="Choose dimensions, measures, filters and sort order. Numiq performs the aggregation." />
        <div className="stack">
          <div className="field">
            <span className="field-label">Group by</span>
            <div className="check-grid">
              {dataset.columns.map((column) => (
                <label className="check" key={column.id}>
                  <input
                    type="checkbox"
                    checked={definition.groupBy.includes(column.id)}
                    onChange={(event) => update({ groupBy: event.target.checked ? [...definition.groupBy, column.id] : definition.groupBy.filter((id) => id !== column.id) })}
                  />
                  {column.name}
                </label>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">Measures</span>
            <div className="stack">
              {definition.measures.map((measure, index) => (
                <div className="measure-editor" key={index}>
                  <div className="condition-row">
                    <Select aria-label="Operation" value={measure.op} onChange={(event) => update({ measures: definition.measures.map((item, position) => position === index ? { ...item, op: event.target.value as Measure["op"], as: "" } : item) })}>
                      {["count", "countNonMissing", "distinct", "sum", "avg", "min", "max", "median"].map((operation) => <option key={operation} value={operation}>{operation}</option>)}
                    </Select>
                    {measure.op !== "count" ? (
                      <Select aria-label="Measure column" value={measure.column ?? ""} onChange={(event) => update({ measures: definition.measures.map((item, position) => position === index ? { ...item, column: event.target.value, as: "" } : item) })}>
                        <option value="">Choose column</option>
                        {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                      </Select>
                    ) : null}
                    {definition.measures.length > 1 ? (
                      <Button variant="ghost" size="icon" aria-label="Remove measure" onClick={() => update({ measures: definition.measures.filter((_, position) => position !== index) })}><X size={14} aria-hidden /></Button>
                    ) : null}
                  </div>
                  <details>
                    <summary className="muted small">Measure filters {measure.filters?.length ? `(${measure.filters.length})` : ""}</summary>
                    <ConditionEditor columns={dataset.columns} value={measure.filters ?? []} onChange={(filters) => update({ measures: definition.measures.map((item, position) => position === index ? { ...item, filters } : item) })} />
                  </details>
                </div>
              ))}
              <Button size="sm" onClick={() => update({ measures: [...definition.measures, { op: "sum", column: "", as: "", filters: [], filterMode: "all" }] })}>
                <Plus size={13} aria-hidden /> Add measure
              </Button>
            </div>
          </div>

          <details>
            <summary className="muted small">Overall filters {definition.filters.length ? `(${definition.filters.length})` : ""}</summary>
            <ConditionEditor columns={dataset.columns} value={definition.filters} onChange={(filters) => update({ filters })} />
          </details>

          <div className="form-grid">
            <Field label="Sort by">
              <Select value={definition.sortBy ?? ""} onChange={(event) => update({ sortBy: event.target.value })}>
                <option value="">None</option>
                {[...definition.groupBy, ...definition.measures.map((measure) => measureLabel(measure, dataset.columns))].map((column) => <option key={column} value={column}>{column}</option>)}
              </Select>
            </Field>
            <Field label="Direction">
              <Select value={definition.sortDir ?? "desc"} onChange={(event) => update({ sortDir: event.target.value as "asc" | "desc" })}>
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </Select>
            </Field>
            <Field label="Top N" optional>
              <Input type="number" min={1} value={limitInput} onChange={(event) => { setLimitInput(event.target.value); update({ limit: event.target.value ? Number(event.target.value) : undefined }); }} placeholder="All groups" />
            </Field>
            <Field label="Analysis name">
              <Input value={definition.name} onChange={(event) => update({ name: event.target.value })} placeholder="Name to save" />
            </Field>
          </div>

          <div className="row">
            <Button variant="primary" onClick={() => run()}><Calculator size={15} aria-hidden /> Run analysis</Button>
            <Button onClick={save}>Save analysis</Button>
          </div>
        </div>
      </Card>

      {output ? (
        output.ok ? (
          <Card>
            <SectionHeader
              eyebrow="Results"
              title={output.definition.name || "Analysis result"}
              description={`Based on ${output.result.rowsUsed.toLocaleString()} of ${output.result.rowsTotal.toLocaleString()} rows.`}
              actions={
                <>
                  <Button size="sm" onClick={exportResults} disabled={!output.result.rows.length}><Download size={14} aria-hidden /> CSV</Button>
                  <Button size="sm" onClick={() => exportReport("json")}>JSON report</Button>
                  <Button size="sm" onClick={() => exportReport("md")}>Markdown</Button>
                </>
              }
            />
            {output.result.warnings.map((warning) => <InlineAlert key={warning} tone="warning">{warning}</InlineAlert>)}
            {output.result.rows.length ? (
              <DataTableView columns={resultColumns} rows={resultRows} pageSize={12} />
            ) : (
              <EmptyState title="No rows matched" description="Loosen the filters or choose a different measure." />
            )}
          </Card>
        ) : (
          <InlineAlert tone="error" title="Analysis could not run">{output.error}</InlineAlert>
        )
      ) : null}

      <Card>
        <SectionHeader eyebrow="Your work" title="Saved analyses" description="Load a previous definition or remove analyses you no longer need." />
        {dataset.analyses.length ? (
          <ul className="list-plain">
            {dataset.analyses.map((analysis) => (
              <li className="list-row" key={analysis.id}>
                <button type="button" className="link-button" onClick={() => load(analysis)}>{analysis.name}</button>
                <span className="muted small">
                  {analysis.groupBy.length ? `by ${analysis.groupBy.map((id) => dataset.columns.find((column) => column.id === id)?.name ?? id).join(", ")}` : "overall"}
                  {" · "}
                  {analysis.measures.map((measure) => measure.as).join(", ")}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Delete analysis ${analysis.name}`}
                  onClick={() => void dialogs.confirm(`Delete analysis “${analysis.name}”?`, { title: "Delete analysis", confirmText: "Delete", tone: "warning" }).then((confirmed) => { if (confirmed && analysis.id) { deleteAnalysis(dataset.id, analysis.id); toast("Analysis deleted.", "success"); } })}
                >
                  <Trash2 size={14} aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : <p className="muted small">Nothing saved yet. Run an analysis, name it, and save it.</p>}
      </Card>
    </div>
  );
}
