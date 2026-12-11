import { describe, expect, it } from "vitest";
import { addComponent, compactLayout, makeDashboard, validateDashboard } from "@/lib/engine/dashboard";
import { placeNew, settle } from "@/lib/engine/dashboardLayout";

describe("dashboard layout and schema", () => {
  it("places components without overlap", () => {
    const first = { id: "a", x: 0, y: 0, w: 6, h: 4 };
    const second = placeNew([first], 6, 4);
    expect(second.x).toBe(6);
    expect(second.y).toBe(0);
    expect(settle([first, { id: "b", ...second }])).toHaveLength(2);
  });

  it("adds components and validates a dashboard", () => {
    let dashboard = makeDashboard({ title: "Sales", datasetId: "ds1" });
    dashboard = addComponent(dashboard, "chart", { vizId: "viz1" }, "Revenue");
    dashboard = addComponent(dashboard, "kpi", { kpiId: "kpi1" }, "Total revenue");
    dashboard = compactLayout(dashboard);
    const result = validateDashboard(dashboard);
    expect(result.ok).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.dashboard?.components).toHaveLength(2);
  });

  it("rejects a component without its required reference", () => {
    const dashboard = addComponent(makeDashboard({ title: "Broken" }), "chart", {}, "Missing chart");
    const result = validateDashboard(dashboard);
    expect(result.ok).toBe(false);
    expect(result.errors.some((error) => error.includes("must reference a saved chart"))).toBe(true);
  });
});
