"use client";

import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Calculator,
  Database,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lightbulb,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { buildChartData } from "@/lib/analytics/chartData";
import { makeSpec, normalizeSpec } from "@/lib/analytics/chartSpec";
import { generateInsights, defaultMeasureOps } from "@/lib/analytics/insights";
import { isNumericType } from "@/lib/engine/dataTypes";
import { addComponent } from "@/lib/engine/dashboard";
import type { Insight } from "@/lib/engine/types";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { Button, Card, EmptyState, InlineAlert, PageHeader, SectionHeader, Select, StatCard, Tabs } from "@/components/ui/primitives";
import { ChartView } from "@/components/charts/ChartView";
import { InsightCard } from "@/components/insights/InsightCard";
import { NoDataset } from "@/components/shared/NoDataset";

export function InsightsPage() {
  const { dataset, ready, missing } = useActiveDataset();
  if (!ready) return <div className="page"><Card><span className="muted">Loading insights…</span></Card></div>;
  if (!dataset) return <NoDataset title="Insights" missing={missing} />;
  return <InsightsWorkspace key={dataset.id} dataset={dataset} />;
}

function InsightsWorkspace({ dataset }: { readonly dataset: NonNullable<ReturnType<typeof useActiveDataset>["dataset"]> }) {
  const { setInsightStatus, setInsightOptions, saveViz, saveDashboard } = useWorkspace();
  const { toast } = useToast();
  const [tab, setTab] = useState("active");
  const [kind, setKind] = useState("all");
  const [targetDashboardId, setTargetDashboardId] = useState(dataset.dashboards[0]?.id ?? "");

  const report = useMemo(() => generateInsights(dataset, dataset.insightOptions), [dataset]);
  const numericColumns = dataset.columns.filter((column) => isNumericType(column.type));
  const defaults = useMemo(() => defaultMeasureOps(dataset), [dataset]);
  const status = (id: string) => dataset.insights.find((item) => item.id === id);
  const live = new Map(report.insights.map((insight) => [insight.id, insight]));
  const newCount = report.insights.filter((insight) => !status(insight.id)).length;
  const savedCount = dataset.insights.filter((item) => item.status === "saved").length;
  const dismissedCount = dataset.insights.filter((item) => item.status === "dismissed").length;
  const qualityCount = report.insights.filter((insight) => insight.kind === "quality").length;

  const list: Insight[] =
    tab === "active"
      ? report.insights.filter((insight) => !status(insight.id))
      : tab === "dismissed"
        ? report.insights.filter((insight) => status(insight.id)?.status === "dismissed")
        : dataset.insights
            .filter((item) => item.status === "saved" && item.insight)
            .map((item) => live.get(item.id) ?? (item.insight as Insight));
  const shown = list.filter((insight) => kind === "all" || insight.kind === kind);

  const saveChart = (insight: Insight): void => {
    if (!insight.chartSpec) return;
    const spec = normalizeSpec(dataset, makeSpec({ ...insight.chartSpec, title: insight.title, description: insight.description }));
    saveViz(dataset.id, { ...spec, id: `viz${Date.now().toString(36)}` });
    toast(`Saved “${insight.title}” as a chart.`, "success");
  };

  const addToDashboard = (insight: Insight): void => {
    const dashboard = dataset.dashboards.find((item) => item.id === targetDashboardId) ?? dataset.dashboards[0];
    if (!dashboard) {
      toast("Create a dashboard first.", "error");
      return;
    }
    if (status(insight.id)?.status !== "saved") setInsightStatus(dataset.id, insight.id, "saved", insight);
    saveDashboard(dataset.id, addComponent(dashboard, "insight", { insightId: insight.id }));
    toast(`Added “${insight.title}” to ${dashboard.title}.`, "success");
  };

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Insights"]}
        title={dataset.name}
        description={`Rule-based findings calculated from ${dataset.rowCount.toLocaleString()} cleaned rows. Every finding carries its evidence and limitations.`}
        actions={
          <>
            <Link href={`/dataset/${dataset.id}`} className="btn btn-secondary btn-md"><Database size={15} aria-hidden /> Dataset explorer</Link>
            <Link href={`/analysis/${dataset.id}`} className="btn btn-primary btn-md"><Calculator size={15} aria-hidden /> Analysis <ArrowRight size={14} aria-hidden /></Link>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="New findings" value={newCount.toLocaleString()} hint="Ready for review" icon={<Lightbulb size={17} aria-hidden />} />
        <StatCard label="Saved insights" value={savedCount.toLocaleString()} hint="Kept in your library" icon={<BookmarkCheck size={17} aria-hidden />} tone="success" />
        <StatCard label="Dismissed" value={dismissedCount.toLocaleString()} hint="Hidden from new findings" icon={<EyeOff size={17} aria-hidden />} tone="warning" />
        <StatCard label="Quality signals" value={qualityCount.toLocaleString()} hint="Potential data issues" icon={<ShieldCheck size={17} aria-hidden />} tone="danger" />
      </div>

      <Card>
        <SectionHeader eyebrow="Settings" title="Numeric summary method" description="Totals suit additive columns such as units or revenue. Averages suit rates and per-unit values." />
        {numericColumns.length ? (
          <div className="form-grid">
            {numericColumns.map((column) => (
              <label className="field" key={column.id}>
                <span className="field-label">{column.name}</span>
                <Select
                  aria-label={`Summary method for ${column.name}`}
                  value={dataset.insightOptions.measureOps?.[column.id] ?? defaults[column.id] ?? "sum"}
                  onChange={(event) =>
                    setInsightOptions(dataset.id, {
                      ...dataset.insightOptions,
                      measureOps: { ...(dataset.insightOptions.measureOps ?? {}), [column.id]: event.target.value as "sum" | "mean" },
                    })
                  }
                >
                  <option value="sum">Total</option>
                  <option value="mean">Average</option>
                </Select>
              </label>
            ))}
          </div>
        ) : <p className="muted small">This dataset has no numeric columns.</p>}
      </Card>

      <Card>
        <SectionHeader
          eyebrow="Findings workspace"
          title="Explore insights"
          description="Review patterns, save useful findings, or add them to a dashboard."
          actions={
            <>
              <Tabs
                label="Insight status"
                value={tab}
                onChange={setTab}
                tabs={[
                  { id: "active", label: "New", count: newCount },
                  { id: "saved", label: "Saved", count: savedCount },
                  { id: "dismissed", label: "Dismissed", count: dismissedCount },
                ]}
              />
              <Select aria-label="Filter insights by type" value={kind} onChange={(event) => setKind(event.target.value)}>
                <option value="all">All types</option>
                <option value="fact">Observed</option>
                <option value="association">Association</option>
                <option value="quality">Data quality</option>
              </Select>
              {dataset.dashboards.length ? (
                <Select aria-label="Target dashboard" value={targetDashboardId} onChange={(event) => setTargetDashboardId(event.target.value)}>
                  {dataset.dashboards.map((dashboard) => <option key={dashboard.id} value={dashboard.id}>{dashboard.title}</option>)}
                </Select>
              ) : null}
            </>
          }
        />

        {report.skipped.length ? (
          <details className="insight-skipped">
            <summary>Why some checks were skipped ({report.skipped.length})</summary>
            {report.skipped.map((reason) => <p className="muted small" key={reason}>{reason}</p>)}
          </details>
        ) : null}

        {shown.length === 0 ? (
          <EmptyState
            icon={<Sparkles size={22} aria-hidden />}
            title={tab === "active" ? "No new insights found" : tab === "saved" ? "No saved insights yet" : "No dismissed insights"}
            description={
              tab === "active"
                ? "Numiq did not find a pattern that meets its thresholds in this data. That is a valid result: small or uniform datasets may have nothing notable to report."
                : tab === "saved"
                  ? "Save a useful finding to keep it here and add it to dashboards."
                  : "Dismissed findings stay here so you can restore them whenever you need."
            }
          />
        ) : (
          <div className="stack">
            {shown.map((insight) => {
              const savedStatus = status(insight.id)?.status;
              const stale = tab === "saved" && !live.has(insight.id);
              let preview = null;
              if (insight.chartSpec) {
                try {
                  const spec = normalizeSpec(dataset, makeSpec({ ...insight.chartSpec, title: insight.title }));
                  preview = <ChartView data={buildChartData(dataset, spec)} spec={spec} height={220} />;
                } catch {
                  preview = null;
                }
              }
              return (
                <InsightCard
                  key={insight.id}
                  insight={insight}
                  note={stale ? "This saved insight is not detected in the current data (it may have changed after cleaning). The text below is a snapshot." : null}
                  chartPreview={preview}
                  actions={
                    <>
                      {savedStatus === "saved" ? (
                        <Button size="sm" onClick={() => setInsightStatus(dataset.id, insight.id, null)}><BookmarkCheck size={14} aria-hidden /> Unsave</Button>
                      ) : (
                        <Button size="sm" onClick={() => setInsightStatus(dataset.id, insight.id, "saved", insight)}><Bookmark size={14} aria-hidden /> Save</Button>
                      )}
                      {savedStatus === "dismissed" ? (
                        <Button size="sm" onClick={() => setInsightStatus(dataset.id, insight.id, null)}><Eye size={14} aria-hidden /> Restore</Button>
                      ) : savedStatus !== "saved" ? (
                        <Button size="sm" onClick={() => setInsightStatus(dataset.id, insight.id, "dismissed")}><EyeOff size={14} aria-hidden /> Dismiss</Button>
                      ) : null}
                      {insight.chartSpec ? <Button size="sm" onClick={() => saveChart(insight)}><BarChart3 size={14} aria-hidden /> Save as chart</Button> : null}
                      <Button size="sm" onClick={() => addToDashboard(insight)} disabled={!dataset.dashboards.length}><LayoutDashboard size={14} aria-hidden /> Add to dashboard</Button>
                    </>
                  }
                />
              );
            })}
          </div>
        )}

        {report.truncated > 0 && tab === "active" ? <p className="muted small">{report.truncated} lower-priority insight{report.truncated === 1 ? "" : "s"} not shown.</p> : null}
        {!dataset.dashboards.length ? <InlineAlert tone="info">Create a dashboard on the <Link href={`/dashboards/${dataset.id}`} className="link-button">Dashboards page</Link> to add findings to it.</InlineAlert> : null}
      </Card>
    </div>
  );
}
