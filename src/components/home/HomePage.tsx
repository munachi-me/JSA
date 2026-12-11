"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Calculator,
  Database,
  Eraser,
  FileSpreadsheet,
  FlaskConical,
  LayoutDashboard,
  Lightbulb,
  LoaderCircle,
  Rows3,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { Button, Card, InlineAlert, SectionHeader, StatCard } from "@/components/ui/primitives";

const workflows = [
  { label: "Clean data", detail: "Fix types, filter rows and prepare columns.", href: "/app/clean", icon: Eraser },
  { label: "Analyse", detail: "Profile columns and compare groups.", href: "/app/analysis", icon: Calculator },
  { label: "Visualize", detail: "Build charts from real calculations.", href: "/app/visualizations", icon: BarChart3 },
  { label: "Create a report", detail: "Bring metrics and charts into one view.", href: "/app/reports", icon: LayoutDashboard },
] as const;

export function HomePage() {
  const { datasets, ready, error, importFile, loadSample, persistent } = useWorkspace();
  const { toast } = useToast();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hasDatasets = ready && datasets.length > 0;

  const openFile = async (file: File | undefined): Promise<void> => {
    if (!file || busy) return;
    setBusy(true);
    try {
      const dataset = await importFile(file);
      if (dataset) {
        toast(`Imported ${dataset.name} (${dataset.rowCount.toLocaleString()} rows).`, "success");
        router.push(`/app/datasets/${dataset.id}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const openSample = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    try {
      const dataset = await loadSample();
      if (dataset) {
        toast(`Loaded ${dataset.name} (${dataset.rowCount.toLocaleString()} rows).`, "success");
        router.push(`/app/datasets/${dataset.id}`);
      }
    } finally {
      setBusy(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setDragging(false);
    void openFile(event.dataTransfer.files[0]);
  };

  const totalRows = datasets.reduce((sum, dataset) => sum + dataset.rowCount, 0);
  const totalColumns = datasets.reduce((sum, dataset) => sum + dataset.columns.length, 0);

  if (!ready) {
    return (
      <div className="page">
        <div className="card">
          <div className="row">
            <LoaderCircle size={18} aria-hidden />
            <span className="muted">Loading your saved workspace…</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <input
        ref={input}
        type="file"
        accept=".csv,.tsv,.txt,.json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void openFile(file);
        }}
      />

      <Card className="home-hero">
        <div className="home-hero-copy">
          <span className="eyebrow"><Sparkles size={13} aria-hidden /> Local-first analytics</span>
          <h1>{hasDatasets ? "Welcome back to your workspace." : "Your next insight starts here."}</h1>
          <p>
            Import tabular data, prepare it with a repeatable pipeline, run statistical analysis with
            <strong> Numiq</strong>, and build charts and reports with <strong>Numviz</strong>.
          </p>
          <div className="row">
            <Button variant="primary" size="lg" onClick={() => input.current?.click()} disabled={busy}>
              <Upload size={16} aria-hidden />
              {busy ? "Reading file…" : "Import a dataset"}
            </Button>
            <Button size="lg" onClick={() => void openSample()} disabled={busy}>
              <FlaskConical size={16} aria-hidden />
              Try the sample data
            </Button>
          </div>
          <span className="home-privacy-note"><ShieldCheck size={14} aria-hidden /> Files stay in this browser. JSA does not upload your data.</span>
        </div>
        <div
          className={`dropzone home-dropzone${dragging ? " is-dragging" : ""}`}
          onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        >
          <span className="dropzone-icon"><FileSpreadsheet size={22} aria-hidden /></span>
          <strong>Drop a CSV, TSV or JSON file</strong>
          <span>Up to 25 MB per file · delimiter and types detected automatically</span>
          <Button size="sm" onClick={() => input.current?.click()} disabled={busy}>Choose a file</Button>
        </div>
      </Card>

      {error ? <InlineAlert tone="error">{error}</InlineAlert> : null}

      <div className="stat-grid">
        <StatCard label="Open datasets" value={datasets.length.toLocaleString()} hint={persistent ? "Saved in this browser" : "In this session"} icon={<Database size={17} aria-hidden />} />
        <StatCard label="Total rows" value={totalRows.toLocaleString()} hint="Across open datasets" icon={<Rows3 size={17} aria-hidden />} tone="success" />
        <StatCard label="Columns" value={totalColumns.toLocaleString()} hint="Across open datasets" icon={<BarChart3 size={17} aria-hidden />} tone="warning" />
        <StatCard label="Supported files" value="CSV · TSV · JSON" hint="25 MB browser limit" icon={<FileSpreadsheet size={17} aria-hidden />} tone="neutral" />
      </div>

      <div className="grid grid-2">
        <Card>
          <SectionHeader eyebrow="Workflow" title="From data to decisions" description="Each step keeps the original import untouched." />
          <div className="workflow-list">
            {workflows.map((workflow, index) => {
              const Icon = workflow.icon;
              return (
                <button
                  key={workflow.href}
                  type="button"
                  className="workflow-item"
                  onClick={() => router.push(workflow.href)}
                  disabled={!hasDatasets}
                >
                  <span className="workflow-item-icon"><Icon size={17} aria-hidden /></span>
                  <span className="workflow-item-copy">
                    <strong>{workflow.label}</strong>
                    <small>{workflow.detail}</small>
                  </span>
                  <span className="badge">{String(index + 1).padStart(2, "0")}</span>
                  <ArrowUpRight size={15} aria-hidden className="muted" />
                </button>
              );
            })}
          </div>
        </Card>

        <Card>
          <SectionHeader
            eyebrow="Your datasets"
            title={hasDatasets ? "Pick up where you left off" : "Your datasets will live here"}
            description={hasDatasets ? "Open a dataset to continue." : "Import a file or load the sample sales data."}
            actions={hasDatasets ? <Link href="/app/datasets" className="btn btn-secondary btn-sm">Open explorer <ArrowRight size={13} aria-hidden /></Link> : undefined}
          />
          {hasDatasets ? (
            <div className="dataset-list">
              {datasets.slice(0, 6).map((dataset) => (
                <Link key={dataset.id} href={`/app/datasets/${dataset.id}`} className="dataset-row">
                  <span className="workflow-item-icon"><FileSpreadsheet size={16} aria-hidden /></span>
                  <span className="dataset-row-main">
                    <strong>{dataset.name}</strong>
                    <small>{dataset.columns.length} columns · {dataset.pipeline.steps.length} cleaning steps</small>
                  </span>
                  <span className="dataset-row-meta"><span>{dataset.rowCount.toLocaleString()} rows</span></span>
                  <ArrowUpRight size={15} aria-hidden className="muted" />
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-state-icon"><Lightbulb size={21} aria-hidden /></span>
              <strong>No datasets yet</strong>
              <p>Import a CSV, TSV or JSON file to start your first analysis.</p>
              <div className="empty-state-action">
                <Button variant="primary" onClick={() => input.current?.click()}>
                  <Upload size={15} aria-hidden /> Import first dataset
                </Button>
              </div>
            </div>
          )}
        </Card>
      </div>

      <Card className="home-note">
        <div className="row">
          <span className="workflow-item-icon"><ShieldCheck size={16} aria-hidden /></span>
          <div>
            <strong>Private by design.</strong>
            <span className="muted small"> Datasets, cleaning steps, analyses, charts and reports are stored in IndexedDB in this browser profile. Nothing is sent to a server.</span>
          </div>
        </div>
      </Card>
    </div>
  );
}
