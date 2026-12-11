import type { Metadata } from "next";
import { Suspense } from "react";
import { ChartBuilderRoute } from "@/components/charts/ChartBuilderRoute";

export const metadata: Metadata = { title: "Chart builder" };

export default function Page() {
  return (
    <Suspense fallback={<div className="page"><div className="card"><span className="muted">Loading chart builder…</span></div></div>}>
      <ChartBuilderRoute />
    </Suspense>
  );
}
