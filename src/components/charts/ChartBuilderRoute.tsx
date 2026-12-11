"use client";

import { useSearchParams } from "next/navigation";
import { ChartBuilderPage } from "@/components/charts/ChartBuilderPage";

export function ChartBuilderRoute() {
  const search = useSearchParams();
  return <ChartBuilderPage chartId={search.get("chart")} />;
}
