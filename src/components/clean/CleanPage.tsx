"use client";

import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Database,
  Eye,
  Search,
  Sparkles,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import { runPipeline } from "@/lib/engine/pipeline";
import { STEPS } from "@/lib/engine/steps";
import { useActiveDataset } from "@/lib/hooks/useActiveDataset";
import { useDialogs } from "@/lib/providers/DialogProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { Badge, Button, Card, EmptyState, InlineAlert, PageHeader, SectionHeader, Select, StatCard } from "@/components/ui/primitives";
import { NoDataset } from "@/components/shared/NoDataset";
import { StepForm } from "./StepForm";

export function CleanPage() {
  const { dataset, ready, missing } = useActiveDataset();
  const { addStep, removeStep, moveStep, clearSteps } = useWorkspace();
  const { toast } = useToast();
  const dialogs = useDialogs();
  const [type, setType] = useState("filterRows");
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);
  const [showOperations, setShowOperations] = useState(false);
  const [operationSearch, setOperationSearch] = useState("");

  const history = useMemo(() => {
    if (!dataset || !selectedHistoryId) return null;
    const index = dataset.pipeline.steps.findIndex((step) => step.id === selectedHistoryId);
    if (index < 0) return null;
    const step = dataset.pipeline.steps[index];
    if (!step) return null;
    const run = runPipeline(dataset.originalDataset, dataset.pipeline.steps.slice(0, index + 1));
    return { index, step, dataset: run.dataset };
  }, [dataset, selectedHistoryId]);

  if (!ready) return <div className="page"><Card><span className="muted">Loading dataset…</span></Card></div>;
  if (!dataset) return <NoDataset title="Clean data" missing={missing} />;

  const successful = dataset.pipeline.results.filter((result) => result.ok).length;
  const failed = dataset.pipeline.results.filter((result) => result && !result.ok).length;
  const rowsChanged = dataset.sourceRowCount - dataset.rowCount;
  const filteredOperations = Object.entries(STEPS).filter(([key, step]) =>
    `${key} ${step.label} ${step.params.map((field) => field.label).join(" ")}`.toLowerCase().includes(operationSearch.trim().toLowerCase()),
  );

  const reset = async (): Promise<void> => {
    const confirmed = await dialogs.confirm("Remove every step and return to the original import?", {
      title: "Reset cleaning pipeline",
      confirmText: "Reset pipeline",
      tone: "warning",
    });
    if (confirmed) {
      clearSteps(dataset.id);
      setSelectedHistoryId(null);
      toast("Cleaning pipeline reset.", "success");
    }
  };

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Clean data"]}
        title={dataset.name}
        description="Build a repeatable cleaning pipeline. Steps run in order on a copy, so the original import stays untouched."
        actions={
          <>
            <Link href={`/app/datasets/${dataset.id}`} className="btn btn-secondary btn-md"><Database size={15} aria-hidden /> Dataset explorer</Link>
            <Link href={`/app/analysis/${dataset.id}`} className="btn btn-primary btn-md"><Calculator size={15} aria-hidden /> Analysis <ArrowRight size={14} aria-hidden /></Link>
          </>
        }
      />

      <div className="stat-grid">
        <StatCard label="Imported rows" value={dataset.sourceRowCount.toLocaleString()} hint="Original dataset" icon={<Database size={17} aria-hidden />} />
        <StatCard label="Current rows" value={dataset.rowCount.toLocaleString()} hint={rowsChanged > 0 ? `${rowsChanged.toLocaleString()} rows removed` : rowsChanged < 0 ? `${Math.abs(rowsChanged).toLocaleString()} rows added` : "Row count unchanged"} icon={<Sparkles size={17} aria-hidden />} tone="success" />
        <StatCard label="Pipeline steps" value={dataset.pipeline.steps.length.toLocaleString()} hint={`${successful} applied${failed ? ` · ${failed} skipped` : ""}`} icon={<CheckCircle2 size={17} aria-hidden />} tone="warning" />
        <StatCard label="Operations" value={Object.keys(STEPS).length.toLocaleString()} hint="Available transformations" icon={<WandSparkles size={17} aria-hidden />} tone="neutral" />
      </div>

      <Card>
        <SectionHeader
          eyebrow="Operation library"
          title="Available transformations"
          description="Search the operations, then configure one in the step builder."
          actions={<Button size="sm" onClick={() => setShowOperations((value) => !value)} aria-expanded={showOperations}>{showOperations ? "Hide" : "Browse"} operations <ChevronDown size={14} aria-hidden /></Button>}
        />
        {showOperations ? (
          <>
            <label className="search-field">
              <Search size={15} aria-hidden />
              <input type="search" value={operationSearch} onChange={(event) => setOperationSearch(event.target.value)} placeholder="Search operations…" aria-label="Search operations" />
            </label>
            <div className="smart-suggestion-grid">
              {filteredOperations.map(([key, step]) => (
                <article className="smart-suggestion-card" key={key}>
                  <span className="smart-suggestion-icon"><WandSparkles size={15} aria-hidden /></span>
                  <h3>{step.label}</h3>
                  <p>{step.params.length ? step.params.map((field) => field.label).join(" · ") : "No extra settings required."}</p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setType(key);
                      setShowOperations(false);
                      document.getElementById("step-builder")?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  >
                    Configure step <ArrowRight size={13} aria-hidden />
                  </Button>
                </article>
              ))}
            </div>
            {!filteredOperations.length ? <p className="muted small">No operations match that search.</p> : null}
          </>
        ) : (
          <div className="pill-row">
            {Object.entries(STEPS).slice(0, 10).map(([key, step]) => (
              <button key={key} type="button" className="badge" onClick={() => setType(key)}>{step.label}</button>
            ))}
          </div>
        )}
      </Card>

      <div className="grid grid-2">
        <Card className="step-builder" id="step-builder">
          <SectionHeader eyebrow="Step builder" title="Add a step" description="Choose a transformation, configure it, then preview before applying." />
          <div className="field">
            <label htmlFor="steptype" className="field-label">Transformation</label>
            <Select id="steptype" value={type} onChange={(event) => { setType(event.target.value); setSelectedHistoryId(null); }}>
              {Object.entries(STEPS).map(([key, step]) => <option key={key} value={key}>{step.label}</option>)}
            </Select>
          </div>
          <StepForm
            key={`${dataset.id}-${type}-${dataset.pipeline.steps.length}`}
            dataset={dataset}
            type={type}
            onApply={(stepType, params) => {
              addStep(dataset.id, stepType, params);
              toast(`Added “${STEPS[stepType]?.label ?? stepType}” to the pipeline.`, "success");
            }}
          />
          <InlineAlert tone="info" title="Non-destructive workflow">
            The original import remains available. Remove or reorder steps whenever you need.
          </InlineAlert>
        </Card>

        <Card>
          <SectionHeader
            eyebrow="Transformation flow"
            title={<>Your pipeline <Badge>{dataset.pipeline.steps.length}</Badge></>}
            description="Applied from top to bottom. Reorder steps to change the result."
            actions={dataset.pipeline.steps.length ? <Button size="sm" onClick={() => void reset()}>Reset pipeline</Button> : undefined}
          />
          {dataset.pipeline.steps.length === 0 ? (
            <EmptyState
              icon={<WandSparkles size={22} aria-hidden />}
              title="Your pipeline starts here"
              description="No transformations have been added yet. Pick an operation on the left to start preparing this dataset."
            />
          ) : (
            <ol className="pipeline">
              {dataset.pipeline.steps.map((step, index) => {
                const result = dataset.pipeline.results[index] ?? { stepId: step.id, ok: false, error: "No result available for this step." };
                return (
                  <li key={step.id} className={`pipeline-step${result.ok ? "" : " is-failed"}`}>
                    <span className="pipeline-step-index">{String(index + 1).padStart(2, "0")}</span>
                    <div className="pipeline-step-body">
                      <div className="pipeline-step-title">
                        <strong>{STEPS[step.type]?.label ?? step.type}</strong>
                        <Badge tone={result.ok ? "success" : "danger"}>{result.ok ? "Applied" : "Skipped"}</Badge>
                      </div>
                      <span className={result.ok ? "pipeline-step-summary" : "pipeline-step-summary danger-text"}>
                        {result.ok ? result.summary : result.error}
                      </span>
                      {result.ok && result.rowsBefore !== undefined && result.rowsAfter !== undefined && result.rowsBefore !== result.rowsAfter ? (
                        <span className="muted small">{result.rowsBefore.toLocaleString()} → {result.rowsAfter.toLocaleString()} rows</span>
                      ) : null}
                    </div>
                    <div className="pipeline-step-actions">
                      <Button variant="ghost" size="icon" aria-label={`Move step ${index + 1} up`} disabled={index === 0} onClick={() => moveStep(dataset.id, step.id, -1)}><ArrowUp size={14} aria-hidden /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Move step ${index + 1} down`} disabled={index === dataset.pipeline.steps.length - 1} onClick={() => moveStep(dataset.id, step.id, 1)}><ArrowDown size={14} aria-hidden /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Inspect stage after step ${index + 1}`} aria-pressed={selectedHistoryId === step.id} onClick={() => setSelectedHistoryId((current) => (current === step.id ? null : step.id))}><Eye size={14} aria-hidden /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Remove step ${index + 1}`} onClick={() => { removeStep(dataset.id, step.id); if (selectedHistoryId === step.id) setSelectedHistoryId(null); }}><Trash2 size={14} aria-hidden /></Button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </Card>
      </div>

      {history ? (
        <Card>
          <SectionHeader
            eyebrow="Read-only stage inspector"
            title={`After step ${history.index + 1}: ${STEPS[history.step.type]?.label ?? history.step.type}`}
            description="A historical snapshot reconstructed from the original import through this step. It does not change the active dataset."
            actions={<Button size="sm" onClick={() => setSelectedHistoryId(null)}>Close inspector</Button>}
          />
          <div className="row">
            <Badge>{history.dataset.rowCount.toLocaleString()} rows</Badge>
            <Badge>{history.dataset.columns.length} columns</Badge>
          </div>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  {history.dataset.columns.map((column) => <th key={column.id}>{column.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.min(10, history.dataset.rowCount) }, (_, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    {history.dataset.columns.map((column) => {
                      const cell = history.dataset.data[column.id]?.[index] ?? null;
                      return <td key={column.id}>{cell === null ? <span className="muted">null</span> : String(cell)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
