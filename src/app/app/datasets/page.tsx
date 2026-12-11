import type { Metadata } from "next";
import { DatasetPage } from "@/components/dataset/DatasetPage";

export const metadata: Metadata = { title: "Datasets" };

export default function Page() {
  return <DatasetPage />;
}
