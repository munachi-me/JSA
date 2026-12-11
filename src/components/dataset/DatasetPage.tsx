"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  Columns3,
  Database,
  Eraser,
  Rows3,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { describeCategorical, describeColumn } from "@/lib/analytics/numiq";
import { isNumericType, TYPES } from "@/lib/engine/dataTypes";
import { analyzeDataset, profileDataset } from "@/lib/engine/profile";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useDialogs } from "@/lib/providers/DialogProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { formatPercent, formatValue } from "@/lib/analytics/format";
import { Badge, Button, Card, EmptyState, Field, InlineAlert, PageHeader, SectionHeader, Select, StatCard } from "@/components/ui/primitives";
import { DataTableView } from "@/components/charts/DataTableView";
import { FrequencyPreview, HistogramPreview } from "@/components/charts/MiniCharts";
import { NoDataset } from "@/components/shared/NoDataset";

const PREVIEW_ROWS = 200;

export function DatasetPage() {
  const { dataset, ready, missing } = useActiveDataset();
  const { overrideType, remove } = useWorkspace();
  const { toast } = useToast();
  const dialogs = useDialogs();
  const router = useRouter();
  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);
  const [columnQuery, setColumnQuery] = useState("");

  const analysis = useMemo(() => (dataset ? analyzeDataset(dataset) : null), [dataset]);
  const quality = useMemo(() => (dataset ? profileDataset(dataset) : null), [dataset]);
  const activeColumn = dataset?.columns.find((column) => column.id === activeColumnId) ?? dataset?.columns[0] ?? null;
  const stats = useMemo(() => (dataset && activeColumn ? describeColumn(dataset, activeColumn.id) : null), [dataset, activeColumn]);
  const categorical = useMemo(
    () => (dataset && activeColumn && ["categorical", "text", "boolean"].includes(activeColumn.type) ? describeCategorical(dataset, activeColumn.id, 5) : null),
    [dataset, activeColumn],
  );

  if (!ready) return <div className="page"><Card><span className="muted">Loading dataset…</span></Card></div>;
  if (!dataset || !analysis || !quality) return <NoDataset title="Datasets" missing={missing} />;

  const filteredColumns = dataset.columns.filter((column) => column.name.toLowerCase().includes(columnQuery.trim().toLowerCase()));
  const previewRows = Array.from({ length: Math.min(PREVIEW_ROWS, dataset.rowCount) }, (_, index) =>
    dataset.columns.map((column) => dataset.data[column.id]?.[index] ?? null),
  );
  const numericValues = activeColumn && isNumericType(activeColumn.type)
    ? (dataset.data[activeColumn.id] ?? []).filter((value): value is number => typeof value === "number" && Number.isFinite(value))
    : [];
  const missingPercent = dataset.rowCount && dataset.columns.length
    ? Math.min(100, (quality.totalMissing / (dataset.rowCount * dataset.columns.length)) * 100)
    : 0;

  const deleteDataset = async (): Promise<void> => {
    const confirmed = await dialogs.confirm(`Delete “${dataset.name}” from this browser? This cannot be undone.`, {
      title: "Delete dataset",
      confirmText: "Delete dataset",
      tone: "warning",
    });
    if (!confirmed) return;
    remove(dataset.id);
    toast(`Deleted ${dataset.name}.`, "success");
    router.push("/app");
  };

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Dataset explorer"]}
        title={dataset.name}
        description="Inspect rows, review column quality, and confirm types before cleaning or analysis."
        actions={
          <>
            <Link href={`/app/clean/${dataset.id}`} className="btn btn-secondary btn-md"><Eraser size={15} aria-hidden /> Clean data</Link>
            <Link href={`/app/analysis/${dataset.id}`} className="btn btn-primary btn-md"><BarChart3 size={15} aria-hidden /> Analyse <ArrowRight size={14} aria-hidden /></Link>
            <Button variant="ghost" size="icon" aria-label={`Delete ${dataset.name}`} onClick={() => void deleteDataset()}><Trash2 size={16} aria-hidden /></Button>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="Rows" value={dataset.rowCount.toLocaleString()} hint={dataset.pipeline.steps.length ? "After cleaning" : "Imported records"} icon={<Rows3 size={17} aria-hidden />} />
        <StatCard label="Columns" value={dataset.columns.length.toLocaleString()} hint="Fields available" icon={<Columns3 size={17} aria-hidden />} tone="warning" />
        <StatCard label="Quality score" value={`${analysis.score} / 100`} hint={analysis.scoreLabel} icon={<ShieldCheck size={17} aria-hidden />} tone={analysis.score >= 75 ? "success" : "warning"} />
        <StatCard label="Missing cells" value={formatPercent(missingPercent / 100)} hint={`${quality.totalMissing.toLocaleString()} of ${(dataset.rowCount * dataset.columns.length).toLocaleString()}`} icon={<Database size={17} aria-hidden />} tone="danger" />
      </div>

      {analysis.recommendations.length ? (
        <Card>
          <SectionHeader eyebrow="Data quality" title="What to review" description="Evidence-based checks computed from the current dataset." />
          <div className="smart-suggestion-grid">
            {analysis.recommendations.map((recommendation) => (
              <article className="smart-suggestion-card" key={recommendation.id}>
                <span className="smart-suggestion-icon"><Sparkles size={16} aria-hidden /></span>
                <h3>{recommendation.title}</h3>
                <p>{recommendation.detail}</p>
                <Link
                  href={recommendation.action === "clean" ? `/app/clean/${dataset.id}` : recommendation.action === "analysis" ? `/app/analysis/${dataset.id}` : `/app/datasets/${dataset.id}`}
                  className="btn btn-secondary btn-sm"
                >
                  {recommendation.actionLabel}
                </Link>
              </article>
            ))}
          </div>
        </Card>
      ) : null}

      <div className="grid grid-2">
        <Card>
          <SectionHeader
            eyebrow="Columns"
            title={`${dataset.columns.length} fields`}
            description="Choose a column to inspect its profile."
            actions={
              <label className="column-search">
                <Search size={14} aria-hidden />
                <input
                  type="search"
                  value={columnQuery}
                  onChange={(event) => setColumnQuery(event.target.value)}
                  placeholder="Search columns…"
                  aria-label="Search columns"
                />
              </label>
            }
          />
          <div className="column-list">
            {filteredColumns.map((column) => {
              const profile = analysis.columnProfiles.find((item) => item.id === column.id);
              return (
                <button
                  key={column.id}
                  type="button"
                  className={`column-row${activeColumn?.id === column.id ? " is-active" : ""}`}
                  onClick={() => setActiveColumnId(column.id)}
                >
                  <span className="column-row-main">
                    <strong>{column.name}</strong>
                    <small>{column.type} · {profile?.distinct.toLocaleString() ?? "—"} distinct</small>
                  </span>
                  <span className="column-row-meta">
                    {profile && profile.missing > 0 ? <Badge tone="warning">{profile.missing.toLocaleString()} missing</Badge> : <Badge tone="success">complete</Badge>}
                  </span>
                </button>
              );
            })}
            {!filteredColumns.length ? <p className="muted small">No columns match that search.</p> : null}
          </div>
        </Card>

        <Card>
          {activeColumn && stats ? (
            <>
              <SectionHeader
                eyebrow="Column profile"
                title={activeColumn.name}
                description={activeColumn.typeReason}
                actions={
                  <Field label="Type" className="type-field">
                    <Select
                      aria-label={`Type for ${activeColumn.name}`}
                      value={activeColumn.type}
                      onChange={(event) => {
                        overrideType(dataset.id, activeColumn.id, event.target.value);
                        toast(`Changed ${activeColumn.name} to ${event.target.value}.`, "success");
                      }}
                    >
                      {TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </Select>
                  </Field>
                }
              />
              <div className="profile-grid">
                {[
                  ["Valid values", stats.count],
                  ["Missing", stats.missing],
                  ["Distinct", stats.distinct],
                  ...(isNumericType(activeColumn.type)
                    ? [
                        ["Mean", stats.mean],
                        ["Median", stats.median],
                        ["Min", stats.min],
                        ["Max", stats.max],
                        ["Std. deviation", stats.stdDev],
                        ["Q1 / Q3", stats.q1 === null ? "—" : `${formatValue(stats.q1)} / ${formatValue(stats.q3)}`],
                      ]
                    : []),
                ].map(([label, value]) => (
                  <div className="profile-stat" key={String(label)}>
                    <span>{label}</span>
                    <strong>{formatValue(value)}</strong>
                  </div>
                ))}
              </div>
              {isNumericType(activeColumn.type) && numericValues.length ? (
                <div className="profile-chart">
                  <h4>Distribution</h4>
                  <HistogramPreview values={numericValues} label={activeColumn.name} />
                </div>
              ) : null}
              {categorical?.top.length ? (
                <div className="profile-chart">
                  <h4>Most frequent values</h4>
                  <FrequencyPreview values={categorical.top} label={activeColumn.name} />
                </div>
              ) : null}
              {activeColumn.type === "identifier" ? (
                <p className="muted small">This column looks like an identifier (high cardinality), so a frequency chart would not be informative.</p>
              ) : null}
            </>
          ) : (
            <EmptyState title="Select a column" description="Choose a column on the left to inspect its profile." />
          )}
        </Card>
      </div>

      <Card className="card-flush">
        <div className="table-card-header">
          <div>
            <SectionHeader eyebrow="Data preview" title={`${Math.min(PREVIEW_ROWS, dataset.rowCount).toLocaleString()} of ${dataset.rowCount.toLocaleString()} rows`} description="Sort and search the preview. Export the full dataset from the top bar." />
          </div>
        </div>
        <DataTableView
          columns={dataset.columns.map((column) => ({ key: column.id, label: column.name, numeric: isNumericType(column.type) }))}
          rows={previewRows}
          pageSize={12}
          emptyMessage="This dataset has no rows."
        />
      </Card>

      {dataset.warnings.length ? (
        <Card>
          <SectionHeader eyebrow="Import report" title="Warnings from the import" />
          <div className="stack">
            {dataset.warnings.map((warning, index) => (
              <InlineAlert key={`${warning.type}-${index}`} tone="warning" title={warning.type}>
                {warning.message}{warning.row ? ` (row ${warning.row})` : ""}
              </InlineAlert>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
