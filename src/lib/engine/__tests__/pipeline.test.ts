import { describe, expect, it } from "vitest";
import { createDataset } from "@/lib/engine/dataset";
import { runPipeline } from "@/lib/engine/pipeline";
import { STEPS } from "@/lib/engine/steps";

const source = createDataset({
  name: "pipeline-test",
  header: ["region", "revenue"],
  rows: [
    ["North", 100],
    ["South", 200],
    ["North", 300],
    ["South", null],
    ["North", 300],
  ],
});

describe("cleaning pipeline", () => {
  it("filters rows", () => {
    const output = STEPS.filterRows?.apply(source, {
      action: "keep",
      mode: "all",
      conditions: [{ column: "c0", op: "eq", value: "North" }],
    });
    expect(output?.dataset.rowCount).toBe(3);
  });

  it("fills missing values with the Numiq median", () => {
    const output = STEPS.fillMissing?.apply(source, { column: "c1", method: "median" });
    expect(output).toBeDefined();
    expect(output?.dataset.data.c1?.[3]).toBe(250);
  });

  it("adds a calculated column", () => {
    const output = STEPS.calcColumn?.apply(source, { name: "double", expression: "[revenue] * 2" });
    expect(output).toBeDefined();
    const column = output?.dataset.columns.find((item) => item.name === "double");
    expect(column).toBeDefined();
    expect(column ? output?.dataset.data[column.id]?.[0] : null).toBe(200);
  });

  it("removes duplicate rows", () => {
    const output = STEPS.dedupe?.apply(source, {});
    expect(output?.dataset.rowCount).toBe(4);
  });

  it("sorts rows with missing values last", () => {
    const output = STEPS.sort?.apply(source, { column: "c1", direction: "asc" });
    expect(output?.dataset.data.c1?.[0]).toBe(100);
    expect(output?.dataset.data.c1?.[4]).toBeNull();
  });

  it("reports each step in a pipeline run", () => {
    const result = runPipeline(source, [
      { id: "s1", type: "dedupe", params: {} },
      { id: "s2", type: "filterRows", params: { action: "keep", mode: "all", conditions: [{ column: "c0", op: "eq", value: "North" }] } },
    ]);
    expect(result.results.every((step) => step.ok)).toBe(true);
    expect(result.dataset.rowCount).toBe(2);
  });
});
