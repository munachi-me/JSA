export interface KpiFormatOptions {
  readonly format?: "number" | "currency" | "percent";
  readonly unit?: string;
  readonly precision?: number;
  readonly currencyCode?: string;
}

export function formatKpi(value: number | null | undefined, options: KpiFormatOptions = {}): string {
  if (value === null || value === undefined) return "—";
  const { format = "number", unit = "", precision, currencyCode = "USD" } = options;
  const hasPrecision = precision !== undefined && precision !== null && `${precision}` !== "";
  const digits = hasPrecision
    ? Math.max(0, Math.min(10, Number.isInteger(Number(precision)) ? Number(precision) : 3))
    : null;

  if (format === "percent") {
    const fractionDigits = hasPrecision
      ? { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 0 }
      : { maximumFractionDigits: 2 };
    return `${(value * 100).toLocaleString(undefined, fractionDigits)}%`;
  }

  if (format === "currency") {
    const currency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : "USD";
    const currencyOptions: Intl.NumberFormatOptions = { style: "currency", currency };
    if (hasPrecision) {
      currencyOptions.minimumFractionDigits = digits ?? 0;
      currencyOptions.maximumFractionDigits = digits ?? 0;
    }
    return value.toLocaleString(undefined, currencyOptions);
  }

  const numberOptions: Intl.NumberFormatOptions = hasPrecision
    ? { minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 0 }
    : { maximumFractionDigits: 3 };
  return `${value.toLocaleString(undefined, numberOptions)}${unit ? ` ${unit}` : ""}`;
}

export function formatValue(value: unknown, precision = 3): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    return value.toLocaleString(undefined, { maximumFractionDigits: precision });
  }
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

export function formatCompact(value: number): string {
  return new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatPercent(value: number, digits = 1): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export function safeFileName(name: string, fallback = "jsa-export"): string {
  return (
    String(name || fallback)
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "") || fallback
  );
}
