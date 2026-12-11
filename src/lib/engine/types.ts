export type Cell = string | number | boolean | null;

export type ColumnType =
  | "integer"
  | "decimal"
  | "currency"
  | "boolean"
  | "date"
  | "time"
  | "datetime"
  | "categorical"
  | "text"
  | "identifier";

export type NumericColumnType = "integer" | "decimal" | "currency";

export type SortOrder = "month" | "weekday" | "quarter";

export interface Column {
  readonly id: string;
  readonly name: string;
  readonly originalName: string;
  readonly type: ColumnType;
  readonly inferredType: ColumnType;
  readonly typeReason: string;
  readonly typeConfidence: number;
  readonly precision?: number;
  readonly sortOrder?: SortOrder;
  readonly sortOrderStyle?: "long" | "short";
  readonly derived?: boolean;
  readonly expression?: string;
  readonly rules?: unknown;
  readonly defaultValue?: string;
  readonly extractedFrom?: string;
  readonly extractedPart?: string;
  readonly splitFrom?: string;
  readonly splitPart?: number;
  readonly delimiter?: string;
  readonly combinedFrom?: readonly string[];
  readonly separator?: string;
}

export interface ImportWarning {
  readonly type: string;
  readonly message: string;
  readonly row?: number;
}

export interface Provenance {
  readonly format?: string;
  readonly delimiter?: string;
  readonly importedAt?: string;
}

export interface PipelineHistoryEntry {
  readonly id: string;
  readonly type: string;
  readonly params: Readonly<Record<string, unknown>>;
  readonly ok: boolean;
}

export interface Dataset {
  readonly id: string;
  readonly name: string;
  readonly columns: readonly Column[];
  readonly data: Readonly<Record<string, readonly Cell[]>>;
  readonly rowCount: number;
  readonly warnings: readonly ImportWarning[];
  readonly provenance: Provenance;
  readonly history: readonly PipelineHistoryEntry[];
}

export type FilterOperator =
  | "eq"
  | "ne"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "contains"
  | "notContains"
  | "startsWith"
  | "endsWith"
  | "isMissing"
  | "notMissing";

export interface FilterCondition {
  readonly column: string;
  readonly op: FilterOperator;
  readonly value?: string;
  readonly value2?: string;
}

export interface FilterOperatorDefinition {
  readonly id: FilterOperator;
  readonly label: string;
  readonly second?: boolean;
  readonly noValue?: boolean;
}

export type AggregationOp =
  | "count"
  | "countNonMissing"
  | "distinct"
  | "sum"
  | "avg"
  | "min"
  | "max"
  | "median";

export interface Measure {
  readonly column?: string;
  readonly op: AggregationOp;
  readonly as: string;
  readonly filters?: readonly FilterCondition[];
  readonly filterMode?: "all" | "any";
}

export interface AnalysisDefinition {
  readonly id?: string;
  readonly name: string;
  readonly filters: readonly FilterCondition[];
  readonly filterMode: "all" | "any";
  readonly groupBy: readonly string[];
  readonly measures: readonly Measure[];
  readonly sortBy?: string;
  readonly sortDir?: "asc" | "desc";
  readonly limit?: number;
}

export type ResultRow = Record<string, Cell>;

export interface AnalysisResult {
  readonly columns: readonly string[];
  readonly groupBy: readonly string[];
  readonly measureNames: readonly string[];
  readonly rows: readonly ResultRow[];
  readonly warnings: readonly string[];
  readonly rowsUsed: number;
  readonly rowsTotal: number;
}

export interface KpiPart {
  readonly op: AggregationOp;
  readonly column?: string;
  readonly filters: readonly FilterCondition[];
  readonly mode?: "all" | "any";
}

export interface KpiDefinition {
  readonly id?: string;
  readonly name: string;
  readonly description?: string;
  readonly format: "number" | "currency" | "percent";
  readonly currencyCode?: string;
  readonly precision?: number;
  readonly numerator: KpiPart;
  readonly denominator?: KpiPart;
  readonly target?: { readonly value: number; readonly direction: "higher" | "lower" };
}

export interface KpiResult {
  readonly value: number | null;
  readonly formatted: string;
  readonly warnings: readonly string[];
  readonly status: "met" | "not met" | null;
  readonly numeratorRows: number;
}

export type ChartType =
  | "bar"
  | "hbar"
  | "line"
  | "area"
  | "pie"
  | "donut"
  | "stacked"
  | "grouped"
  | "scatter"
  | "histogram"
  | "table"
  | "kpi";

export type TimeGrain = "day" | "month" | "quarter" | "year";

export interface ChartSpec {
  readonly schemaVersion: 1;
  readonly id?: string;
  readonly title: string;
  readonly description: string;
  readonly type: ChartType;
  readonly source: { readonly kind: "data" } | { readonly kind: "analysis"; readonly analysisId: string };
  readonly dimension: string;
  readonly series: string;
  readonly measures: readonly Measure[];
  readonly x: string;
  readonly y: string;
  readonly column: string;
  readonly bins: string | number;
  readonly kpiId: string;
  readonly columns: readonly string[];
  readonly filters: readonly FilterCondition[];
  readonly filterMode: "all" | "any";
  readonly timeGrain: TimeGrain;
  readonly sort: { readonly by: "auto" | "value" | "label" | string; readonly dir: "asc" | "desc" };
  readonly limit: string | number;
  readonly legend: boolean;
  readonly showValues: boolean;
  readonly axis: { readonly xTitle: string; readonly yTitle: string; readonly zeroBaseline: boolean };
  readonly colors: readonly string[];
  readonly tooltip: boolean;
}

export interface ChartDataBase {
  readonly warnings: readonly string[];
  readonly rowsUsed?: number;
  readonly rowsTotal?: number;
  readonly empty: boolean;
  readonly truncated: { readonly shown: number; readonly total: number; readonly sampled?: boolean } | null;
  readonly chart: ChartType;
}

export interface CategoryPoint {
  readonly label: string;
  readonly value: number | null;
}

export interface CategoryChartData extends ChartDataBase {
  readonly kind: "category";
  readonly points: readonly CategoryPoint[];
  readonly total?: number;
  readonly measureLabel: string;
  readonly dimensionLabel: string;
}

export interface SeriesData {
  readonly name: string;
  readonly values: readonly (number | null)[];
}

export interface MultiChartData extends ChartDataBase {
  readonly kind: "multi";
  readonly categories: readonly string[];
  readonly series: readonly SeriesData[];
  readonly measureLabel: string;
  readonly dimensionLabel: string;
}

export interface ScatterPoint {
  readonly x: number;
  readonly y: number;
}

export interface ScatterChartData extends ChartDataBase {
  readonly kind: "scatter";
  readonly points: readonly ScatterPoint[];
  readonly xLabel: string;
  readonly yLabel: string;
}

export interface HistogramBin {
  readonly x0: number;
  readonly x1: number;
  readonly count: number;
}

export interface HistogramChartData extends ChartDataBase {
  readonly kind: "histogram";
  readonly bins: readonly HistogramBin[];
  readonly values: readonly number[];
  readonly label: string;
}

export interface TableColumn {
  readonly id: string;
  readonly name: string;
  readonly numeric: boolean;
}

export interface TableChartData extends ChartDataBase {
  readonly kind: "table";
  readonly columns: readonly TableColumn[];
  readonly rows: readonly (readonly Cell[])[];
}

export interface KpiChartData extends ChartDataBase {
  readonly kind: "kpi";
  readonly name: string;
  readonly description?: string;
  readonly formatted: string;
  readonly value: number | null;
  readonly status: "met" | "not met" | null;
  readonly format: "number" | "currency" | "percent";
  readonly currency?: string;
  readonly precision?: number;
}

export type ChartData =
  | CategoryChartData
  | MultiChartData
  | ScatterChartData
  | HistogramChartData
  | TableChartData
  | KpiChartData;

export type DashboardComponentType = "chart" | "table" | "kpi" | "text" | "filter" | "insight";

export interface DashboardComponentConfig {
  readonly vizId?: string;
  readonly kpiId?: string;
  readonly insightId?: string;
  readonly column?: string;
  readonly text?: string;
  readonly compact?: boolean;
  readonly showValues?: boolean;
  readonly sortBy?: string;
  readonly sortDir?: "asc" | "desc";
  readonly ignoreFilters?: boolean;
}

export interface DashboardComponent {
  readonly id: string;
  readonly type: DashboardComponentType;
  readonly title: string;
  readonly layout: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
  readonly config: DashboardComponentConfig;
}

export interface DashboardDoc {
  readonly schemaVersion: 1;
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly datasetId: string;
  readonly columns: number;
  readonly rowHeight: number;
  readonly theme: { readonly accent: string };
  readonly components: readonly DashboardComponent[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface InsightEvidence {
  readonly label: string;
  readonly value: unknown;
}

export interface Insight {
  readonly id: string;
  readonly rule: string;
  readonly kind: "fact" | "association" | "quality";
  readonly score: number;
  readonly title: string;
  readonly description: string;
  readonly metric: string;
  readonly subject: string;
  readonly evidence: readonly InsightEvidence[];
  readonly calculation: string;
  readonly limitations: readonly string[];
  readonly followUp?: string;
  readonly chartSpec?: Partial<ChartSpec>;
}

export interface InsightOptions {
  readonly minGroupSize?: number;
  readonly maxCategories?: number;
  readonly maxDims?: number;
  readonly maxMeasures?: number;
  readonly alpha?: number;
  readonly perRuleCap?: number;
  readonly totalCap?: number;
  readonly missingThreshold?: number;
  readonly measureOps?: Readonly<Record<string, "sum" | "mean">>;
}

export interface InsightReport {
  readonly insights: readonly Insight[];
  readonly skipped: readonly string[];
  readonly measureOps: Readonly<Record<string, "sum" | "mean">>;
  readonly truncated: number;
}

export interface SavedInsight {
  readonly id: string;
  readonly status: "saved" | "dismissed";
  readonly savedAt: string;
  readonly insight?: Insight;
}

export interface WorkspaceEntry {
  readonly source: Dataset;
  readonly steps: readonly PipelineStep[];
  readonly analyses: readonly AnalysisDefinition[];
  readonly kpis: readonly KpiDefinition[];
  readonly visualizations: readonly ChartSpec[];
  readonly dashboards: readonly DashboardDoc[];
  readonly insights: readonly SavedInsight[];
  readonly insightOptions: InsightOptions;
}

export interface StepField {
  readonly name: string;
  readonly kind:
    | "text"
    | "number"
    | "select"
    | "column"
    | "columns"
    | "type"
    | "conditions"
    | "conditionalRules"
    | "splitNames";
  readonly label: string;
  readonly options?: readonly (readonly [string, string])[];
  readonly default?: string | number;
  readonly types?: "any" | "text" | "numeric" | "date";
}

export interface PipelineStep {
  readonly id: string;
  readonly type: string;
  readonly params: Readonly<Record<string, unknown>>;
}

export interface StepResult {
  readonly dataset: Dataset;
  readonly summary: string;
}

export interface StepDefinition {
  readonly label: string;
  readonly description?: string;
  readonly params: readonly StepField[];
  readonly apply: (dataset: Dataset, params: Readonly<Record<string, unknown>>) => StepResult;
}

export interface StepRunResult {
  readonly stepId: string;
  readonly ok: boolean;
  readonly summary?: string;
  readonly error?: string;
  readonly rowsBefore?: number;
  readonly rowsAfter?: number;
}

export interface PipelineRun {
  readonly dataset: Dataset;
  readonly results: readonly StepRunResult[];
}

export interface DescriptiveStats {
  readonly count: number;
  readonly missing: number;
  readonly invalid: number;
  readonly distinct: number;
  readonly sum: number | null;
  readonly mean: number | null;
  readonly median: number | null;
  readonly min: number | null;
  readonly max: number | null;
  readonly range: number | null;
  readonly variance: number | null;
  readonly stdDev: number | null;
  readonly q1: number | null;
  readonly q3: number | null;
  readonly iqr: number | null;
  readonly warnings: readonly string[];
}

export interface CategoricalStats {
  readonly count: number;
  readonly missing: number;
  readonly distinct: number;
  readonly top: readonly { readonly value: string; readonly count: number }[];
}

export interface CorrelationResult {
  readonly r: number | null;
  readonly n: number;
  readonly p: number | null;
  readonly warnings: readonly string[];
}

export interface WorkspaceDataset extends Dataset {
  readonly sourceRowCount: number;
  readonly originalDataset: Dataset;
  readonly pipeline: {
    readonly steps: readonly PipelineStep[];
    readonly results: readonly StepRunResult[];
  };
  readonly analyses: readonly AnalysisDefinition[];
  readonly kpis: readonly KpiDefinition[];
  readonly visualizations: readonly ChartSpec[];
  readonly dashboards: readonly DashboardDoc[];
  readonly insights: readonly SavedInsight[];
  readonly insightOptions: InsightOptions;
}
