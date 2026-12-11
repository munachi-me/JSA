import type { Metadata } from "next";
import { ChartBuilderPage } from "@/components/charts/ChartBuilderPage";

export const metadata: Metadata = { title: "Chart builder" };

export default function Page() {
  return <ChartBuilderPage chartId={null} />;
}
