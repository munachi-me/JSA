"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Copy,
  Download,
  FileCode2,
  FileJson,
  Filter,
  LayoutDashboard,
  Plus,
  Printer,
  Rows3,
  Settings2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { buildChartData } from "@/lib/analytics/chartData";
import { buildDashboardHtml } from "@/lib/analytics/dashboardExport";
import { normalizeSpec } from "@/lib/analytics/chartSpec";
import { computeKpi } from "@/lib/analytics/numiq";
import { generateInsights } from "@/lib/analytics/insights";
import {
  addComponent,
  compactLayout,
  controlConditions,
  duplicateComponent,
  filterKind,
  makeDashboard,
  removeComponent,
  selectOptions,
  setLayout,
  updateComponent,
  validateDashboard,
  type FilterValues,
} from "@/lib/engine/dashboard";
import type { ChartData, ChartSpec, DashboardComponent, DashboardComponentType, DashboardDoc, FilterCondition, Insight, KpiDefinition } from "@/lib/engine/types";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useDialogs } from "@/lib/providers/DialogProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { clamp, downloadJson, downloadText } from "@/lib/utils";
import { Button, Card, EmptyState, Field, InlineAlert, PageHeader, SectionHeader, Select, StatCard } from "@/components/ui/primitives";
import { ChartView } from "@/components/charts/ChartView";
import { KpiCard } from "@/components/charts/KpiCard";
import { InsightCard } from "@/components/insights/InsightCard";
import { NoDataset } from "@/components/shared/NoDataset";

export function DashboardsPage() {
  const { dataset, ready, missing } = useActiveDataset();
  if (!ready) return <div className="page"><Card><span className="muted">Loading dashboards…</span></Card></div>;
  if (!dataset) return <NoDataset title="Dashboards" missing={missing} />;
  return <DashboardsWorkspace key={dataset.id} dataset={dataset} />;
}

function DashboardsWorkspace({ dataset }: { readonly dataset: NonNullable<ReturnType<typeof useActiveDataset>["dataset"]> }) {
  const { saveDashboard, deleteDashboard, importBundle } = useWorkspace();
  const { toast } = useToast();
  const dialogs = useDialogs();
  const [selectedId, setSelectedId] = useState<string | null>(dataset.dashboards[0]?.id ?? null);
  const [filterValues, setFilterValues] = useState<FilterValues>({});
  const [addType, setAddType] = useState<DashboardComponentType>("chart");
  const [addConfigId, setAddConfigId] = useState(dataset.visualizations[0]?.id ?? "");
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(false);
  const importInput = useRef<HTMLInputElement>(null);

  const dashboard = dataset.dashboards.find((item) => item.id === selectedId) ?? dataset.dashboards[0] ?? null;
  const conditions = useMemo(() => (dashboard ? controlConditions(dataset, dashboard.components, filterValues) : []), [dataset, dashboard, filterValues]);
  const liveInsights = useMemo(() => generateInsights(dataset, dataset.insightOptions).insights, [dataset]);
  const filterComponents = dashboard?.components.filter((component) => component.type === "filter") ?? [];
  const widgets = dashboard?.components.filter((component) => component.type !== "filter") ?? [];
  const savedInsights = dataset.insights.filter((item) => item.status === "saved" && item.insight);

  const rename = async (): Promise<void> => {
    if (!dashboard) return;
    const title = await dialogs.prompt("Dashboard title", dashboard.title, { title: "Rename dashboard", confirmText: "Save" });
    if (title === null) return;
    saveDashboard(dataset.id, { ...dashboard, title: title.trim() || dashboard.title, updatedAt: new Date().toISOString() });
  };

  const create = async (): Promise<void> => {
    const title = await dialogs.prompt("Name the new dashboard.", "Untitled dashboard", { title: "New dashboard", confirmText: "Create" });
    if (title === null) return;
    const next = makeDashboard({ title: title.trim() || "Untitled dashboard", description: "", datasetId: dataset.id });
    saveDashboard(dataset.id, next);
    setSelectedId(next.id);
    setShowAdd(false);
    toast("Dashboard created.", "success");
  };

  const remove = async (target: DashboardDoc): Promise<void> => {
    const confirmed = await dialogs.confirm(`Delete dashboard “${target.title}”? Charts and KPIs stay in the workspace.`, {
      title: "Delete dashboard",
      confirmText: "Delete dashboard",
      tone: "warning",
    });
    if (!confirmed) return;
    deleteDashboard(dataset.id, target.id);
    if (selectedId === target.id) setSelectedId(null);
    toast("Dashboard deleted.", "success");
  };

  const add = (): void => {
    if (!dashboard) return;
    try {
      let next = dashboard;
      if (addType === "chart" || addType === "table") {
        const viz = dataset.visualizations.find((item) => item.id === addConfigId) ?? dataset.visualizations[0];
        if (!viz) throw new Error("Save a chart first, then add it to a dashboard.");
        next = addComponent(dashboard, addType, { vizId: viz.id }, viz.title || "Chart");
      } else if (addType === "kpi") {
        const kpi = dataset.kpis.find((item) => item.id === addConfigId) ?? dataset.kpis[0];
        if (!kpi) throw new Error("Create a KPI on the Analysis page first.");
        next = addComponent(dashboard, "kpi", { kpiId: kpi.id }, kpi.name);
      } else if (addType === "filter") {
        const column = dataset.columns.find((item) => item.id === addConfigId) ?? dataset.columns[0];
        if (!column) throw new Error("This dataset has no columns.");
        next = addComponent(dashboard, "filter", { column: column.id }, `Filter: ${column.name}`);
      } else if (addType === "insight") {
        const saved = savedInsights[0];
        if (!saved?.insight) throw new Error("Save an insight first, then add it to a dashboard.");
        next = addComponent(dashboard, "insight", { insightId: saved.id }, saved.insight.title);
      } else {
        next = addComponent(dashboard, "text", { text: "Add context for this dashboard." }, "Text");
      }
      saveDashboard(dataset.id, next);
      setShowAdd(false);
      toast("Component added.", "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error), "error");
    }
  };

  const changeTitle = async (component: DashboardComponent): Promise<void> => {
    if (!dashboard) return;
    const title = await dialogs.prompt("Component title", component.title ?? "", { title: "Rename component", confirmText: "Save" });
    if (title === null) return;
    saveDashboard(dataset.id, updateComponent(dashboard, component.id, { title }));
  };

  const changeText = async (component: DashboardComponent): Promise<void> => {
    if (!dashboard) return;
    const text = await dialogs.prompt("Text content", component.config.text ?? "", { title: "Edit text", confirmText: "Save" });
    if (text === null) return;
    saveDashboard(dataset.id, updateComponent(dashboard, component.id, { config: { text } }));
  };

  const move = (component: DashboardComponent, dx: number, dy: number): void => {
    if (!dashboard) return;
    saveDashboard(
      dataset.id,
      setLayout(dashboard, component.id, {
        x: clamp(component.layout.x + dx, 0, dashboard.columns - component.layout.w),
        y: Math.max(0, component.layout.y + dy),
        w: component.layout.w,
        h: component.layout.h,
      }),
    );
  };

  const resize = (component: DashboardComponent, w: number): void => {
    if (!dashboard) return;
    saveDashboard(dataset.id, setLayout(dashboard, component.id, { ...component.layout, w }));
  };

  const exportDashboard = (): void => {
    if (!dashboard) return;
    const vizIds = new Set(dashboard.components.map((component) => component.config.vizId).filter((id): id is string => Boolean(id)));
    const kpiIds = new Set(dashboard.components.map((component) => component.config.kpiId).filter((id): id is string => Boolean(id)));
    const visualizations = dataset.visualizations.filter((viz) => vizIds.has(viz.id ?? ""));
    const analysisIds = new Set(visualizations.map((viz) => (viz.source.kind === "analysis" ? viz.source.analysisId : "")).filter(Boolean));
    const analyses = dataset.analyses.filter((analysis) => analysisIds.has(analysis.id ?? ""));
    const kpis = dataset.kpis.filter((kpi) => kpiIds.has(kpi.id ?? ""));
    downloadJson({ schema: "jsa.dashboard-bundle", schemaVersion: 1, dashboard, visualizations, analyses, kpis }, `${dashboard.title.replace(/[^\w.-]+/g, "-")}-dashboard.json`);
    toast("Dashboard bundle exported.", "success");
  };

  const exportHtml = (): void => {
    if (!dashboard) return;
    try {
      const html = buildDashboardHtml(dashboard, dataset, filterValues);
      downloadText(html, `${dashboard.title.replace(/[^\w.-]+/g, "-")}-dashboard.html`, "text/html;charset=utf-8;");
      toast("Dashboard HTML exported.", "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not export this dashboard as HTML.", "error");
    }
  };

  const importDashboard = async (file: File | undefined): Promise<void> => {
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { dashboard?: DashboardDoc; visualizations?: ChartSpec[]; analyses?: unknown[]; kpis?: KpiDefinition[] };
      if (!parsed.dashboard) throw new Error("This file does not contain a dashboard.");
      const validated = validateDashboard(parsed.dashboard);
      if (!validated.ok || !validated.dashboard) throw new Error(validated.errors.join(" "));
      const vizMap = new Map<string, string>();
      const kpiMap = new Map<string, string>();
      const visualizations: ChartSpec[] = [];
      for (const viz of parsed.visualizations ?? []) {
        const oldId = viz.id ?? "";
        const existing = dataset.visualizations.find((item) => item.id === oldId);
        const newId = existing ? oldId : `viz${Date.now().toString(36)}${visualizations.length}`;
        vizMap.set(oldId, newId);
        if (!existing) visualizations.push({ ...viz, id: newId });
      }
      const kpis: KpiDefinition[] = [];
      for (const kpi of parsed.kpis ?? []) {
        const oldId = kpi.id ?? "";
        const existing = dataset.kpis.find((item) => item.id === oldId);
        const newId = existing ? oldId : `kpi${Date.now().toString(36)}${kpis.length}`;
        kpiMap.set(oldId, newId);
        if (!existing) kpis.push({ ...kpi, id: newId });
      }
      const dashboardId = dataset.dashboards.some((item) => item.id === validated.dashboard?.id) ? `dash${Date.now().toString(36)}` : validated.dashboard.id;
      const imported: DashboardDoc = {
        ...validated.dashboard,
        id: dashboardId,
        title: `${validated.dashboard.title} (imported)`,
        components: validated.dashboard.components.map((component) => ({
          ...component,
          id: `cmp${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          config: {
            ...component.config,
            ...(component.config.vizId && vizMap.get(component.config.vizId) ? { vizId: vizMap.get(component.config.vizId) } : {}),
            ...(component.config.kpiId && kpiMap.get(component.config.kpiId) ? { kpiId: kpiMap.get(component.config.kpiId) } : {}),
          },
        })),
      };
      importBundle(dataset.id, {
        dashboard: imported,
        visualizations,
        kpis,
        analyses: (parsed.analyses ?? []) as never,
      });
      setSelectedId(imported.id);
      toast("Dashboard imported.", "success");
    } catch (error) {
      toast(error instanceof Error ? error.message : "Could not import that dashboard file.", "error");
    }
  };

  if (!dashboard) {
    return (
      <div className="page">
        <PageHeader breadcrumb={["Workspace", "Dashboards"]} title={dataset.name} description="Combine charts, KPIs, text and filters into a single view." actions={<Button variant="primary" onClick={() => void create()}><Plus size={15} aria-hidden /> New dashboard</Button>} />
        <EmptyState
          icon={<LayoutDashboard size={22} aria-hidden />}
          title="No dashboards yet"
          description="Create a dashboard, then add saved charts, KPIs, filters and saved insights. Dashboards store references, so they update when the data changes."
          action={<Button variant="primary" onClick={() => void create()}><Plus size={15} aria-hidden /> Create your first dashboard</Button>}
        />
        <input ref={importInput} type="file" accept=".json" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void importDashboard(file); }} />
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Dashboards"]}
        title={dashboard.title}
        description={dashboard.description || "A live view of saved charts, KPIs, filters and insights."}
        actions={
          <>
            <Button onClick={() => void create()}><Plus size={15} aria-hidden /> New</Button>
            <Button onClick={() => { setEditing(true); setShowAdd((value) => !value); }}><Settings2 size={15} aria-hidden /> Add component</Button>
            <Button onClick={() => setEditing((value) => !value)}>{editing ? "Done editing" : "Edit layout"}</Button>
            <Button onClick={exportDashboard}><Download size={15} aria-hidden /> Export</Button>
            <Button onClick={exportHtml}><FileCode2 size={15} aria-hidden /> HTML</Button>
            <Button onClick={() => importInput.current?.click()}><Upload size={15} aria-hidden /> Import</Button>
            <Button onClick={() => window.print()}><Printer size={15} aria-hidden /> Print</Button>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="Components" value={dashboard.components.length.toLocaleString()} hint="Charts, KPIs, filters, text" icon={<LayoutDashboard size={17} aria-hidden />} />
        <StatCard label="Charts" value={widgets.filter((component) => component.type === "chart" || component.type === "table").length.toLocaleString()} hint="Live from saved charts" icon={<BarChart3 size={17} aria-hidden />} tone="success" />
        <StatCard label="Filters" value={filterComponents.length.toLocaleString()} hint={conditions.length ? `${conditions.length} active` : "None active"} icon={<Filter size={17} aria-hidden />} tone="warning" />
        <StatCard label="Rows in view" value={dataset.rowCount.toLocaleString()} hint="After cleaning" icon={<Rows3 size={17} aria-hidden />} tone="neutral" />
      </div>

      <Card>
        <SectionHeader
          eyebrow="Workspace"
          title="Dashboards"
          description="Switch dashboards, rename the current one, or remove it."
          actions={
            <>
              <Select aria-label="Select dashboard" value={dashboard.id} onChange={(event) => { setSelectedId(event.target.value); setFilterValues({}); }}>
                {dataset.dashboards.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </Select>
              <Button size="sm" onClick={() => void rename()}><Settings2 size={14} aria-hidden /> Rename</Button>
              <Button size="sm" variant="ghost" aria-label="Delete dashboard" onClick={() => void remove(dashboard)}><Trash2 size={14} aria-hidden /></Button>
            </>
          }
        />
        {filterComponents.length ? (
          <div className="dashboard-filter-bar">
            {filterComponents.map((component) => {
              const column = dataset.columns.find((item) => item.id === component.config.column);
              if (!column) return <InlineAlert key={component.id} tone="warning">A filter points to a missing column.</InlineAlert>;
              const kind = filterKind(column);
              const value = filterValues[component.id] ?? {};
              if (kind === "select") {
                const options = selectOptions(dataset, column.id, 300);
                return (
                  <Field key={component.id} label={column.name} className="filter-field">
                    <Select value={value.value ?? ""} onChange={(event) => setFilterValues((current) => ({ ...current, [component.id]: { ...value, value: event.target.value } }))}>
                      <option value="">All values</option>
                      {options.options.map((option) => <option key={option} value={option}>{option}</option>)}
                    </Select>
                    {options.truncated ? <span className="field-hint">Showing {options.options.length} of {options.total.toLocaleString()} values.</span> : null}
                  </Field>
                );
              }
              if (kind === "range") {
                return (
                  <Field key={component.id} label={`${column.name} range`} className="filter-field">
                    <div className="row">
                      <input className="input" type="number" placeholder="Min" value={value.value ?? ""} onChange={(event) => setFilterValues((current) => ({ ...current, [component.id]: { ...value, value: event.target.value } }))} aria-label={`Minimum ${column.name}`} />
                      <input className="input" type="number" placeholder="Max" value={value.value2 ?? ""} onChange={(event) => setFilterValues((current) => ({ ...current, [component.id]: { ...value, value2: event.target.value } }))} aria-label={`Maximum ${column.name}`} />
                    </div>
                  </Field>
                );
              }
              return (
                <Field key={component.id} label={column.name} className="filter-field">
                  <div className="row">
                    <input className="input" type="date" value={value.value ?? ""} onChange={(event) => setFilterValues((current) => ({ ...current, [component.id]: { ...value, value: event.target.value } }))} aria-label={`${column.name} from`} />
                    <input className="input" type="date" value={value.value2 ?? ""} onChange={(event) => setFilterValues((current) => ({ ...current, [component.id]: { ...value, value2: event.target.value } }))} aria-label={`${column.name} to`} />
                  </div>
                </Field>
              );
            })}
            {conditions.length ? <Button size="sm" onClick={() => setFilterValues({})}>Clear filters</Button> : null}
          </div>
        ) : <p className="muted small">No filters on this dashboard. Add a filter component to control every chart and KPI at once.</p>}
        {showAdd ? (
          <div className="dashboard-add-bar">
            <Field label="Component">
              <Select value={addType} onChange={(event) => { const next = event.target.value as DashboardComponentType; setAddType(next); setAddConfigId(next === "chart" || next === "table" ? dataset.visualizations[0]?.id ?? "" : next === "kpi" ? dataset.kpis[0]?.id ?? "" : next === "filter" ? dataset.columns[0]?.id ?? "" : ""); }}>
                <option value="chart">Chart</option>
                <option value="table">Table</option>
                <option value="kpi">KPI</option>
                <option value="filter">Filter</option>
                <option value="text">Text</option>
                <option value="insight">Saved insight</option>
              </Select>
            </Field>
            {addType === "chart" || addType === "table" ? (
              <Field label="Saved chart"><Select value={addConfigId} onChange={(event) => setAddConfigId(event.target.value)}>{dataset.visualizations.map((viz) => <option key={viz.id} value={viz.id}>{viz.title || "Untitled chart"}</option>)}</Select></Field>
            ) : null}
            {addType === "kpi" ? <Field label="KPI"><Select value={addConfigId} onChange={(event) => setAddConfigId(event.target.value)}>{dataset.kpis.map((kpi) => <option key={kpi.id} value={kpi.id}>{kpi.name}</option>)}</Select></Field> : null}
            {addType === "filter" ? <Field label="Filter column"><Select value={addConfigId} onChange={(event) => setAddConfigId(event.target.value)}>{dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}</Select></Field> : null}
            <Button variant="primary" onClick={add}><Plus size={14} aria-hidden /> Add</Button>
            <Button variant="ghost" onClick={() => setShowAdd(false)}><X size={14} aria-hidden /> Cancel</Button>
          </div>
        ) : null}
        {dashboard.components.length && editing ? (
          <div className="dashboard-toolbar">
            <Button size="sm" onClick={() => { saveDashboard(dataset.id, compactLayout(dashboard)); toast("Layout compacted.", "success"); }}>Compact layout</Button>
            <span className="muted small">Use the arrow controls on each component to reposition it. The layout is stored in this browser.</span>
          </div>
        ) : null}
      </Card>

      {widgets.length ? (
        <div className="dashboard-grid" style={{ gridAutoRows: `${dashboard.rowHeight}px` }}>
          {widgets.map((component) => (
            <DashboardWidget
              key={component.id}
              dataset={dataset}
              dashboard={dashboard}
              component={component}
              conditions={conditions}
              insights={liveInsights}
              editing={editing}
              onMove={move}
              onResize={resize}
              onRemove={() => { saveDashboard(dataset.id, removeComponent(dashboard, component.id)); toast("Component removed.", "success"); }}
              onDuplicate={() => saveDashboard(dataset.id, duplicateComponent(dashboard, component.id))}
              onChangeTitle={() => void changeTitle(component)}
              onChangeText={() => void changeText(component)}
              onChangeConfig={(config) => saveDashboard(dataset.id, updateComponent(dashboard, component.id, { config }))}
            />
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={<LayoutDashboard size={22} aria-hidden />}
            title="This dashboard is empty"
            description="Add a chart, KPI, filter, text block or saved insight. Components are live: they recalculate from the current dataset."
            action={<Button variant="primary" onClick={() => { setEditing(true); setShowAdd(true); }}><Plus size={15} aria-hidden /> Add your first component</Button>}
          />
        </Card>
      )}

      <input ref={importInput} type="file" accept=".json" hidden onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; void importDashboard(file); }} />
    </div>
  );
}

function DashboardWidget({
  dataset,
  dashboard,
  component,
  conditions,
  insights,
  editing,
  onMove,
  onResize,
  onRemove,
  onDuplicate,
  onChangeTitle,
  onChangeText,
  onChangeConfig,
}: {
  readonly dataset: NonNullable<ReturnType<typeof useActiveDataset>["dataset"]>;
  readonly dashboard: DashboardDoc;
  readonly component: DashboardComponent;
  readonly conditions: readonly FilterCondition[];
  readonly insights: readonly Insight[];
  readonly editing: boolean;
  readonly onMove: (component: DashboardComponent, dx: number, dy: number) => void;
  readonly onResize: (component: DashboardComponent, w: number) => void;
  readonly onRemove: () => void;
  readonly onDuplicate: () => void;
  readonly onChangeTitle: () => void;
  readonly onChangeText: () => void;
  readonly onChangeConfig: (config: DashboardComponent["config"]) => void;
}) {
  const viz = dataset.visualizations.find((item) => item.id === component.config.vizId);
  const kpi = dataset.kpis.find((item) => item.id === component.config.kpiId);
  const insight = insights.find((item) => item.id === component.config.insightId) ?? dataset.insights.find((item) => item.id === component.config.insightId)?.insight;
  const height = Math.max(150, component.layout.h * dashboard.rowHeight - (editing ? 118 : 68));
  let body: ReactNode = null;

  if (component.type === "chart" || component.type === "table") {
    if (!viz) {
      body = <InlineAlert tone="warning">This component points to a chart that no longer exists. Choose another chart in its settings.</InlineAlert>;
    } else {
      let spec: ChartSpec | null = null;
      let data: ChartData | null = null;
      let errorMessage: string | null = null;
      try {
        spec = normalizeSpec(dataset, { ...viz, type: component.type === "table" ? "table" : viz.type, filters: [...viz.filters, ...conditions] });
        data = buildChartData(dataset, spec);
      } catch (error) {
        errorMessage = error instanceof Error ? error.message : "This chart could not be rendered.";
      }
      if (errorMessage) body = <InlineAlert tone="warning">{errorMessage}</InlineAlert>;
      else if (spec && data) body = <ChartView data={data} spec={spec} height={height} />;
    }
  } else if (component.type === "kpi") {
    if (!kpi) {
      body = <InlineAlert tone="warning">This component points to a KPI that no longer exists.</InlineAlert>;
    } else {
      const filteredKpi: KpiDefinition = {
        ...kpi,
        numerator: { ...kpi.numerator, filters: [...kpi.numerator.filters, ...conditions] },
        denominator: kpi.denominator ? { ...kpi.denominator, filters: [...kpi.denominator.filters, ...conditions] } : undefined,
      };
      const result = computeKpi(dataset, filteredKpi);
      body = <KpiCard name={kpi.name} description={kpi.description} value={result.value} formatted={result.formatted} status={result.status} format={kpi.format} currency={kpi.currencyCode} precision={kpi.precision} />;
    }
  } else if (component.type === "text") {
    body = <div className="dashboard-widget-text">{component.config.text || "No text yet."}</div>;
  } else if (component.type === "insight") {
    body = insight ? <InsightCard insight={insight} /> : <InlineAlert tone="warning">This insight is no longer available. Restore it from the Insights page.</InlineAlert>;
  }

  return (
    <article
      className="dashboard-widget"
      style={{ gridColumn: `${component.layout.x + 1} / span ${component.layout.w}`, gridRow: `${component.layout.y + 1} / span ${component.layout.h}` }}
    >
      <header className="dashboard-widget-header">
        <strong title={component.title}>{component.title || component.type}</strong>
        {editing ? (
          <div className="dashboard-widget-controls">
            <Button variant="ghost" size="icon" aria-label="Move component up" onClick={() => onMove(component, 0, -1)}><ArrowUp size={13} aria-hidden /></Button>
            <Button variant="ghost" size="icon" aria-label="Move component down" onClick={() => onMove(component, 0, 1)}><ArrowDown size={13} aria-hidden /></Button>
            <Button variant="ghost" size="icon" aria-label="Move component left" onClick={() => onMove(component, -1, 0)}><ArrowLeft size={13} aria-hidden /></Button>
            <Button variant="ghost" size="icon" aria-label="Move component right" onClick={() => onMove(component, 1, 0)}><ArrowRight size={13} aria-hidden /></Button>
            <Button variant="ghost" size="icon" aria-label="Rename component" onClick={onChangeTitle}><Settings2 size={13} aria-hidden /></Button>
            {component.type === "text" ? <Button variant="ghost" size="icon" aria-label="Edit text" onClick={onChangeText}><FileJson size={13} aria-hidden /></Button> : null}
            <Button variant="ghost" size="icon" aria-label="Duplicate component" onClick={onDuplicate}><Copy size={13} aria-hidden /></Button>
            <Button variant="ghost" size="icon" aria-label="Remove component" onClick={onRemove}><Trash2 size={13} aria-hidden /></Button>
          </div>
        ) : null}
      </header>
      {editing && (component.type === "chart" || component.type === "table") ? (
        <div className="dashboard-widget-config">
          <Select aria-label="Chart reference" value={component.config.vizId ?? ""} onChange={(event) => onChangeConfig({ vizId: event.target.value })}>
            {dataset.visualizations.map((item) => <option key={item.id} value={item.id}>{item.title || "Untitled chart"}</option>)}
          </Select>
          <Select aria-label="Component width" value={String(component.layout.w)} onChange={(event) => onResize(component, Number(event.target.value))}>
            {[2, 3, 4, 5, 6, 8, 9, 12].map((width) => <option key={width} value={width}>{width} / 12 wide</option>)}
          </Select>
        </div>
      ) : null}
      {editing && component.type === "kpi" ? (
        <div className="dashboard-widget-config">
          <Select aria-label="KPI reference" value={component.config.kpiId ?? ""} onChange={(event) => onChangeConfig({ kpiId: event.target.value })}>
            {dataset.kpis.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
        </div>
      ) : null}
      <div className="dashboard-widget-body">{body}</div>
    </article>
  );
}
