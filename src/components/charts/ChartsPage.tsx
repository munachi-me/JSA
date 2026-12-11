"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BarChart3, Database, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { buildChartData } from "@/lib/analytics/chartData";
import { typeInfo } from "@/lib/analytics/chartRegistry";
import { normalizeSpec } from "@/lib/analytics/chartSpec";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useDialogs } from "@/lib/providers/DialogProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { Badge, Button, Card, EmptyState, PageHeader, SectionHeader, StatCard } from "@/components/ui/primitives";
import { ChartView } from "@/components/charts/ChartView";
import { NoDataset } from "@/components/shared/NoDataset";

export function ChartsPage() {
  const { dataset, ready, missing } = useActiveDataset();
  const { deleteViz } = useWorkspace();
  const { toast } = useToast();
  const dialogs = useDialogs();
  const router = useRouter();
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () =>
      dataset
        ? dataset.visualizations.filter((viz) =>
            `${viz.title} ${viz.description} ${typeInfo(viz.type)?.label ?? viz.type}`.toLowerCase().includes(query.trim().toLowerCase()),
          )
        : [],
    [dataset, query],
  );

  if (!ready) return <div className="page"><Card><span className="muted">Loading charts…</span></Card></div>;
  if (!dataset) return <NoDataset title="Visualizations" missing={missing} />;

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Charts"]}
        title={dataset.name}
        description="Manage saved visualizations, inspect live previews, and build new views from the cleaned data."
        actions={
          <>
            <Link href={`/app/visualizations/builder/${dataset.id}`} className="btn btn-primary btn-md"><Plus size={15} aria-hidden /> Build chart <ArrowRight size={14} aria-hidden /></Link>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="Saved charts" value={dataset.visualizations.length.toLocaleString()} hint="In this workspace" icon={<BarChart3 size={17} aria-hidden />} />
        <StatCard label="Rows available" value={dataset.rowCount.toLocaleString()} hint="After cleaning" icon={<Database size={17} aria-hidden />} tone="success" />
        <StatCard label="Chart types used" value={new Set(dataset.visualizations.map((viz) => viz.type)).size.toLocaleString()} hint={`Of ${Object.keys(typeInfo as object).length || 12} supported`} icon={<BarChart3 size={17} aria-hidden />} tone="warning" />
      </div>

      <Card>
        <SectionHeader
          eyebrow="Chart library"
          title="Saved visualizations"
          description="Previews use the current dataset and Numviz. Open a chart to edit it."
          actions={
            dataset.visualizations.length ? (
              <label className="search-field">
                <Search size={15} aria-hidden />
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search charts…" aria-label="Search saved charts" />
              </label>
            ) : undefined
          }
        />
        {dataset.visualizations.length === 0 ? (
          <EmptyState
            icon={<BarChart3 size={22} aria-hidden />}
            title="Your chart library is ready"
            description="Create your first visualization from the current dataset. Preview it, adjust the settings, and save it for reuse in reports."
            action={<Link href={`/app/visualizations/builder/${dataset.id}`} className="btn btn-primary btn-md"><Plus size={15} aria-hidden /> Build your first chart</Link>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Search size={22} aria-hidden />} title="No matching charts" description="Try a different search term." action={<Button size="sm" onClick={() => setQuery("")}>Clear search</Button>} />
        ) : (
          <div className="grid grid-2">
            {filtered.map((viz) => {
              const spec = normalizeSpec(dataset, viz);
              let preview = null;
              try {
                preview = buildChartData(dataset, spec);
              } catch {
                preview = null;
              }
              return (
                <article className="card chart-library-card" key={viz.id}>
                  <div className="row-between">
                    <div className="row">
                      <Badge tone="accent">{typeInfo(viz.type)?.label ?? viz.type}</Badge>
                      <strong>{viz.title || "Untitled chart"}</strong>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete chart ${viz.title || "Untitled chart"}`}
                      onClick={() => void dialogs.confirm(`Delete chart “${viz.title || "Untitled chart"}”?`, { title: "Delete chart", confirmText: "Delete", tone: "warning" }).then((confirmed) => { if (confirmed && viz.id) { deleteViz(dataset.id, viz.id); toast("Chart deleted.", "success"); } })}
                    >
                      <Trash2 size={14} aria-hidden />
                    </Button>
                  </div>
                  <div className="chart-library-preview">
                    {preview ? <ChartView data={preview} spec={spec} height={240} /> : <div className="inline-alert inline-alert-warning">Preview unavailable. Open the chart to fix its configuration.</div>}
                  </div>
                  <p className="muted small">{viz.description || "Saved visualization ready to reuse in a report."}</p>
                  <div className="row">
                    <Button size="sm" variant="primary" onClick={() => router.push(`/app/visualizations/builder/${dataset.id}?chart=${encodeURIComponent(viz.id ?? "")}`)}>Edit chart</Button>
                    <Link href={`/app/reports/${dataset.id}`} className="btn btn-secondary btn-sm">Open reports</Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
