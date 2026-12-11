import { isNumericType, parseBoolean, parseDate, parseNumber, parseTime } from "./dataTypes";
import { isNullValue, requireColumn } from "./dataset";
import type { Cell, Dataset, FilterCondition, FilterOperator, FilterOperatorDefinition } from "./types";

export const FILTER_OPS: readonly FilterOperatorDefinition[] = [
  { id: "eq", label: "equals" },
  { id: "ne", label: "does not equal" },
  { id: "gt", label: "is greater than" },
  { id: "gte", label: "is at least" },
  { id: "lt", label: "is less than" },
  { id: "lte", label: "is at most" },
  { id: "between", label: "is between", second: true },
  { id: "contains", label: "contains" },
  { id: "notContains", label: "does not contain" },
  { id: "startsWith", label: "starts with" },
  { id: "endsWith", label: "ends with" },
  { id: "isMissing", label: "is missing", noValue: true },
  { id: "notMissing", label: "is not missing", noValue: true },
];

const operatorDefinition = (id: FilterOperator): FilterOperatorDefinition | undefined =>
  FILTER_OPS.find((operator) => operator.id === id);

type Comparable = string | number | boolean;

function keyFor(type: string, value: Cell): Comparable | null {
  if (isNullValue(value)) return null;
  if (isNumericType(type as never)) return typeof value === "number" ? value : parseNumber(value);
  if (type === "date" || type === "datetime") {
    const date = parseDate(value);
    return date ? date.getTime() : null;
  }
  if (type === "time") return parseTime(String(value));
  if (type === "boolean") return typeof value === "boolean" ? value : parseBoolean(value);
  return String(value);
}

function parseOperand(type: string, raw: unknown, label: string): Comparable {
  if (raw === "" || raw === undefined || raw === null) throw new Error(`${label}: enter a value.`);
  const key = keyFor(type, typeof raw === "string" ? raw.trim() : (raw as Cell));
  if (key === null) throw new Error(`${label}: “${String(raw)}” is not a valid ${type} value.`);
  return key;
}

export function compileCondition(dataset: Dataset, condition: FilterCondition): (index: number) => boolean {
  const column = requireColumn(dataset, condition.column);
  const definition = operatorDefinition(condition.op);
  if (!definition) throw new Error(`Unsupported filter operator: ${condition.op}`);
  const label = `Filter on “${column.name}”`;
  const get = (index: number): Cell => dataset.data[column.id]?.[index] ?? null;

  if (condition.op === "isMissing") return (index) => isNullValue(get(index));
  if (condition.op === "notMissing") return (index) => !isNullValue(get(index));

  if (["contains", "notContains", "startsWith", "endsWith"].includes(condition.op)) {
    if (!condition.value) throw new Error(`${label}: enter text to match.`);
    const needle = condition.value.toLowerCase();
    return (index) => {
      const value = get(index);
      if (isNullValue(value)) return false;
      const text = String(value).toLowerCase();
      if (condition.op === "contains") return text.includes(needle);
      if (condition.op === "notContains") return !text.includes(needle);
      if (condition.op === "startsWith") return text.startsWith(needle);
      return text.endsWith(needle);
    };
  }

  const lower = parseOperand(column.type, condition.value, label);
  const upper = definition.second ? parseOperand(column.type, condition.value2, label) : null;
  if (definition.second && upper !== null && lower > upper) {
    throw new Error(`${label}: the lower bound is larger than the upper bound.`);
  }

  return (index) => {
    const key = keyFor(column.type, get(index));
    if (key === null) return false;
    switch (condition.op) {
      case "eq":
        return typeof key === "string" ? key.toLowerCase() === String(lower).toLowerCase() : key === lower;
      case "ne":
        return typeof key === "string" ? key.toLowerCase() !== String(lower).toLowerCase() : key !== lower;
      case "gt":
        return key > lower;
      case "gte":
        return key >= lower;
      case "lt":
        return key < lower;
      case "lte":
        return key <= lower;
      case "between":
        return upper !== null && key >= lower && key <= upper;
      default:
        return false;
    }
  };
}

export function evaluateFilters(
  dataset: Dataset,
  conditions: readonly FilterCondition[] = [],
  mode: "all" | "any" = "all",
): number[] {
  const predicates = conditions.map((condition) => compileCondition(dataset, condition));
  const result: number[] = [];
  for (let index = 0; index < dataset.rowCount; index += 1) {
    if (
      !predicates.length ||
      (mode === "any" ? predicates.some((predicate) => predicate(index)) : predicates.every((predicate) => predicate(index)))
    ) {
      result.push(index);
    }
  }
  return result;
}
