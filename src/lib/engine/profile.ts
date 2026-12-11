import { describeColumn, flagOutlierValues, toNumiqDataset } from "../analytics/numiq";
import { isNumericType, parseDate } from "./dataTypes";
import type { ColumnType, Dataset } from "./types";

export interface NumericProfile {
  readonly count: number;
  readonly min: number;
  readonly max: number;
  readonly mean: number;
  readonly median: number;
  readonly q1: number;
  readonly q3: number;
  readonly outliers: number;
  readonly distinct: number;
}

export interface ColumnProfileSummary {
  readonly id: string;
  readonly name: string;
  readonly type: ColumnType;
  readonly count: number;
  readonly present: number;
  readonly missing: number;
  readonly missingRate: number;
  readonly distinct: number;
  readonly uniqueRate: number;
  readonly numeric?: NumericProfile;
  readonly dateRange?: { readonly start: string; readonly end: string; readonly valid: number };
  readonly constant: boolean;
  readonly likelyIdentifier: boolean;
}

export interface Recommendation {
  readonly id: string;
  readonly severity: "high" | "medium" | "low" | "good";
  readonly title: string;
  readonly detail: string;
  readonly columns?: readonly string[];
  readonly action: "clean" | "dataset" | "analysis";
  readonly actionLabel: string;
}

export interface DatasetAnalysis {
  readonly score: number;
  readonly scoreLabel: string;
  readonly summary: {
    readonly rows: number;
    readonly columns: number;
    readonly missingCells: number;
    readonly missingRate: number;
    readonly duplicateRows: number;
    readonly duplicateRate: number;
    readonly constantColumns: number;
    readonly numericColumns: number;
    readonly dateColumns: number;
    readonly outlierColumns: number;
  };
  readonly columnProfiles: readonly ColumnProfileSummary[];
  readonly recommendations: readonly Recommendation[];
  readonly methodology: string;
}

export interface DatasetQualityProfile {
  readonly totalMissing: number;
  readonly duplicateRows: number;
  readonly issues: readonly string[];
}

export function profileDataset(dataset: Dataset): DatasetQualityProfile {
  const profile = toNumiqDataset(dataset).profile();
  return {
    totalMissing: profile.summary.missingValues,
    duplicateRows: profile.summary.duplicateRows,
    issues: profile.findings.map((finding) => finding.message),
  };
}

export function analyzeDataset(dataset: Dataset): DatasetAnalysis {
  const rows = Math.max(0, dataset.rowCount);
  const columns = dataset.columns;
  const cellCount = rows * columns.length;
  const profile = toNumiqDataset(dataset).profile();
  let missingCells = 0;

  const columnProfiles: ColumnProfileSummary[] = columns.map((column) => {
    const values = dataset.data[column.id] ?? [];
    const stats = describeColumn(dataset, column.id);
    const missing = stats.missing;
    missingCells += missing;
    const present = stats.count;
    const distinct = stats.distinct;
    const missingRate = values.length ? missing / values.length : 0;
    const summary: ColumnProfileSummary = {
      id: column.id,
      name: column.name,
      type: column.type,
      count: values.length,
      present,
      missing,
      missingRate,
      distinct,
      uniqueRate: present ? distinct / present : 0,
      constant: present > 1 && distinct === 1,
      likelyIdentifier: present > 0 && distinct === present && /(\bid\b|uuid|identifier|record.?key|^key$)/i.test(column.name),
    };

    const numeric = isNumericType(column.type) && stats.count
      ? {
          count: stats.count,
          min: stats.min ?? 0,
          max: stats.max ?? 0,
          mean: stats.mean ?? 0,
          median: stats.median ?? 0,
          q1: stats.q1 ?? 0,
          q3: stats.q3 ?? 0,
          outliers: flagOutlierValues(values, 1.5).count,
          distinct: stats.distinct,
        }
      : undefined;

    const dates = (column.type === "date" || column.type === "datetime")
      ? values
          .map((value) => parseDate(value))
          .filter((date): date is Date => Boolean(date))
          .map((date) => date.getTime())
          .sort((a, b) => a - b)
      : [];

    return {
      ...summary,
      ...(numeric ? { numeric } : {}),
      ...(dates.length
        ? {
            dateRange: {
              start: new Date(dates[0] ?? 0).toISOString(),
              end: new Date(dates[dates.length - 1] ?? 0).toISOString(),
              valid: dates.length,
            },
          }
        : {}),
    };
  });

  const duplicateRows = profile.summary.duplicateRows;
  const missingRate = cellCount ? missingCells / cellCount : 0;
  const duplicateRate = rows ? duplicateRows / rows : 0;
  const constantColumns = columnProfiles.filter((column) => column.constant);
  const highMissingColumns = columnProfiles.filter((column) => column.count > 0 && column.missingRate >= 0.2);
  const outlierColumns = columnProfiles.filter((column) => column.numeric && column.numeric.outliers > 0);
  const highCardinalityColumns = columnProfiles.filter(
    (column) =>
      ["categorical", "text"].includes(column.type) &&
      column.present >= 10 &&
      column.distinct / Math.max(1, column.present) > 0.8 &&
      !column.likelyIdentifier,
  );

  const recommendations: Recommendation[] = [];
  if (missingCells) {
    recommendations.push({
      id: "missing",
      severity: highMissingColumns.length ? "high" : "medium",
      title: "Review missing values",
      detail: `${missingCells.toLocaleString()} missing cell${missingCells === 1 ? "" : "s"} across ${columnProfiles.filter((column) => column.missing).length} column(s). ${highMissingColumns.length ? `${highMissingColumns.length} column(s) are at least 20% missing.` : "Check whether blanks should be filled, standardized, or left as missing."}`,
      action: "clean",
      actionLabel: "Open cleaning",
    });
  }
  if (duplicateRows) {
    recommendations.push({
      id: "duplicates",
      severity: duplicateRate >= 0.05 ? "high" : "medium",
      title: "Check duplicate records",
      detail: `${duplicateRows.toLocaleString()} exact duplicate row(s) detected (${(duplicateRate * 100).toFixed(1)}% of rows). Confirm whether they represent repeated events or accidental duplicates.`,
      action: "clean",
      actionLabel: "Review cleaning",
    });
  }
  if (constantColumns.length) {
    recommendations.push({
      id: "constant",
      severity: "low",
      title: "Review constant columns",
      detail: `${constantColumns.length} column(s) contain only one distinct non-missing value. They may not add analytical value.`,
      columns: constantColumns.map((column) => column.name),
      action: "dataset",
      actionLabel: "Inspect columns",
    });
  }
  if (outlierColumns.length) {
    const totalOutliers = outlierColumns.reduce((sum, column) => sum + (column.numeric?.outliers ?? 0), 0);
    recommendations.push({
      id: "outliers",
      severity: "medium",
      title: "Investigate possible numeric outliers",
      detail: `${totalOutliers.toLocaleString()} value(s) fall outside the 1.5×IQR fences in ${outlierColumns.length} numeric column(s). These are candidates for review, not necessarily errors.`,
      columns: outlierColumns.map((column) => column.name),
      action: "analysis",
      actionLabel: "Open analysis",
    });
  }
  if (highCardinalityColumns.length) {
    recommendations.push({
      id: "cardinality",
      severity: "low",
      title: "Check high-cardinality text fields",
      detail: `${highCardinalityColumns.length} text/categorical column(s) have many distinct values. They may work better as identifiers or detail fields than chart groupings.`,
      columns: highCardinalityColumns.map((column) => column.name),
      action: "dataset",
      actionLabel: "Inspect columns",
    });
  }
  if (!recommendations.length) {
    recommendations.push({
      id: "healthy",
      severity: "good",
      title: "No common data-quality flags detected",
      detail: "No missing cells or exact duplicate rows were found, and no constant columns or IQR outliers were flagged by these checks. This does not guarantee the dataset is error-free.",
      action: "analysis",
      actionLabel: "Continue to analysis",
    });
  }

  const missingPenalty = missingRate * 45;
  const duplicatePenalty = Math.min(100, Math.max(0, duplicateRate * 100)) * 0.25;
  const constantPenalty = columns.length ? (constantColumns.length / columns.length) * 15 : 0;
  const score = Math.round(Math.min(100, Math.max(0, 100 - missingPenalty - duplicatePenalty - constantPenalty)));
  const numericColumns = columnProfiles.filter((column) => column.numeric);
  const dateColumns = columnProfiles.filter((column) => column.dateRange);

  return {
    score,
    scoreLabel: score >= 90 ? "Strong" : score >= 75 ? "Fair" : score >= 55 ? "Needs attention" : "Review recommended",
    summary: {
      rows,
      columns: columns.length,
      missingCells,
      missingRate,
      duplicateRows,
      duplicateRate,
      constantColumns: constantColumns.length,
      numericColumns: numericColumns.length,
      dateColumns: dateColumns.length,
      outlierColumns: outlierColumns.length,
    },
    columnProfiles,
    recommendations,
    methodology:
      "Score uses missing-cell rate, exact duplicate-row rate, and constant-column share. Outliers use the 1.5×IQR rule and are reported separately because unusual values are not necessarily errors and may be valid.",
  };
}
