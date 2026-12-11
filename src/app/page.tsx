import type { Metadata } from "next";
import { HomePage } from "@/components/home/HomePage";

export const metadata: Metadata = {
  title: { absolute: "JSA — JavaScript Analytics" },
  description: "Import a dataset, clean it, analyse it with Numiq, and visualize it with Numviz.",
};

export default function Page() {
  return <HomePage />;
}
