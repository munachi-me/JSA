"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { loadSampleDataset, parseTextToDataset } from "@/lib/analytics/numiq";
import { newDashboardId } from "@/lib/engine/dashboard";
import { makeStep, reorderSteps, runPipeline } from "@/lib/engine/pipeline";
import type {
  AnalysisDefinition,
  ChartSpec,
  DashboardDoc,
  Dataset,
  Insight,
  InsightOptions,
  KpiDefinition,
  SavedInsight,
  WorkspaceDataset,
  WorkspaceEntry,
} from "@/lib/engine/types";
import { createIdbStore, idbAvailable, type IdbStore, type WorkspaceMeta } from "@/lib/storage/idb";

export const MAX_BYTES = 25 * 1024 * 1024;

const emptyMeta = (): WorkspaceMeta => ({
  steps: [],
  analyses: [],
  kpis: [],
  visualizations: [],
  dashboards: [],
  insights: [],
  insightOptions: {},
});

const entryFromSource = (source: Dataset, meta: WorkspaceMeta | null = null): WorkspaceEntry => ({
  source,
  steps: meta?.steps ?? [],
  analyses: meta?.analyses ?? [],
  kpis: meta?.kpis ?? [],
  visualizations: meta?.visualizations ?? [],
  dashboards: meta?.dashboards ?? [],
  insights: meta?.insights ?? [],
  insightOptions: meta?.insightOptions ?? {},
});

let idCounter = 0;
const nextId = (prefix: string): string => `${prefix}${Date.now().toString(36)}${(idCounter++).toString(36)}`;

export interface WorkspaceContextValue {
  readonly datasets: readonly WorkspaceDataset[];
  readonly ready: boolean;
  readonly persistent: boolean;
  readonly error: string | null;
  readonly storageError: string | null;
  setError(value: string | null): void;
  importText(text: string, name: string, format: "csv" | "tsv" | "json"): Promise<Dataset | null>;
  importFile(file: File): Promise<Dataset | null>;
  loadSample(): Promise<Dataset | null>;
  overrideType(datasetId: string, columnId: string, type: string): void;
  remove(datasetId: string): void;
  addStep(datasetId: string, type: string, params: Readonly<Record<string, unknown>>): void;
  removeStep(datasetId: string, stepId: string): void;
  moveStep(datasetId: string, stepId: string, direction: -1 | 1): void;
  clearSteps(datasetId: string): void;
  saveAnalysis(datasetId: string, definition: AnalysisDefinition): void;
  deleteAnalysis(datasetId: string, analysisId: string): void;
  saveKpi(datasetId: string, definition: KpiDefinition): void;
  updateKpi(datasetId: string, kpiId: string, definition: KpiDefinition): void;
  deleteKpi(datasetId: string, kpiId: string): void;
  saveViz(datasetId: string, spec: ChartSpec): void;
  deleteViz(datasetId: string, vizId: string): void;
  saveDashboard(datasetId: string, dashboard: DashboardDoc): void;
  deleteDashboard(datasetId: string, dashboardId: string): void;
  importBundle(datasetId: string, bundle: { dashboard: DashboardDoc; visualizations: ChartSpec[]; kpis: KpiDefinition[]; analyses: AnalysisDefinition[] }): void;
  setInsightStatus(datasetId: string, insightId: string, status: "saved" | "dismissed" | null, snapshot?: Insight): void;
  setInsightOptions(datasetId: string, options: InsightOptions): void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const describeStorageError = (error: unknown): string => {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  return `${name === "QuotaExceededError" ? "This browser has run out of storage space." : "Saving to this browser failed."} Your work is still open in memory; avoid closing the tab until it saves. (${message || name || "unknown error"})`;
};

function metaFromEntry(entry: WorkspaceEntry) {
  return {
    steps: entry.steps,
    analyses: entry.analyses,
    kpis: entry.kpis,
    visualizations: entry.visualizations,
    dashboards: entry.dashboards,
    insights: entry.insights,
    insightOptions: entry.insightOptions,
  };
}

export function WorkspaceProvider({ children }: { readonly children: ReactNode }) {
  const [entries, setEntries] = useState<WorkspaceEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [store, setStore] = useState<IdbStore | null>(null);
  const [ready, setReady] = useState(true);
  const written = useRef<Set<string>>(new Set());
  const storeRef = useRef<IdbStore | null>(null);

  useEffect(() => {
    if (!idbAvailable()) return;
    // Opening IndexedDB is an external-system initialisation, so it belongs in an effect.
    const next = createIdbStore();
    storeRef.current = next;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStore(next);
  }, []);

  useEffect(() => {
    if (!store) return undefined;
    let cancelled = false;
    store
      .loadAll()
      .then((rows) => {
        if (cancelled) return;
        written.current = new Set(rows.map((row) => row.source.id));
        setEntries(rows.map((row) => entryFromSource(row.source, row.meta)));
        setReady(true);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setStorageError(`Could not load saved work. ${loadError instanceof Error ? loadError.message : ""}`);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [store]);

  useEffect(() => {
    if (!store || !ready) return undefined;
    const timer = window.setTimeout(async () => {
      try {
        for (const entry of entries) {
          const id = entry.source.id;
          if (!written.current.has(id)) {
            await store.saveSource(entry.source);
            written.current.add(id);
          }
          await store.saveMeta(id, metaFromEntry(entry));
        }
        for (const id of [...written.current]) {
          if (!entries.some((entry) => entry.source.id === id)) {
            await store.remove(id);
            written.current.delete(id);
          }
        }
        setStorageError(null);
      } catch (saveError) {
        setStorageError(describeStorageError(saveError));
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [entries, store, ready]);

  const datasets = useMemo<WorkspaceDataset[]>(
    () =>
      entries.map((entry) => {
        const { dataset, results } = runPipeline(entry.source, entry.steps);
        return {
          ...dataset,
          id: entry.source.id,
          name: entry.source.name,
          sourceRowCount: entry.source.rowCount,
          originalDataset: entry.source,
          pipeline: { steps: entry.steps, results },
          analyses: entry.analyses,
          kpis: entry.kpis,
          visualizations: entry.visualizations,
          dashboards: entry.dashboards,
          insights: entry.insights,
          insightOptions: entry.insightOptions,
        };
      }),
    [entries],
  );

  const patch = useCallback((id: string, fn: (entry: WorkspaceEntry) => WorkspaceEntry) => {
    setEntries((all) => all.map((entry) => (entry.source.id === id ? fn(entry) : entry)));
  }, []);

  const persistEntry = useCallback(async (entry: WorkspaceEntry) => {
    if (!idbAvailable()) return;
    let target = storeRef.current;
    // A very fast import can start before the opening effect has run; give it a moment.
    for (let attempt = 0; !target && attempt < 20; attempt += 1) {
      await new Promise((resolve) => window.setTimeout(resolve, 50));
      target = storeRef.current;
    }
    if (!target) return;
    try {
      await target.saveSource(entry.source);
      written.current.add(entry.source.id);
      await target.saveMeta(entry.source.id, metaFromEntry(entry));
    } catch (saveError) {
      setStorageError(describeStorageError(saveError));
    }
  }, []);

  const importText = useCallback(async (text: string, name: string, format: "csv" | "tsv" | "json"): Promise<Dataset | null> => {
    try {
      const source = parseTextToDataset(text, name, format);
      const entry = entryFromSource(source);
      setEntries((current) => [entry, ...current]);
      await persistEntry(entry);
      setError(null);
      return source;
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : String(importError));
      return null;
    }
  }, [persistEntry]);

  const importFile = useCallback(
    async (file: File): Promise<Dataset | null> => {
      if (!file) return null;
      if (file.size > MAX_BYTES) {
        setError(`${file.name} is larger than 25 MB, the browser-side limit.`);
        return null;
      }
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!["csv", "tsv", "txt", "json"].includes(extension)) {
        setError("Unsupported file type. Use CSV, TSV or JSON.");
        return null;
      }
      try {
        const content = await file.text();
        return importText(content, file.name, extension === "json" ? "json" : extension === "tsv" ? "tsv" : "csv");
      } catch (readError) {
        setError(
          `Could not read ${file.name}. Check that the file is accessible, then try again${readError instanceof Error ? ` (${readError.message})` : ""}.`,
        );
        return null;
      }
    },
    [importText],
  );

  const loadSample = useCallback(async (): Promise<Dataset | null> => {
    try {
      const source = await loadSampleDataset();
      const entry = entryFromSource(source);
      setEntries((current) => [entry, ...current]);
      await persistEntry(entry);
      setError(null);
      return source;
    } catch (sampleError) {
      setError(`Could not load the sample dataset. ${sampleError instanceof Error ? sampleError.message : ""}`);
      return null;
    }
  }, [persistEntry]);

  const addStep = useCallback((id: string, type: string, params: Readonly<Record<string, unknown>>) => {
    patch(id, (entry) => ({ ...entry, steps: [...entry.steps, makeStep(type, params)] }));
  }, [patch]);

  const removeStep = useCallback((id: string, stepId: string) => {
    patch(id, (entry) => ({ ...entry, steps: entry.steps.filter((step) => step.id !== stepId) }));
  }, [patch]);

  const moveStep = useCallback((id: string, stepId: string, direction: -1 | 1) => {
    patch(id, (entry) => ({ ...entry, steps: reorderSteps(entry.steps, stepId, direction) }));
  }, [patch]);

  const clearSteps = useCallback((id: string) => {
    patch(id, (entry) => ({ ...entry, steps: [] }));
  }, [patch]);

  const overrideType = useCallback((id: string, column: string, type: string) => {
    patch(id, (entry) => {
      const rest = entry.steps.filter((step) => !(step.type === "convertType" && step.params.column === column));
      return { ...entry, steps: [...rest, makeStep("convertType", { column, type })] };
    });
  }, [patch]);

  const saveAnalysis = useCallback((id: string, definition: AnalysisDefinition) => {
    patch(id, (entry) => ({ ...entry, analyses: [...entry.analyses, { ...definition, id: nextId("an") }] }));
  }, [patch]);

  const deleteAnalysis = useCallback((id: string, analysisId: string) => {
    patch(id, (entry) => ({ ...entry, analyses: entry.analyses.filter((analysis) => analysis.id !== analysisId) }));
  }, [patch]);

  const saveKpi = useCallback((id: string, definition: KpiDefinition) => {
    patch(id, (entry) => ({ ...entry, kpis: [...entry.kpis, { ...definition, id: nextId("kpi") }] }));
  }, [patch]);

  const updateKpi = useCallback((id: string, kpiId: string, definition: KpiDefinition) => {
    patch(id, (entry) => ({ ...entry, kpis: entry.kpis.map((kpi) => (kpi.id === kpiId ? { ...definition, id: kpi.id } : kpi)) }));
  }, [patch]);

  const deleteKpi = useCallback((id: string, kpiId: string) => {
    patch(id, (entry) => ({ ...entry, kpis: entry.kpis.filter((kpi) => kpi.id !== kpiId) }));
  }, [patch]);

  const saveViz = useCallback((id: string, spec: ChartSpec) => {
    patch(id, (entry) => {
      const saved = { ...spec, id: spec.id ?? nextId("viz") };
      const exists = entry.visualizations.some((viz) => viz.id === saved.id);
      return {
        ...entry,
        visualizations: exists ? entry.visualizations.map((viz) => (viz.id === saved.id ? saved : viz)) : [...entry.visualizations, saved],
      };
    });
  }, [patch]);

  const deleteViz = useCallback((id: string, vizId: string) => {
    patch(id, (entry) => ({ ...entry, visualizations: entry.visualizations.filter((viz) => viz.id !== vizId) }));
  }, [patch]);

  const saveDashboard = useCallback((id: string, dashboard: DashboardDoc) => {
    patch(id, (entry) => {
      const exists = entry.dashboards.some((item) => item.id === dashboard.id);
      return {
        ...entry,
        dashboards: exists ? entry.dashboards.map((item) => (item.id === dashboard.id ? dashboard : item)) : [...entry.dashboards, dashboard],
      };
    });
  }, [patch]);

  const deleteDashboard = useCallback((id: string, dashboardId: string) => {
    patch(id, (entry) => ({ ...entry, dashboards: entry.dashboards.filter((dashboard) => dashboard.id !== dashboardId) }));
  }, [patch]);

  const importBundle = useCallback((id: string, bundle: { dashboard: DashboardDoc; visualizations: ChartSpec[]; kpis: KpiDefinition[]; analyses: AnalysisDefinition[] }) => {
    patch(id, (entry) => ({
      ...entry,
      dashboards: [...entry.dashboards, bundle.dashboard],
      visualizations: [...entry.visualizations, ...bundle.visualizations],
      kpis: [...entry.kpis, ...bundle.kpis],
      analyses: [...entry.analyses, ...bundle.analyses],
    }));
  }, [patch]);

  const setInsightStatus = useCallback((id: string, insightId: string, status: "saved" | "dismissed" | null, snapshot?: Insight) => {
    patch(id, (entry) => {
      const rest = entry.insights.filter((insight) => insight.id !== insightId);
      const next: SavedInsight[] = status
        ? [{ id: insightId, status, savedAt: new Date().toISOString(), ...(status === "saved" && snapshot ? { insight: snapshot } : {}) }]
        : [];
      return { ...entry, insights: [...rest, ...next] };
    });
  }, [patch]);

  const setInsightOptions = useCallback((id: string, options: InsightOptions) => {
    patch(id, (entry) => ({ ...entry, insightOptions: options }));
  }, [patch]);

  const remove = useCallback((id: string) => {
    setEntries((current) => current.filter((entry) => entry.source.id !== id));
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      datasets,
      ready,
      persistent: Boolean(store),
      error,
      storageError,
      setError,
      importText,
      importFile,
      loadSample,
      overrideType,
      remove,
      addStep,
      removeStep,
      moveStep,
      clearSteps,
      saveAnalysis,
      deleteAnalysis,
      saveKpi,
      updateKpi,
      deleteKpi,
      saveViz,
      deleteViz,
      saveDashboard,
      deleteDashboard,
      importBundle,
      setInsightStatus,
      setInsightOptions,
    }),
    [
      datasets, ready, store, error, storageError, importText, importFile, loadSample, overrideType, remove,
      addStep, removeStep, moveStep, clearSteps, saveAnalysis, deleteAnalysis, saveKpi, updateKpi, deleteKpi,
      saveViz, deleteViz, saveDashboard, deleteDashboard, importBundle, setInsightStatus, setInsightOptions,
    ],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext);
  if (!context) throw new Error("useWorkspace must be used inside WorkspaceProvider.");
  return context;
}

export { nextId as newWorkspaceId, emptyMeta, entryFromSource, newDashboardId };
