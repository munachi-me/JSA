import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: "Overview",
  description: "Your local-first JSA workspace overview. Import a dataset, clean it, analyse it with Numiq and visualise it with Numviz.",
};

export default function Page() {
  return <HomePage />;
}
