import { describeColumn, flagOutlierValues, modeOfColumn } from "../analytics/numiq";
import { evaluateCondition, validateCondition, type ConditionalCondition } from "./conditional";
import { inferColumnType, isNumericType, parseBoolean, parseDate, parseNumber, parseTime } from "./dataTypes";
import { addColumn, isNullValue, mapColumn, requireColumn, selectRows, setColumnType } from "./dataset";
import { compileExpression } from "./expression";
import { evaluateFilters } from "./filters";
import { sortIndices } from "./sorting";
import type {
  Cell,
  ColumnType,
  FilterCondition,
  StepDefinition,
  StepField,
  StepResult,
} from "./types";

const plural = (count: number, word: string): string =>
  `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;

const isTextual = (column: { readonly type: ColumnType }): boolean =>
  ["text", "categorical", "identifier"].includes(column.type);

const stringParam = (params: Readonly<Record<string, unknown>>, key: string, fallback = ""): string =>
  typeof params[key] === "string" ? (params[key] as string) : fallback;

const numberParam = (params: Readonly<Record<string, unknown>>, key: string, fallback: number): number => {
  const value = params[key];
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
  return fallback;
};

const stringArrayParam = (params: Readonly<Record<string, unknown>>, key: string): string[] =>
  Array.isArray(params[key]) ? (params[key] as unknown[]).filter((value): value is string => typeof value === "string") : [];

const conditionsParam = (params: Readonly<Record<string, unknown>>, key: string): FilterCondition[] =>
  Array.isArray(params[key]) ? (params[key] as FilterCondition[]) : [];

interface ConditionalRule {
  readonly match?: "all" | "any";
  readonly conditions: readonly ConditionalCondition[];
  readonly result: string;
}

const rulesParam = (params: Readonly<Record<string, unknown>>, key: string): ConditionalRule[] =>
  Array.isArray(params[key]) ? (params[key] as ConditionalRule[]) : [];

function parseConstant(value: string, columnType: ColumnType): Cell {
  if (isNumericType(columnType)) {
    const number = parseNumber(value);
    if (number === null) throw new Error(`“${value}” is not a number.`);
    return number;
  }
  if (columnType === "boolean") {
    const boolean = parseBoolean(value);
    if (boolean === null) throw new Error("Enter true or false.");
    return boolean;
  }
  if (columnType === "date" || columnType === "datetime") {
    const date = parseDate(value);
    if (!date) throw new Error("Enter a supported date such as 2024-03-31 or 31/01/2024.");
    return columnType === "date" ? date.toISOString().slice(0, 10) : date.toISOString();
  }
  if (columnType === "time") {
    const time = parseTime(value);
    if (!time) throw new Error("Enter a time such as 14:30 or 14:30:00.");
    return time;
  }
  return value;
}

function convertRuleResult(value: string, columnType: ColumnType, columnName: string, rowIndex: number): Cell {
  if (value === "") return null;
  if (isNumericType(columnType)) {
    const number = parseNumber(value);
    if (number === null) throw new Error(`Rule result “${value}” is not a valid ${columnType} value for “${columnName}” (row ${rowIndex + 1}).`);
    return number;
  }
  if (columnType === "boolean") {
    const boolean = parseBoolean(value);
    if (boolean === null) throw new Error(`Rule result “${value}” is not true/false or yes/no for “${columnName}” (row ${rowIndex + 1}).`);
    return boolean;
  }
  if (columnType === "date" || columnType === "datetime") {
    const date = parseDate(value);
    if (!date) throw new Error(`Rule result “${value}” is not a valid date for “${columnName}” (row ${rowIndex + 1}).`);
    return columnType === "date" ? date.toISOString().slice(0, 10) : date.toISOString();
  }
  if (columnType === "time") {
    const time = parseTime(value);
    if (!time) throw new Error(`Rule result “${value}” is not a valid time for “${columnName}” (row ${rowIndex + 1}).`);
    return time;
  }
  return value;
}

function isoWeek(date: Date): number {
  const value = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  value.setUTCDate(value.getUTCDate() + 4 - (value.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(value.getUTCFullYear(), 0, 1));
  return Math.ceil(((value.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

const columnField = (name: string, label: string, types: StepField["types"] = "any"): StepField => ({
  name,
  kind: "column",
  label,
  types,
});

const selectField = (name: string, label: string, options: readonly (readonly [string, string])[], fallback?: string): StepField => ({
  name,
  kind: "select",
  label,
  options,
  ...(fallback ? { default: fallback } : {}),
});

const textField = (name: string, label: string, fallback?: string): StepField => ({
  name,
  kind: "text",
  label,
  ...(fallback !== undefined ? { default: fallback } : {}),
});

export const STEPS: Record<string, StepDefinition> = {
  filterRows: {
    label: "Filter rows",
    description: "Keep or remove rows that match conditions.",
    params: [
      selectField("action", "Action", [["keep", "Keep matching rows"], ["remove", "Remove matching rows"]], "keep"),
      selectField("mode", "Match", [["all", "All conditions"], ["any", "Any condition"]], "all"),
      { name: "conditions", kind: "conditions", label: "Conditions" },
    ],
    apply(dataset, params): StepResult {
      const action = stringParam(params, "action", "keep");
      const mode = stringParam(params, "mode", "all") === "any" ? "any" : "all";
      const conditions = conditionsParam(params, "conditions");
      if (!conditions.length) throw new Error("Add at least one condition.");
      const hits = new Set(evaluateFilters(dataset, conditions, mode));
      const keep = Array.from({ length: dataset.rowCount }, (_, index) => index).filter((index) =>
        action === "keep" ? hits.has(index) : !hits.has(index),
      );
      return {
        dataset: selectRows(dataset, keep),
        summary: `${action === "keep" ? "Kept" : "Removed matching rows, kept"} ${plural(keep.length, "row")}; removed ${plural(dataset.rowCount - keep.length, "row")}.`,
      };
    },
  },

  dropMissing: {
    label: "Remove rows with missing values",
    params: [{ name: "columns", kind: "columns", label: "Drop a row if any of these are missing" }],
    apply(dataset, params) {
      const columns = stringArrayParam(params, "columns");
      if (!columns.length) throw new Error("Choose at least one column.");
      columns.forEach((id) => requireColumn(dataset, id));
      const keep: number[] = [];
      for (let index = 0; index < dataset.rowCount; index += 1) {
        if (columns.every((id) => !isNullValue(dataset.data[id]?.[index] ?? null))) keep.push(index);
      }
      return {
        dataset: selectRows(dataset, keep),
        summary: `Removed ${plural(dataset.rowCount - keep.length, "row")} with missing values in ${plural(columns.length, "column")}.`,
      };
    },
  },

  fillMissing: {
    label: "Fill missing values",
    params: [
      columnField("column", "Column"),
      selectField("method", "Fill with", [["mean", "Mean (numeric)"], ["median", "Median (numeric)"], ["mode", "Most common value"], ["constant", "A constant"]], "median"),
      textField("constant", "Constant (if chosen)"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const method = stringParam(params, "method", "median");
      const column = requireColumn(dataset, columnId);
      const values = dataset.data[columnId] ?? [];
      const missing = values.filter(isNullValue).length;
      let fill: Cell;

      if (method === "mean" || method === "median") {
        if (!isNumericType(column.type)) throw new Error(`“${column.name}” is ${column.type}; mean and median need a numeric column.`);
        const stats = describeColumn(dataset, columnId);
        if (!stats.count) throw new Error(`“${column.name}” has no values to compute a ${method} from.`);
        fill = method === "mean" ? stats.mean : stats.median;
      } else if (method === "mode") {
        const mode = modeOfColumn(dataset, columnId);
        if (mode === null) throw new Error(`“${column.name}” has no values to find a most common value in.`);
        fill = mode as Cell;
      } else if (method === "constant") {
        const constant = stringParam(params, "constant");
        if (constant === "") throw new Error("Enter a constant.");
        fill = parseConstant(constant, column.type);
      } else {
        throw new Error(`Unknown method: ${method}`);
      }

      return {
        dataset: mapColumn(dataset, columnId, (value) => (isNullValue(value) ? fill : value)),
        summary: `Filled ${plural(missing, "missing cell")} in “${column.name}” with ${method === "constant" ? "the constant" : `the ${method}`} ${typeof fill === "number" ? Number(fill.toFixed(6)) : fill}.`,
      };
    },
  },

  dedupe: {
    label: "Remove duplicate rows",
    params: [{ name: "columns", kind: "columns", label: "Rows are duplicates when these match (none selected = all columns)" }],
    apply(dataset, params) {
      const selected = stringArrayParam(params, "columns");
      const ids = selected.length ? selected : dataset.columns.map((column) => column.id);
      ids.forEach((id) => requireColumn(dataset, id));
      const seen = new Set<string>();
      const keep: number[] = [];
      for (let index = 0; index < dataset.rowCount; index += 1) {
        const key = JSON.stringify(ids.map((id) => dataset.data[id]?.[index] ?? null));
        if (!seen.has(key)) {
          seen.add(key);
          keep.push(index);
        }
      }
      return {
        dataset: selectRows(dataset, keep),
        summary: `Removed ${plural(dataset.rowCount - keep.length, "duplicate row")}, keeping the first occurrence of each.`,
      };
    },
  },

  changeCase: {
    label: "Change text case",
    params: [
      columnField("column", "Column", "text"),
      selectField("mode", "Case", [["lower", "lowercase"], ["upper", "UPPERCASE"], ["title", "Title Case"]], "lower"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const mode = stringParam(params, "mode", "lower");
      const column = requireColumn(dataset, columnId);
      if (!isTextual(column)) throw new Error(`“${column.name}” is ${column.type}, not text.`);
      const transform = {
        lower: (value: string) => value.toLowerCase(),
        upper: (value: string) => value.toUpperCase(),
        title: (value: string) => value.toLowerCase().replace(/(^|[\s-])(\p{L})/gu, (_, prefix: string, letter: string) => prefix + letter.toUpperCase()),
      }[mode];
      if (!transform) throw new Error(`Unknown case mode: ${mode}`);
      let changed = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value)) return value;
        const next = transform(String(value));
        if (next !== value) changed += 1;
        return next;
      });
      return { dataset: output, summary: `Changed ${plural(changed, "cell")} in “${column.name}” to ${mode} case.` };
    },
  },

  trimWhitespace: {
    label: "Trim whitespace",
    params: [columnField("column", "Text column", "text")],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const column = requireColumn(dataset, columnId);
      if (!isTextual(column)) throw new Error(`“${column.name}” is ${column.type}, not text.`);
      let changed = 0;
      let blanked = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value)) return value;
        const trimmed = String(value).trim();
        if (trimmed !== value) changed += 1;
        if (trimmed === "") {
          if (String(value) !== "") blanked += 1;
          return null;
        }
        return trimmed;
      });
      return {
        dataset: output,
        summary: `Trimmed ${plural(changed, "cell")} in “${column.name}”${blanked ? `; ${plural(blanked, "whitespace-only cell")} became missing` : ""}.`,
      };
    },
  },

  normalizeWhitespace: {
    label: "Normalize whitespace",
    params: [columnField("column", "Text column", "text")],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const column = requireColumn(dataset, columnId);
      if (!isTextual(column)) throw new Error(`“${column.name}” is ${column.type}, not text.`);
      let changed = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value)) return value;
        const normalized = String(value).trim().replace(/\s+/gu, " ");
        if (normalized !== value) changed += 1;
        return normalized === "" ? null : normalized;
      });
      return { dataset: output, summary: `Normalized repeated and surrounding whitespace in ${plural(changed, "cell")} of “${column.name}”.` };
    },
  },

  missingMarkers: {
    label: "Convert text markers to missing values",
    params: [
      columnField("column", "Text column", "text"),
      textField("markers", "Markers (comma-separated)", "N/A, NA, NULL, null, -, --"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const column = requireColumn(dataset, columnId);
      if (!isTextual(column)) throw new Error(`“${column.name}” is ${column.type}, not text.`);
      const tokens = stringParam(params, "markers", "N/A, NA, NULL, null, -, --")
        .split(",")
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
      if (!tokens.length) throw new Error("Enter at least one marker, separated by commas.");
      const lookup = new Set(tokens);
      let changed = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value)) return value;
        if (lookup.has(String(value).trim().toLowerCase())) {
          changed += 1;
          return null;
        }
        return value;
      });
      return {
        dataset: output,
        summary: `Converted ${plural(changed, "cell")} in “${column.name}” to missing values. Matching ignores surrounding spaces and letter case.`,
      };
    },
  },

  replaceText: {
    label: "Replace text",
    params: [
      columnField("column", "Column", "text"),
      textField("find", "Find"),
      textField("replaceWith", "Replace with"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const column = requireColumn(dataset, columnId);
      if (!isTextual(column)) throw new Error(`“${column.name}” is ${column.type}, not text.`);
      const find = stringParam(params, "find");
      const replacement = stringParam(params, "replaceWith");
      if (!find) throw new Error("Enter the text to find.");
      let changed = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value) || !String(value).includes(find)) return value;
        changed += 1;
        return String(value).split(find).join(replacement);
      });
      return { dataset: output, summary: `Replaced “${find}” in ${plural(changed, "cell")} of “${column.name}”.` };
    },
  },

  convertType: {
    label: "Change column type",
    params: [columnField("column", "Column"), { name: "type", kind: "type", label: "New type" }],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const type = stringParam(params, "type", "text") as ColumnType;
      const column = requireColumn(dataset, columnId);
      const before = (dataset.data[columnId] ?? []).filter(isNullValue).length;
      const output = setColumnType(dataset, columnId, type);
      const lost = (output.data[columnId] ?? []).filter(isNullValue).length - before;
      return {
        dataset: output,
        summary: `“${column.name}” is now ${type}.${lost > 0 ? ` ${plural(lost, "value")} could not be converted and became missing.` : " No values were lost."}`,
      };
    },
  },

  round: {
    label: "Round numbers",
    params: [columnField("column", "Column", "numeric"), { name: "decimals", kind: "number", label: "Decimal places", default: 2 }],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const column = requireColumn(dataset, columnId);
      if (!isNumericType(column.type)) throw new Error(`“${column.name}” is not numeric.`);
      const decimals = numberParam(params, "decimals", 2);
      if (!Number.isInteger(decimals) || decimals < 0 || decimals > 10) throw new Error("Decimal places must be a whole number from 0 to 10.");
      const factor = 10 ** decimals;
      let changed = 0;
      const output = mapColumn(dataset, columnId, (value) => {
        if (isNullValue(value) || typeof value !== "number") return value;
        const rounded = Math.round((value + Number.EPSILON) * factor) / factor;
        if (rounded !== value) changed += 1;
        return rounded;
      });
      return {
        dataset: decimals === 0 ? setColumnType(output, columnId, "integer") : output,
        summary: `Rounded ${plural(changed, "value")} in “${column.name}” to ${decimals} decimal place${decimals === 1 ? "" : "s"}.`,
      };
    },
  },

  calcColumn: {
    label: "Add calculated column",
    params: [textField("name", "New column name"), textField("expression", "Expression, e.g. [units] * [unit_price]")],
    apply(dataset, params) {
      const name = stringParam(params, "name").trim();
      const expression = stringParam(params, "expression");
      if (!name) throw new Error("Enter a name for the new column.");
      const compiled = compileExpression(expression, dataset);
      const values: Cell[] = Array.from({ length: dataset.rowCount }, (_, index) => compiled.evaluate(index));
      const nulls = values.filter(isNullValue).length;
      const type: ColumnType = values.every((value) => isNullValue(value) || (typeof value === "number" && Number.isInteger(value))) ? "integer" : "decimal";
      const added = addColumn(dataset, name, type, values, { expression });
      return {
        dataset: added.dataset,
        summary: `Added “${added.column.name}” = ${expression}.${nulls ? ` ${plural(nulls, "row")} are missing because an input was missing or a division by zero occurred.` : ""}`,
      };
    },
  },

  renameColumn: {
    label: "Rename column",
    params: [columnField("column", "Column to rename"), textField("name", "New column name")],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const nextName = stringParam(params, "name").trim();
      const current = requireColumn(dataset, columnId);
      if (!nextName) throw new Error("Enter a new column name.");
      if (dataset.columns.some((column) => column.id !== columnId && column.name.trim().toLowerCase() === nextName.toLowerCase())) {
        throw new Error(`A column named “${nextName}” already exists.`);
      }
      if (current.name === nextName) throw new Error("The new name is the same as the current name.");
      return {
        dataset: { ...dataset, columns: dataset.columns.map((column) => (column.id === columnId ? { ...column, name: nextName } : column)) },
        summary: `Renamed column “${current.name}” to “${nextName}”.`,
      };
    },
  },

  deleteColumn: {
    label: "Delete column",
    params: [columnField("column", "Column to delete")],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const current = requireColumn(dataset, columnId);
      if (dataset.columns.length <= 1) throw new Error("A dataset must keep at least one column.");
      const columns = dataset.columns.filter((column) => column.id !== columnId);
      const data = { ...dataset.data };
      delete (data as Record<string, readonly Cell[]>)[columnId];
      return {
        dataset: { ...dataset, columns, data },
        summary: `Deleted column “${current.name}”. ${columns.length} column${columns.length === 1 ? "" : "s"} remain.`,
      };
    },
  },

  updateConditional: {
    label: "Update existing column (IF rules)",
    params: [
      columnField("column", "Column to update"),
      { name: "rules", kind: "conditionalRules", label: "Rules" },
      textField("defaultValue", "Else / fallback value (leave blank to keep existing values)"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const rules = rulesParam(params, "rules");
      const defaultValue = stringParam(params, "defaultValue");
      const target = requireColumn(dataset, columnId);
      if (!rules.length) throw new Error("Add at least one IF rule.");
      rules.forEach((rule, index) => {
        if (!(rule.conditions ?? []).length) throw new Error(`Rule ${index + 1} needs at least one condition.`);
        if (rule.result === undefined || rule.result === "") throw new Error(`Enter a result value for rule ${index + 1}.`);
        rule.conditions.forEach((condition) => {
          if (!condition.column) throw new Error(`Choose a column in rule ${index + 1}.`);
          validateCondition(dataset, condition);
        });
      });
      let changed = 0;
      const values = (dataset.data[columnId] ?? []).map((current, rowIndex) => {
        let result: string | undefined;
        for (const rule of rules) {
          const tests = rule.conditions.map((condition) => evaluateCondition(dataset, rowIndex, condition));
          if ((rule.match === "any" ? tests.some(Boolean) : tests.every(Boolean))) {
            result = rule.result;
            break;
          }
        }
        if (result === undefined) result = defaultValue === "" ? (current === null ? "" : String(current)) : defaultValue;
        const next = convertRuleResult(result, target.type, target.name, rowIndex);
        if (!Object.is(next, current)) changed += 1;
        return next;
      });
      return {
        dataset: { ...dataset, data: { ...dataset.data, [columnId]: values } },
        summary: `Updated ${plural(changed, "cell")} in existing column “${target.name}” using ${plural(rules.length, "IF rule")}.`,
      };
    },
  },

  conditionalColumn: {
    label: "Add conditional column (IF rules)",
    params: [
      textField("name", "New column name"),
      { name: "rules", kind: "conditionalRules", label: "Rules" },
      textField("defaultValue", "Else / fallback value (leave blank for missing)"),
    ],
    apply(dataset, params) {
      const columnName = stringParam(params, "name").trim();
      const rules = rulesParam(params, "rules");
      const defaultValue = stringParam(params, "defaultValue");
      if (!columnName) throw new Error("Enter a name for the new column.");
      if (!rules.length) throw new Error("Add at least one IF rule.");
      rules.forEach((rule, index) => {
        if (!(rule.conditions ?? []).length) throw new Error(`Rule ${index + 1} needs at least one condition.`);
        if (rule.result === undefined || rule.result === "") throw new Error(`Enter a result value for rule ${index + 1}.`);
        rule.conditions.forEach((condition) => {
          if (!condition.column) throw new Error(`Choose a column in rule ${index + 1}.`);
          validateCondition(dataset, condition);
        });
      });
      const raw = Array.from({ length: dataset.rowCount }, (_, rowIndex) => {
        for (const rule of rules) {
          const tests = rule.conditions.map((condition) => evaluateCondition(dataset, rowIndex, condition));
          if (rule.match === "any" ? tests.some(Boolean) : tests.every(Boolean)) return String(rule.result);
        }
        return defaultValue === "" ? null : defaultValue;
      });
      const inferred = inferColumnType(raw, { name: columnName });
      const values: Cell[] = raw.map((value) => {
        if (value === null) return null;
        if (isNumericType(inferred.type)) return parseNumber(value);
        if (inferred.type === "boolean") return parseBoolean(value);
        if (inferred.type === "date" || inferred.type === "datetime") {
          const date = parseDate(value);
          return date ? (inferred.type === "date" ? date.toISOString().slice(0, 10) : date.toISOString()) : null;
        }
        if (inferred.type === "time") return parseTime(value);
        return value;
      });
      const added = addColumn(dataset, columnName, inferred.type, values, { rules, defaultValue });
      const nulls = values.filter(isNullValue).length;
      return {
        dataset: added.dataset,
        summary: `Added conditional column “${added.column.name}” using ${plural(rules.length, "IF rule")}.${nulls ? ` ${plural(nulls, "row")} have a missing result.` : ""}`,
      };
    },
  },

  splitColumn: {
    label: "Split column by delimiter",
    params: [
      columnField("column", "Column to split"),
      textField("delimiter", "Delimiter (for example , or -)"),
      { name: "parts", kind: "number", label: "Number of output parts", default: 2 },
      { name: "outputNames", kind: "splitNames", label: "Names for new columns" },
      selectField("trim", "Trim surrounding whitespace", [["yes", "Yes"], ["no", "No"]], "yes"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const delimiter = stringParam(params, "delimiter");
      const count = numberParam(params, "parts", 2);
      const outputNames = stringArrayParam(params, "outputNames");
      const trim = stringParam(params, "trim", "yes");
      const column = requireColumn(dataset, columnId);
      if (!delimiter) throw new Error("Enter a non-empty delimiter.");
      if (!Number.isInteger(count) || count < 2 || count > 10) throw new Error("Choose between 2 and 10 output parts.");
      const names = Array.from({ length: count }, (_, index) => outputNames[index] === undefined ? `${column.name} part ${index + 1}` : String(outputNames[index]).trim());
      if (names.some((name) => !name)) throw new Error("Enter a name for every output column.");
      const normalizedNames = names.map((name) => name.toLowerCase());
      if (new Set(normalizedNames).size !== normalizedNames.length) throw new Error("Output column names must be unique.");
      const collision = names.find((name) => dataset.columns.some((candidate) => candidate.name.trim().toLowerCase() === name.toLowerCase()));
      if (collision) throw new Error(`A column named “${collision}” already exists. Choose a different name.`);
      let output = dataset;
      const split = (dataset.data[columnId] ?? []).map((value) => {
        if (isNullValue(value)) return [];
        const pieces = String(value).split(delimiter);
        const values = Array.from({ length: count }, (_, index) => (index === count - 1 ? pieces.slice(index).join(delimiter) : pieces[index]));
        return trim === "yes" ? values.map((piece) => (piece === undefined ? undefined : piece.trim())) : values;
      });
      for (let index = 0; index < count; index += 1) {
        const values = split.map((pieces) => (pieces[index] === undefined || pieces[index] === "" ? null : pieces[index] ?? null));
        const added = addColumn(output, names[index] ?? "", "text", values, { splitFrom: columnId, splitPart: index + 1, delimiter });
        output = added.dataset;
      }
      const unmatched = split.filter((pieces) => pieces.length < 2).length;
      return {
        dataset: output,
        summary: `Split “${column.name}” into ${count} columns using ${JSON.stringify(delimiter)}. The original column was kept.${unmatched ? ` ${plural(unmatched, "row")} had no delimiter match.` : ""}`,
      };
    },
  },

  reorderColumns: {
    label: "Move column position",
    params: [
      columnField("column", "Column to move"),
      selectField("direction", "Move direction", [["left", "One position left"], ["right", "One position right"]]),
      { name: "targetPosition", kind: "number", label: "Move directly to position (1 = first)" },
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const direction = stringParam(params, "direction");
      const current = requireColumn(dataset, columnId);
      const index = dataset.columns.findIndex((column) => column.id === columnId);
      const columns = [...dataset.columns];
      const targetRaw = params.targetPosition;
      if (targetRaw !== undefined && targetRaw !== null && String(targetRaw).trim() !== "") {
        const target = Number(targetRaw) - 1;
        if (!Number.isInteger(target) || target < 0 || target >= columns.length) throw new Error(`Enter a target position from 1 to ${columns.length}.`);
        if (target === index) throw new Error(`“${current.name}” is already at position ${target + 1}.`);
        columns.splice(index, 1);
        columns.splice(target, 0, current);
        return { dataset: { ...dataset, columns }, summary: `Moved “${current.name}” directly to position ${target + 1}.` };
      }
      if (direction !== "left" && direction !== "right") throw new Error("Choose left or right, or enter a target position.");
      const target = index + (direction === "left" ? -1 : 1);
      if (target < 0 || target >= columns.length) throw new Error(`“${current.name}” is already at the ${direction} edge.`);
      const currentColumn = columns[index];
      const targetColumn = columns[target];
      if (!currentColumn || !targetColumn) throw new Error("That position is not available.");
      columns[index] = targetColumn;
      columns[target] = currentColumn;
      return { dataset: { ...dataset, columns }, summary: `Moved “${current.name}” one position ${direction}.` };
    },
  },

  setPrecision: {
    label: "Set numeric display precision",
    params: [
      columnField("column", "Numeric column", "numeric"),
      selectField("precision", "Decimal places", Array.from({ length: 11 }, (_, index) => [String(index), String(index)] as const), "3"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const precision = Number(stringParam(params, "precision", "3"));
      const current = requireColumn(dataset, columnId);
      if (!isNumericType(current.type)) throw new Error(`“${current.name}” is not numeric.`);
      if (!Number.isInteger(precision) || precision < 0 || precision > 10) throw new Error("Decimal places must be between 0 and 10.");
      return {
        dataset: { ...dataset, columns: dataset.columns.map((column) => (column.id === columnId ? { ...column, precision } : column)) },
        summary: `Set display precision for “${current.name}” to ${precision} decimal place${precision === 1 ? "" : "s"}. Values and calculations are unchanged.`,
      };
    },
  },

  combineColumns: {
    label: "Combine columns",
    params: [
      textField("name", "New column name"),
      { name: "columns", kind: "columns", label: "Columns to combine (select at least two)" },
      textField("separator", "Separator between values"),
      selectField("skipMissing", "Skip missing values", [["yes", "Yes"], ["no", "No"]], "yes"),
    ],
    apply(dataset, params) {
      const name = stringParam(params, "name").trim();
      const columns = stringArrayParam(params, "columns");
      const separator = stringParam(params, "separator", " ");
      const skipMissing = stringParam(params, "skipMissing", "yes");
      if (!name) throw new Error("Enter a name for the new column.");
      if (columns.length < 2) throw new Error("Choose at least two columns to combine.");
      columns.forEach((id) => requireColumn(dataset, id));
      const values: Cell[] = Array.from({ length: dataset.rowCount }, (_, index) => {
        const parts = columns.map((id) => dataset.data[id]?.[index] ?? null);
        if (skipMissing === "yes") {
          const present = parts.filter((value) => !isNullValue(value) && String(value).trim() !== "").map(String);
          return present.length ? present.join(separator) : null;
        }
        if (parts.some(isNullValue)) return null;
        return parts.map(String).join(separator);
      });
      const added = addColumn(dataset, name, "text", values, { combinedFrom: columns, separator });
      return {
        dataset: added.dataset,
        summary: `Combined ${plural(columns.length, "column")} into “${added.column.name}”. ${plural(values.filter(isNullValue).length, "row")} had no output.`,
      };
    },
  },

  extractDate: {
    label: "Extract date/time part",
    params: [
      columnField("column", "Date, time or datetime column", "date"),
      selectField("part", "Component", [
        ["year", "Year"], ["quarter", "Quarter"], ["month", "Month number (1–12)"], ["monthName", "Month name"],
        ["weekNumber", "Week number (ISO)"], ["day", "Day of month"], ["weekday", "Weekday name"],
        ["weekdayNumber", "Weekday number (Monday = 1)"], ["date", "Calendar date"], ["hour", "Hour"],
        ["minute", "Minute"], ["time", "Time (HH:mm:ss)"],
      ], "month"),
      selectField("nameStyle", "Name style (month / weekday)", [["long", "Long (January, Monday)"], ["short", "Short (Jan, Mon)"]], "long"),
      textField("outputName", "New column name (optional)"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const part = stringParam(params, "part", "month");
      const nameStyle = stringParam(params, "nameStyle", "long");
      const outputName = stringParam(params, "outputName");
      const column = requireColumn(dataset, columnId);
      if (!["date", "datetime", "time"].includes(column.type)) throw new Error(`“${column.name}” is ${column.type}, not a date/time column.`);
      const dateParts = ["year", "quarter", "month", "monthName", "weekNumber", "day", "weekday", "weekdayNumber", "date"];
      const timeParts = ["hour", "minute", "time"];
      if (column.type === "time" && !timeParts.includes(part)) throw new Error("Time-only columns support Hour, Minute, and Time extraction.");
      if (column.type === "date" && timeParts.includes(part)) throw new Error("Choose a time component from a datetime or time column.");
      if (![...dateParts, ...timeParts].includes(part)) throw new Error(`Unknown date/time component: ${part}`);

      const monthsLong = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      const monthsShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const weekdaysLong = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const weekdaysShort = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const months = nameStyle === "short" ? monthsShort : monthsLong;
      const weekdays = nameStyle === "short" ? weekdaysShort : weekdaysLong;

      const values = (dataset.data[columnId] ?? []).map((value): Cell => {
        if (isNullValue(value)) return null;
        if (column.type === "time") {
          const time = parseTime(String(value));
          if (!time) return null;
          const [hours, minutes] = time.split(":").map(Number);
          return part === "hour" ? hours ?? null : part === "minute" ? minutes ?? null : time;
        }
        const date = parseDate(String(value));
        if (!date) return null;
        const month = date.getUTCMonth();
        const weekday = date.getUTCDay();
        switch (part) {
          case "year": return date.getUTCFullYear();
          case "quarter": return Math.floor(month / 3) + 1;
          case "month": return month + 1;
          case "monthName": return months[month] ?? null;
          case "weekNumber": return isoWeek(date);
          case "day": return date.getUTCDate();
          case "weekday": return weekdays[weekday] ?? null;
          case "weekdayNumber": return weekday === 0 ? 7 : weekday;
          case "date": return date.toISOString().slice(0, 10);
          case "hour": return date.getUTCHours();
          case "minute": return date.getUTCMinutes();
          case "time": return date.toISOString().slice(11, 19);
          default: return null;
        }
      });
      const names: Record<string, string> = {
        monthName: `month name${nameStyle === "short" ? " (short)" : ""}`,
        weekNumber: "week number",
        weekday: `weekday${nameStyle === "short" ? " (short)" : ""}`,
        weekdayNumber: "weekday number",
      };
      const generatedName = `${column.name} (${names[part] ?? part})`;
      const name = outputName.trim() || generatedName;
      const type: ColumnType = ["monthName", "weekday"].includes(part) ? "categorical" : part === "date" ? "date" : part === "time" ? "time" : "integer";
      const sortOrder = part === "monthName" ? "month" : part === "weekday" ? "weekday" : part === "quarter" ? "quarter" : undefined;
      const added = addColumn(dataset, name, type, values, {
        extractedFrom: columnId,
        extractedPart: part,
        ...(sortOrder ? { sortOrder } : {}),
        ...(nameStyle === "short" && ["monthName", "weekday"].includes(part) ? { sortOrderStyle: "short" } : {}),
      });
      return {
        dataset: added.dataset,
        summary: `Added “${added.column.name}” from “${column.name}”. ${plural(values.filter(isNullValue).length, "row")} had no valid source value.`,
      };
    },
  },

  flagOutliers: {
    label: "Flag potential outliers",
    params: [
      columnField("column", "Numeric column", "numeric"),
      { name: "multiplier", kind: "number", label: "IQR multiplier", default: 1.5 },
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const multiplier = numberParam(params, "multiplier", 1.5);
      const column = requireColumn(dataset, columnId);
      if (!isNumericType(column.type)) throw new Error(`“${column.name}” is not numeric.`);
      if (!(multiplier > 0)) throw new Error("The IQR multiplier must be greater than 0.");
      const result = flagOutlierValues(dataset.data[columnId] ?? [], multiplier);
      const added = addColumn(dataset, `${column.name} (outlier)`, "boolean", result.flags);
      return {
        dataset: added.dataset,
        summary: `Flagged ${plural(result.count, "row")} outside [${result.lower === null ? "—" : Number(result.lower.toFixed(4))}, ${result.upper === null ? "—" : Number(result.upper.toFixed(4))}] (Q1/Q3 ± ${multiplier}×IQR) in “${added.column.name}”. No rows were removed.`,
      };
    },
  },

  sort: {
    label: "Sort rows",
    params: [
      columnField("column", "Column"),
      selectField("direction", "Direction", [["asc", "Ascending"], ["desc", "Descending"]], "asc"),
    ],
    apply(dataset, params) {
      const columnId = stringParam(params, "column");
      const direction = stringParam(params, "direction", "asc") === "desc" ? "desc" : "asc";
      const column = requireColumn(dataset, columnId);
      return {
        dataset: selectRows(dataset, sortIndices(dataset, columnId, direction)),
        summary: `Sorted ${plural(dataset.rowCount, "row")} by “${column.name}” ${direction === "desc" ? "descending" : "ascending"}; missing values last.`,
      };
    },
  },
};

export const STEP_TYPES = Object.keys(STEPS);
