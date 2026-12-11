import type { Metadata } from "next";
import { DatasetPage } from "@/components/dataset/DatasetPage";

export const metadata: Metadata = { title: "Dataset explorer" };

export default function Page() {
  return <DatasetPage />;
}
