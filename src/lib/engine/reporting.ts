import type { AnalysisDefinition, AnalysisResult, Dataset } from "./types";

export interface AnalysisReport {
  readonly schema: "jsa.analysis-report";
  readonly schemaVersion: 1;
  readonly generatedAt: string;
  readonly dataset: {
    readonly id: string | null;
    readonly name: string;
    readonly rowCount: number;
    readonly columns: readonly { readonly id: string; readonly name: string; readonly type: string }[];
  };
  readonly analysis: {
    readonly name: string;
    readonly groupBy: readonly string[];
    readonly measures: readonly unknown[];
    readonly filters: readonly unknown[];
    readonly filterMode: string;
    readonly sortBy: string | null;
    readonly sortDir: string;
    readonly limit: number | null;
  };
  readonly summary: {
    readonly rowsTotal: number;
    readonly rowsUsed: number;
    readonly resultRows: number;
    readonly resultColumns: readonly string[];
    readonly warnings: readonly string[];
  };
  readonly results: readonly Record<string, unknown>[];
}

export function buildAnalysisReport({
  dataset,
  definition,
  result,
  generatedAt = new Date().toISOString(),
}: {
  readonly dataset: Dataset;
  readonly definition: AnalysisDefinition;
  readonly result: AnalysisResult;
  readonly generatedAt?: string;
}): AnalysisReport {
  if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows)) {
    throw new Error("A completed analysis result is required to create a report.");
  }
  return {
    schema: "jsa.analysis-report",
    schemaVersion: 1,
    generatedAt,
    dataset: {
      id: dataset.id ?? null,
      name: dataset.name ?? "Untitled dataset",
      rowCount: Number(dataset.rowCount ?? result.rowsTotal ?? 0),
      columns: dataset.columns.map(({ id, name, type }) => ({ id, name, type })),
    },
    analysis: {
      name: definition.name?.trim() || "Untitled analysis",
      groupBy: [...definition.groupBy],
      measures: definition.measures.map((measure) => ({ ...measure })),
      filters: definition.filters.map((filter) => ({ ...filter })),
      filterMode: definition.filterMode,
      sortBy: definition.sortBy ?? null,
      sortDir: definition.sortDir ?? "desc",
      limit: definition.limit ?? null,
    },
    summary: {
      rowsTotal: Number(result.rowsTotal ?? dataset.rowCount ?? 0),
      rowsUsed: Number(result.rowsUsed ?? 0),
      resultRows: result.rows.length,
      resultColumns: [...result.columns],
      warnings: [...result.warnings],
    },
    results: result.rows.map((row) => Object.fromEntries(result.columns.map((column) => [column, row[column] ?? null]))),
  };
}

export function analysisReportMarkdown(report: AnalysisReport): string {
  if (!report || report.schema !== "jsa.analysis-report") throw new Error("A valid JSA analysis report is required.");
  const safe = (value: unknown): string => String(value ?? "").replace(/\|/g, "\\|").replace(/[\r\n]+/g, " ");
  const lines = [
    `# ${safe(report.analysis.name)}`,
    "",
    `- **Dataset:** ${safe(report.dataset.name)}`,
    `- **Generated:** ${safe(report.generatedAt)}`,
    `- **Source rows:** ${report.summary.rowsTotal.toLocaleString()}`,
    `- **Rows used:** ${report.summary.rowsUsed.toLocaleString()}`,
    `- **Result rows:** ${report.summary.resultRows.toLocaleString()}`,
    "",
    "## Results",
    "",
    `| ${report.summary.resultColumns.map(safe).join(" | ")} |`,
    `| ${report.summary.resultColumns.map(() => "---").join(" | ")} |`,
    ...report.results.map((row) => `| ${report.summary.resultColumns.map((column) => safe(row[column])).join(" | ")} |`),
  ];
  if (report.summary.warnings.length) {
    lines.push("", "## Warnings", "", ...report.summary.warnings.map((warning) => `- ${safe(warning)}`));
  }
  lines.push("", "---", "*Generated with JSA. Validate results before making decisions.*", "");
  return lines.join("\n");
}
