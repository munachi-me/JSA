export const COLS = 12;
export const MIN_W = 2;
export const MIN_H = 2;

export interface LayoutRect {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

export const overlaps = (a: LayoutRect, b: LayoutRect): boolean =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function clampRect(rect: LayoutRect, cols = COLS): LayoutRect {
  const w = clamp(Math.round(rect.w), MIN_W, cols);
  const h = Math.max(MIN_H, Math.round(rect.h));
  return {
    id: rect.id,
    w,
    h,
    x: clamp(Math.round(rect.x), 0, cols - w),
    y: Math.max(0, Math.round(rect.y)),
  };
}

export function settle(items: readonly LayoutRect[], fixedId: string | null = null, cols = COLS): LayoutRect[] {
  const byId = new Map(items.map((item) => [item.id, clampRect(item, cols)]));
  const placed: LayoutRect[] = [];
  const fixed = fixedId ? byId.get(fixedId) : undefined;
  if (fixed) placed.push(fixed);
  const rest = [...byId.values()]
    .filter((item) => item.id !== fixedId)
    .sort((left, right) => left.y - right.y || left.x - right.x);

  for (const item of rest) {
    let y = item.y;
    while (placed.some((placedItem) => overlaps(placedItem, { ...item, y }))) y += 1;
    while (y > 0 && !placed.some((placedItem) => overlaps(placedItem, { ...item, y: y - 1 }))) y -= 1;
    const rect: LayoutRect = { ...item, y };
    placed.push(rect);
    byId.set(rect.id, rect);
  }

  return items.map((item) => byId.get(item.id) ?? clampRect(item, cols));
}

export function placeNew(items: readonly LayoutRect[], w: number, h: number, cols = COLS): Omit<LayoutRect, "id"> {
  const width = clamp(w, MIN_W, cols);
  const height = Math.max(MIN_H, h);
  const bottom = items.reduce((maximum, item) => Math.max(maximum, item.y + item.h), 0);
  for (let y = 0; y <= bottom; y += 1) {
    for (let x = 0; x + width <= cols; x += 1) {
      if (!items.some((item) => overlaps(item, { id: "candidate", x, y, w: width, h: height }))) {
        return { x, y, w: width, h: height };
      }
    }
  }
  return { x: 0, y: bottom, w: width, h: height };
}
