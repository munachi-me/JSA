import { coerceCell, inferColumnType, isMissing } from "./dataTypes";
import type { Cell, Column, ColumnType, Dataset, ImportWarning, Provenance } from "./types";

let counter = 0;

const newId = (prefix: string): string => {
  const random = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${random}`;
};

export interface CreateDatasetOptions {
  readonly name: string;
  readonly header: readonly string[];
  readonly rows: readonly (readonly unknown[])[];
  readonly source?: Provenance;
  readonly warnings?: readonly ImportWarning[];
}

function uniqueNames(names: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return names.map((name, index) => {
    const base = String(name ?? "").trim() || `Column ${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count ? `${base} (${count + 1})` : base;
  });
}

export function createDataset({ name, header, rows, source = {}, warnings = [] }: CreateDatasetOptions): Dataset {
  const names = uniqueNames(header);
  const raw = header.map((_, columnIndex) => rows.map((row) => row[columnIndex]));
  const columns: Column[] = names.map((columnName, index) => {
    const inferred = inferColumnType(raw[index] ?? [], { name: header[index] ?? columnName });
    return {
      id: `c${index}`,
      name: columnName,
      originalName: String(header[index] ?? ""),
      type: inferred.type,
      inferredType: inferred.type,
      typeReason: inferred.reason,
      typeConfidence: inferred.confidence,
    };
  });
  const data: Record<string, readonly Cell[]> = {};
  columns.forEach((column, index) => {
    data[column.id] = (raw[index] ?? []).map((value) => coerceCell(value, column.type));
  });
  return {
    id: newId("ds"),
    name,
    columns,
    data,
    rowCount: rows.length,
    warnings,
    provenance: { ...source, importedAt: new Date().toISOString() },
    history: [],
  };
}

export const getColumn = (dataset: Dataset, id: string): Column | undefined =>
  dataset.columns.find((column) => column.id === id);

export const getValues = (dataset: Dataset, id: string): readonly Cell[] => dataset.data[id] ?? [];

export function setColumnType(dataset: Dataset, columnId: string, type: ColumnType): Dataset {
  const column = getColumn(dataset, columnId);
  if (!column) throw new Error(`Unknown column: ${columnId}`);
  return {
    ...dataset,
    columns: dataset.columns.map((item) => (item.id === columnId ? { ...item, type } : item)),
    data: {
      ...dataset.data,
      [columnId]: (dataset.data[columnId] ?? []).map((value) =>
        value === null ? null : coerceCell(String(value), type),
      ),
    },
  };
}

export function getRow(dataset: Dataset, index: number): Record<string, Cell> {
  const row: Record<string, Cell> = {};
  for (const column of dataset.columns) row[column.id] = dataset.data[column.id]?.[index] ?? null;
  return row;
}

export function isNullValue(value: Cell | undefined): value is null | undefined {
  return value === null || value === undefined || isMissing(value);
}

export function selectRows(dataset: Dataset, indices: readonly number[]): Dataset {
  const data: Record<string, readonly Cell[]> = {};
  for (const column of dataset.columns) {
    const source = dataset.data[column.id] ?? [];
    data[column.id] = indices.map((index) => source[index] ?? null);
  }
  return { ...dataset, data, rowCount: indices.length };
}

export function nextColumnId(dataset: Dataset): string {
  let index = dataset.columns.length;
  while (dataset.data[`c${index}`]) index += 1;
  return `c${index}`;
}

export function addColumn(
  dataset: Dataset,
  name: string,
  type: ColumnType,
  values: readonly Cell[],
  extra: Partial<Column> = {},
): { dataset: Dataset; column: Column } {
  const id = nextColumnId(dataset);
  let finalName = name;
  let suffix = 2;
  while (dataset.columns.some((column) => column.name === finalName)) {
    finalName = `${name} (${suffix++})`;
  }
  const column: Column = {
    id,
    name: finalName,
    originalName: finalName,
    type,
    inferredType: type,
    typeReason: "Created by a transformation.",
    typeConfidence: 1,
    derived: true,
    ...extra,
  };
  return {
    dataset: {
      ...dataset,
      columns: [...dataset.columns, column],
      data: { ...dataset.data, [id]: values },
    },
    column,
  };
}

export function mapColumn(
  dataset: Dataset,
  id: string,
  fn: (value: Cell, index: number) => Cell,
): Dataset {
  return {
    ...dataset,
    data: { ...dataset.data, [id]: (dataset.data[id] ?? []).map(fn) },
  };
}

export function requireColumn(dataset: Dataset, id: string): Column {
  const column = getColumn(dataset, id);
  if (!column) throw new Error(`Unknown column: ${id}`);
  return column;
}
