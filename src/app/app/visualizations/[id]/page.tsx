import type { Metadata } from "next";
import { ChartsPage } from "@/components/charts/ChartsPage";

export const metadata: Metadata = { title: "Visualizations" };

export default function Page() {
  return <ChartsPage />;
}
