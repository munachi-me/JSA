import { isNumericType, parseDate, parseTime } from "./dataTypes";
import { isNullValue, requireColumn } from "./dataset";
import type { Cell, Dataset } from "./types";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const monthIndex = (value: Cell): number => {
  const text = String(value).replace(/\.$/, "").toLowerCase();
  const full = MONTHS.findIndex((month) => month.toLowerCase() === text);
  return full >= 0 ? full : ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(text);
};

const weekdayIndex = (value: Cell): number => {
  const text = String(value).replace(/\.$/, "").toLowerCase();
  const full = WEEKDAYS.findIndex((day) => day.toLowerCase() === text);
  return full >= 0 ? full : ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].indexOf(text);
};

export function sortIndices(dataset: Dataset, columnId: string, direction: "asc" | "desc" = "asc"): number[] {
  const column = requireColumn(dataset, columnId);
  const values = dataset.data[column.id] ?? [];
  const numeric = isNumericType(column.type);
  const order = column.sortOrder;
  const indices = Array.from({ length: dataset.rowCount }, (_, index) => index);
  const multiplier = direction === "desc" ? -1 : 1;

  indices.sort((left, right) => {
    const a = values[left] ?? null;
    const b = values[right] ?? null;
    if (isNullValue(a) && isNullValue(b)) return left - right;
    if (isNullValue(a)) return 1;
    if (isNullValue(b)) return -1;

    const dateKey = (value: Cell): number | null => {
      const date = parseDate(String(value));
      return date ? date.getTime() : null;
    };
    const timeKey = (value: Cell): number | null => {
      const time = parseTime(String(value));
      if (!time) return null;
      const [hours = 0, minutes = 0, seconds = 0] = time.split(":").map(Number);
      return hours * 3600 + minutes * 60 + seconds;
    };

    const aKey = column.type === "date" || column.type === "datetime" ? dateKey(a) : column.type === "time" ? timeKey(a) : null;
    const bKey = column.type === "date" || column.type === "datetime" ? dateKey(b) : column.type === "time" ? timeKey(b) : null;

    let comparison: number;
    if (order === "month") comparison = monthIndex(a) - monthIndex(b);
    else if (order === "weekday") comparison = weekdayIndex(a) - weekdayIndex(b);
    else if ((column.type === "date" || column.type === "datetime") && aKey !== null && bKey !== null) {
      comparison = aKey < bKey ? -1 : aKey > bKey ? 1 : 0;
    } else if (column.type === "time" && aKey !== null && bKey !== null) {
      comparison = aKey < bKey ? -1 : aKey > bKey ? 1 : 0;
    } else if (numeric || column.type === "boolean") {
      comparison = a < b ? -1 : a > b ? 1 : 0;
    } else {
      comparison = String(a).localeCompare(String(b), undefined, { numeric: true });
    }
    return comparison * multiplier || left - right;
  });

  return indices;
}
