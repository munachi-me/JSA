import type { Cell, ColumnType } from "./types";

export const TYPES: readonly ColumnType[] = [
  "integer",
  "decimal",
  "currency",
  "boolean",
  "date",
  "time",
  "datetime",
  "categorical",
  "text",
  "identifier",
];

const MISSING = new Set(["", "na", "n/a", "null", "nan", "none", "-", "undefined"]);

export const isMissing = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (typeof value === "number" && Number.isNaN(value)) ||
  (typeof value === "string" && MISSING.has(value.trim().toLowerCase()));

const BOOL = new Set(["true", "false", "yes", "no"]);
const INT_RE = /^[-+]?\d+$/;
const DEC_RE = /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[-+]\d{2}:?\d{2})?$/;
const TIME_RE = /^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/;

export function parseNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const s = value
    .trim()
    .replace(/^(?:(?:USD|EUR|GBP|NGN|INR|JPY|CAD|AUD)\s*)/i, "")
    .replace(/\s*(?:(?:USD|EUR|GBP|NGN|INR|JPY|CAD|AUD))$/i, "")
    .replace(/^[$€£₦₹¥]/, "")
    .replace(/[$€£₦₹¥]$/, "")
    .replace(/,(?=\d{3}(\D|$))/g, "");
  if (!DEC_RE.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function parseBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") return value;
  const s = String(value).trim().toLowerCase();
  if (!BOOL.has(s)) return null;
  return s === "true" || s === "yes";
}

export function parseTime(value: string): string | null {
  const s = value.trim();
  if (!TIME_RE.test(s)) return null;
  const [clock = "", fraction = ""] = s.split(".");
  const parts = clock.split(":").map(Number);
  const hours = String(parts[0] ?? 0).padStart(2, "0");
  const minutes = String(parts[1] ?? 0).padStart(2, "0");
  const seconds = String(parts[2] ?? 0).padStart(2, "0");
  return `${hours}:${minutes}:${seconds}${fraction ? `.${fraction}` : ""}`;
}

function parseDateOnly(s: string): Date | null {
  if (DATE_RE.test(s)) {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? d : null;
  }
  const m = s.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    const year = Number(m[3]);
    let day: number;
    let month: number;
    if (a > 12 && b <= 12) {
      day = a;
      month = b;
    } else if (b > 12 && a <= 12) {
      month = a;
      day = b;
    } else {
      month = a;
      day = b;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) return null;
    const d = new Date(Date.UTC(year, month - 1, day));
    return d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day ? d : null;
  }
  if (/^(?:\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}|[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4})$/.test(s)) {
    const d = new Date(`${s} UTC`);
    return Number.isNaN(d.getTime())
      ? null
      : new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  return null;
}

export function parseDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== "string") return null;
  const s = value.trim();
  const dateOnly = parseDateOnly(s);
  if (dateOnly) return dateOnly;
  if (DATETIME_RE.test(s)) {
    const d = new Date(/[Zz]|[-+]\d{2}:?\d{2}$/.test(s) ? s : `${s.replace(" ", "T")}Z`);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  const m = s.match(/^(\d{1,2}[/. -]\d{1,2}[/. -]\d{4})[ T]+(\d{1,2}:\d{2}(?::\d{2}(?:\.\d+)?)?)$/);
  if (m) {
    const d = parseDateOnly(m[1]);
    const t = parseTime(m[2]);
    if (!d || !t) return null;
    const [hh = "0", mm = "0", rest = "0"] = t.split(":");
    const millis = Number((rest.split(".")[1] ?? "").padEnd(3, "0").slice(0, 3));
    d.setUTCHours(Number(hh), Number(mm), Number(rest.split(".")[0]), millis);
    return d;
  }
  return null;
}

function isDateOnlyValue(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const s = value.trim();
  return Boolean(parseDateOnly(s)) && !/[T ]\d{1,2}:\d{2}/.test(s);
}

export interface InferredType {
  readonly type: ColumnType;
  readonly confidence: number;
  readonly reason: string;
}

export interface InferOptions {
  readonly categoricalMaxRatio?: number;
  readonly categoricalMaxUnique?: number;
  readonly name?: string;
}

export function inferColumnType(values: readonly unknown[], options: InferOptions = {}): InferredType {
  const { categoricalMaxRatio = 0.5, categoricalMaxUnique = 50, name = "" } = options;
  const present = values.filter((v) => !isMissing(v)).map((v) => (typeof v === "string" ? v.trim() : v));
  if (!present.length) return { type: "text", confidence: 0, reason: "No non-missing values." };

  const all = (fn: (value: unknown) => boolean) => present.every(fn);
  const unique = new Set(present.map(String));

  if (all((v) => parseBoolean(v) !== null && typeof v !== "number")) {
    return { type: "boolean", confidence: 1, reason: "All values are true/false or yes/no." };
  }
  if (all((v) => parseTime(String(v)) !== null)) {
    return { type: "time", confidence: 1, reason: "All values are times." };
  }
  if (all((v) => parseDate(v) !== null && isDateOnlyValue(String(v)))) {
    return { type: "date", confidence: 1, reason: "All values are calendar dates." };
  }
  if (all((v) => parseDate(v) !== null)) {
    return { type: "datetime", confidence: 1, reason: "All values are datetimes." };
  }

  const currencyMarker = /[$€£₦₹¥]|\b(?:USD|EUR|GBP|NGN|INR|JPY|CAD|AUD)\b/i;
  if (all((v) => parseNumber(v) !== null && typeof v === "string" && currencyMarker.test(v.trim()))) {
    return { type: "currency", confidence: 0.95, reason: "Values contain recognizable currency symbols or codes." };
  }

  if (all((v) => parseNumber(v) !== null)) {
    const integers = all((v) => INT_RE.test(String(v)) || Number.isInteger(v));
    const idName = /(^|[_ -])(id|uuid|key|code|number|no)$/i.test(name) || /^id$/i.test(name);
    if (integers && idName && unique.size === present.length) {
      return { type: "identifier", confidence: 0.8, reason: "Unique integers in a column named like an identifier." };
    }
    return integers
      ? { type: "integer", confidence: 1, reason: "All values are whole numbers." }
      : { type: "decimal", confidence: 1, reason: "All values are numeric." };
  }

  const ratio = unique.size / present.length;
  if (unique.size <= categoricalMaxUnique && ratio <= categoricalMaxRatio) {
    return {
      type: "categorical",
      confidence: 0.8,
      reason: `${unique.size} distinct values across ${present.length} rows.`,
    };
  }
  if (unique.size === present.length && /(^|[_ -])(id|uuid|key)$/i.test(name)) {
    return { type: "identifier", confidence: 0.8, reason: "Unique values in an identifier-like column." };
  }
  return { type: "text", confidence: 0.7, reason: "Free-form text." };
}

export const isNumericType = (type: ColumnType): boolean =>
  type === "integer" || type === "decimal" || type === "currency";

export const isDateType = (column: { readonly type: ColumnType } | undefined): boolean =>
  Boolean(column && (column.type === "date" || column.type === "datetime"));

export function coerceCell(value: unknown, type: ColumnType): Cell {
  if (isMissing(value)) return null;
  switch (type) {
    case "integer":
    case "decimal":
    case "currency":
      return parseNumber(value);
    case "boolean":
      return parseBoolean(value);
    case "date":
    case "datetime": {
      const d = parseDate(String(value));
      if (!d) return null;
      return type === "date" ? d.toISOString().slice(0, 10) : d.toISOString();
    }
    case "time":
      return parseTime(String(value));
    default:
      return value as Cell;
  }
}
