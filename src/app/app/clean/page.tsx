import type { Metadata } from "next";
import { CleanPage } from "@/components/clean/CleanPage";

export const metadata: Metadata = { title: "Clean data" };

export default function Page() {
  return <CleanPage />;
}
