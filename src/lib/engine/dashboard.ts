import { isNumericType } from "./dataTypes";
import { COLS, MIN_H, MIN_W, placeNew, settle, type LayoutRect } from "./dashboardLayout";
import type {
  DashboardComponent,
  DashboardComponentType,
  DashboardDoc,
  Dataset,
  FilterCondition,
  WorkspaceDataset,
} from "./types";

export const SCHEMA_VERSION = 1 as const;
export const COMPONENT_TYPES: readonly DashboardComponentType[] = ["chart", "table", "kpi", "text", "filter", "insight"];
export const DEFAULT_SIZE: Record<DashboardComponentType, { readonly w: number; readonly h: number }> = {
  chart: { w: 6, h: 5 },
  table: { w: 6, h: 4 },
  kpi: { w: 2, h: 2 },
  text: { w: 6, h: 2 },
  filter: { w: 2, h: 2 },
  insight: { w: 6, h: 3 },
};

let counter = 0;
export const newDashboardId = (prefix: string): string => `${prefix}${Date.now().toString(36)}${(counter++).toString(36)}`;
const now = (): string => new Date().toISOString();

export function makeDashboard({ title = "Untitled dashboard", description = "", datasetId = "" }: { title?: string; description?: string; datasetId?: string } = {}): DashboardDoc {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: newDashboardId("dash"),
    title,
    description,
    datasetId,
    columns: COLS,
    rowHeight: 80,
    theme: { accent: "#4f46e5" },
    components: [],
    createdAt: now(),
    updatedAt: now(),
  };
}

const layouts = (dashboard: DashboardDoc): LayoutRect[] =>
  dashboard.components.map((component) => ({ id: component.id, ...component.layout }));

const withLayouts = (dashboard: DashboardDoc, items: readonly LayoutRect[]): DashboardDoc => {
  const byId = new Map(items.map((item) => [item.id, item]));
  return {
    ...dashboard,
    updatedAt: now(),
    components: dashboard.components.map((component) => {
      const item = byId.get(component.id);
      return item ? { ...component, layout: { x: item.x, y: item.y, w: item.w, h: item.h } } : component;
    }),
  };
};

export function addComponent(
  dashboard: DashboardDoc,
  type: DashboardComponentType,
  config: DashboardComponent["config"] = {},
  title = "",
): DashboardDoc {
  if (!COMPONENT_TYPES.includes(type)) throw new Error(`Unknown component type “${type}”.`);
  const size = DEFAULT_SIZE[type];
  const layout = placeNew(layouts(dashboard), size.w, size.h);
  const defaults = type === "filter" || type === "kpi" ? { compact: true } : {};
  const component: DashboardComponent = {
    id: newDashboardId("cmp"),
    type,
    title,
    layout: { ...layout },
    config: { ...defaults, ...config },
  };
  return { ...dashboard, updatedAt: now(), components: [...dashboard.components, component] };
}

export const removeComponent = (dashboard: DashboardDoc, id: string): DashboardDoc => {
  const next = { ...dashboard, updatedAt: now(), components: dashboard.components.filter((component) => component.id !== id) };
  return withLayouts(next, settle(layouts(next)));
};

export function duplicateComponent(dashboard: DashboardDoc, id: string): DashboardDoc {
  const source = dashboard.components.find((component) => component.id === id);
  if (!source) throw new Error("That component no longer exists.");
  const layout = placeNew(layouts(dashboard), source.layout.w, source.layout.h);
  return {
    ...dashboard,
    updatedAt: now(),
    components: [...dashboard.components, { ...source, id: newDashboardId("cmp"), config: { ...source.config }, layout: { ...layout } }],
  };
}

export const updateComponent = (
  dashboard: DashboardDoc,
  id: string,
  patch: Partial<DashboardComponent> & { readonly config?: DashboardComponent["config"] },
): DashboardDoc => ({
  ...dashboard,
  updatedAt: now(),
  components: dashboard.components.map((component) =>
    component.id === id
      ? { ...component, ...patch, config: { ...component.config, ...(patch.config ?? {}) } }
      : component,
  ),
});

export function setLayout(dashboard: DashboardDoc, id: string, rect: Omit<LayoutRect, "id">): DashboardDoc {
  const items = layouts(dashboard).map((item) => (item.id === id ? { ...item, ...rect } : item));
  return withLayouts(dashboard, settle(items, id, dashboard.columns || COLS));
}

export const compactLayout = (dashboard: DashboardDoc): DashboardDoc =>
  withLayouts(dashboard, settle(layouts(dashboard), null, dashboard.columns || COLS));

export function validateDashboard(doc: DashboardDoc): { ok: boolean; errors: string[]; dashboard: DashboardDoc | null } {
  const errors: string[] = [];
  if (!doc || typeof doc !== "object") return { ok: false, errors: ["The dashboard is not a valid object."], dashboard: null };
  if (doc.schemaVersion !== SCHEMA_VERSION) errors.push(`Unsupported dashboard schema version ${doc.schemaVersion}.`);
  if (typeof doc.id !== "string" || !doc.id) errors.push("The dashboard needs an id.");
  if (typeof doc.title !== "string" || doc.title.length > 200) errors.push("The dashboard title must be text of at most 200 characters.");
  if (doc.description !== undefined && (typeof doc.description !== "string" || doc.description.length > 2000)) {
    errors.push("The description must be text of at most 2,000 characters.");
  }
  if (!Array.isArray(doc.components)) {
    errors.push("The dashboard needs a components list.");
    return { ok: false, errors, dashboard: null };
  }

  const seen = new Set<string>();
  doc.components.forEach((component, index) => {
    const at = `Component ${index + 1}`;
    if (!component || typeof component !== "object") {
      errors.push(`${at} is not an object.`);
      return;
    }
    if (typeof component.id !== "string" || !component.id) errors.push(`${at} needs an id.`);
    else if (seen.has(component.id)) errors.push(`${at} repeats the id “${component.id}”.`);
    seen.add(component.id);
    if (!COMPONENT_TYPES.includes(component.type)) errors.push(`${at} has an unsupported type “${component.type}”.`);
    if (component.title !== undefined && (typeof component.title !== "string" || component.title.length > 200)) {
      errors.push(`${at} has an invalid title.`);
    }
    const layout = component.layout;
    const validInteger = (value: number, minimum: number): boolean => Number.isInteger(value) && value >= minimum;
    if (
      !layout ||
      !validInteger(layout.x, 0) ||
      !validInteger(layout.y, 0) ||
      !validInteger(layout.w, MIN_W) ||
      !validInteger(layout.h, MIN_H) ||
      layout.x + layout.w > COLS
    ) {
      errors.push(`${at} has an invalid layout.`);
    }
    const config = component.config;
    if (!config || typeof config !== "object") {
      errors.push(`${at} needs a config.`);
      return;
    }
    if ((component.type === "chart" || component.type === "table") && !config.vizId) errors.push(`${at} must reference a saved chart.`);
    if (component.type === "kpi" && !config.kpiId) errors.push(`${at} must reference a KPI.`);
    if (component.type === "text" && (config.text ?? "").length > 5000) errors.push(`${at} text is too long (5,000 characters max).`);
    if (component.type === "filter" && !config.column) errors.push(`${at} must name a column.`);
    if (component.type === "insight" && !config.insightId) errors.push(`${at} must reference an insight.`);
  });

  if (errors.length) return { ok: false, errors, dashboard: null };
  return {
    ok: true,
    errors,
    dashboard: compactLayout({
      ...doc,
      columns: COLS,
      rowHeight: doc.rowHeight || 80,
      theme: doc.theme || { accent: "#4f46e5" },
      description: doc.description ?? "",
    }),
  };
}

export function findBrokenReferences(dashboard: DashboardDoc, dataset: WorkspaceDataset): string[] {
  const problems: string[] = [];
  for (const component of dashboard.components) {
    if ((component.type === "chart" || component.type === "table") && !dataset.visualizations.some((viz) => viz.id === component.config.vizId)) {
      problems.push(`“${component.title || "Chart"}” points to a chart that no longer exists.`);
    }
    if (component.type === "kpi" && !dataset.kpis.some((kpi) => kpi.id === component.config.kpiId)) {
      problems.push(`“${component.title || "KPI"}” points to a KPI that no longer exists.`);
    }
    if (component.type === "filter" && !dataset.columns.some((column) => column.id === component.config.column)) {
      problems.push("A filter points to a column that no longer exists.");
    }
  }
  return problems;
}

export type FilterKind = "select" | "range" | "dateRange";

export function filterKind(column: { readonly type: string }): FilterKind {
  if (isNumericType(column.type as never)) return "range";
  if (column.type === "date" || column.type === "datetime") return "dateRange";
  return "select";
}

export interface FilterValues {
  readonly [componentId: string]: { readonly value?: string; readonly value2?: string };
}

export function controlConditions(
  dataset: Dataset,
  components: readonly DashboardComponent[],
  values: FilterValues = {},
): FilterCondition[] {
  const conditions: FilterCondition[] = [];
  for (const component of components) {
    if (component.type !== "filter") continue;
    const column = dataset.columns.find((candidate) => candidate.id === component.config.column);
    const value = values[component.id];
    if (!column || !value) continue;
    const a = (value.value ?? "").toString().trim();
    const b = (value.value2 ?? "").toString().trim();
    if (filterKind(column) === "select") {
      if (a !== "") conditions.push({ column: column.id, op: "eq", value: a });
      continue;
    }
    if (a !== "" && b !== "") conditions.push({ column: column.id, op: "between", value: a, value2: b });
    else if (a !== "") conditions.push({ column: column.id, op: "gte", value: a });
    else if (b !== "") conditions.push({ column: column.id, op: "lte", value: b });
  }
  return conditions;
}

export function selectOptions(dataset: Dataset, columnId: string, cap = 200): { options: string[]; truncated: boolean; total: number } {
  const values = dataset.data[columnId] ?? [];
  const set = new Set<string>();
  for (const value of values) {
    if (value !== null && value !== undefined) set.add(String(value));
  }
  const all = [...set].sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  return { options: all.slice(0, cap), truncated: all.length > cap, total: all.length };
}
