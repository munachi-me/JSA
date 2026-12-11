import type { Metadata } from "next";
import { AnalysisPage } from "@/components/analysis/AnalysisPage";

export const metadata: Metadata = { title: "Analysis" };

export default function Page() {
  return <AnalysisPage />;
}
