import { describe, expect, it } from "vitest";
import { datasetToCsv, datasetToJson, describeColumn, parseTextToDataset } from "@/lib/analytics/numiq";

describe("Numiq import and export bridge", () => {
  it("parses CSV text into a typed dataset", () => {
    const dataset = parseTextToDataset("name,score\nA,10\nB,20\nC,30\n", "scores.csv", "csv");
    expect(dataset.rowCount).toBe(3);
    expect(dataset.columns.map((column) => column.name)).toEqual(["name", "score"]);
    expect(describeColumn(dataset, "c1").mean).toBe(20);
  });

  it("round-trips a dataset through Numiq CSV export", () => {
    const dataset = parseTextToDataset("name,score\nA,10\nB,20\n", "scores.csv", "csv");
    const csv = datasetToCsv(dataset);
    expect(csv).toContain("name,score");
    const reparsed = parseTextToDataset(csv.replace(/^\uFEFF/, ""), "roundtrip.csv", "csv");
    expect(reparsed.rowCount).toBe(2);
    expect(reparsed.data.c1).toEqual([10, 20]);
  });

  it("exports JSON row objects", () => {
    const dataset = parseTextToDataset("name,score\nA,10\n", "scores.csv", "csv");
    const parsed = JSON.parse(datasetToJson(dataset)) as Record<string, unknown>[];
    expect(parsed).toEqual([{ name: "A", score: 10 }]);
  });
});
