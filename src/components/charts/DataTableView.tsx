"use client";

import { DataTable } from "@munachi-me/numviz/react";
import type { TableColumnConfig } from "@munachi-me/numviz";
import { useTheme } from "@/lib/providers/ThemeProvider";

export interface DataTableColumn {
  readonly key: string;
  readonly label: string;
  readonly numeric?: boolean;
  readonly width?: number;
  readonly format?: "text" | "number" | "currency" | "percent" | "date";
}

export interface DataTableViewProps {
  readonly columns: readonly DataTableColumn[];
  readonly rows: readonly (readonly unknown[])[];
  readonly title?: string;
  readonly searchable?: boolean;
  readonly pagination?: boolean;
  readonly pageSize?: number;
  readonly rowNumbers?: boolean;
  readonly selectable?: boolean;
  readonly loading?: boolean;
  readonly error?: string | null;
  readonly emptyMessage?: string;
  readonly onSelectionChange?: (indices: readonly number[]) => void;
}

export function DataTableView({
  columns,
  rows,
  title,
  searchable = true,
  pagination = true,
  pageSize = 10,
  rowNumbers = true,
  selectable = false,
  loading = false,
  error = null,
  emptyMessage = "No rows to show.",
  onSelectionChange,
}: DataTableViewProps) {
  const { resolvedTheme } = useTheme();
  const records = rows.map((row) =>
    Object.fromEntries(columns.map((column, index) => [column.key, row[index] ?? null])),
  );
  const tableColumns: TableColumnConfig[] = columns.map((column) => ({
    field: column.key,
    label: column.label,
    ...(column.width ? { width: column.width } : {}),
    ...(column.format ? { format: column.format } : column.numeric ? { format: "number" as const } : {}),
  }));

  return (
    <DataTable
      data={records}
      columns={tableColumns}
      title={title}
      sortable
      searchable={searchable}
      searchPlaceholder="Search rows…"
      pagination={pagination}
      pageSize={pageSize}
      rowNumbers={rowNumbers}
      selectable={selectable}
      loading={loading}
      error={error}
      emptyMessage={emptyMessage}
      variant="dashboard"
      responsive
      onSelectionChange={onSelectionChange}
      theme={{ mode: resolvedTheme, accent: "#4f46e5", borderRadius: 10 }}
    />
  );
}
