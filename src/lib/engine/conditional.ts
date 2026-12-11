import { isNumericType, parseDate, parseNumber } from "./dataTypes";
import { isNullValue, requireColumn } from "./dataset";
import type { Dataset } from "./types";

export type ConditionalOperator =
  | "eq"
  | "ne"
  | "contains"
  | "notContains"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "isMissing"
  | "isNotMissing";

export interface ConditionalCondition {
  readonly column: string;
  readonly op: ConditionalOperator;
  readonly value?: string;
}

const OPERATORS = new Set<ConditionalOperator>([
  "eq", "ne", "contains", "notContains", "gt", "gte", "lt", "lte", "isMissing", "isNotMissing",
]);
const VALUE_OPERATORS = new Set<ConditionalOperator>(["eq", "ne", "contains", "notContains", "gt", "gte", "lt", "lte"]);

export function validateCondition(dataset: Dataset, condition: ConditionalCondition): true {
  const { column, op, value = "" } = condition;
  if (!OPERATORS.has(op)) throw new Error(`Unsupported condition operator: ${op || "(empty)"}.`);
  const resolved = requireColumn(dataset, column);
  if (VALUE_OPERATORS.has(op) && String(value).trim() === "") {
    throw new Error(`Enter a comparison value for “${resolved.name}”.`);
  }
  if (["gt", "gte", "lt", "lte"].includes(op)) {
    if (isNumericType(resolved.type) && parseNumber(value) === null) {
      throw new Error(`Enter a valid number for “${resolved.name}”.`);
    }
    if ((resolved.type === "date" || resolved.type === "datetime") && !parseDate(String(value))) {
      throw new Error(`Enter a valid date for “${resolved.name}”.`);
    }
  }
  return true;
}

function matches(dataset: Dataset, rowIndex: number, condition: ConditionalCondition): boolean {
  const { column, op, value = "" } = condition;
  if (!OPERATORS.has(op)) throw new Error(`Unsupported condition operator: ${op || "(empty)"}.`);
  const resolved = requireColumn(dataset, column);
  const actual = dataset.data[column]?.[rowIndex] ?? null;
  if (op === "isMissing") return isNullValue(actual) || (typeof actual === "string" && !actual.trim());
  if (op === "isNotMissing") return !(isNullValue(actual) || (typeof actual === "string" && !actual.trim()));
  if (isNullValue(actual)) return false;

  if (["gt", "gte", "lt", "lte"].includes(op)) {
    let left: number | string;
    let right: number | string;
    if (isNumericType(resolved.type)) {
      const parsed = parseNumber(value);
      if (parsed === null) throw new Error(`Enter a valid number for “${resolved.name}”.`);
      left = Number(actual);
      right = parsed;
    } else if (resolved.type === "date" || resolved.type === "datetime") {
      const a = parseDate(actual)?.getTime();
      const b = parseDate(String(value))?.getTime();
      if (a === undefined || b === undefined) throw new Error(`Enter a valid date for “${resolved.name}”.`);
      left = a;
      right = b;
    } else {
      left = String(actual).toLowerCase();
      right = String(value).toLowerCase();
    }
    if (op === "gt") return left > right;
    if (op === "gte") return left >= right;
    if (op === "lt") return left < right;
    return left <= right;
  }

  const left = String(actual).toLowerCase();
  const right = String(value).toLowerCase();
  if (op === "eq") return left === right;
  if (op === "ne") return left !== right;
  if (op === "contains") return left.includes(right);
  return !left.includes(right);
}

export function evaluateCondition(dataset: Dataset, rowIndex: number, condition: ConditionalCondition): boolean {
  return matches(dataset, rowIndex, condition);
}
