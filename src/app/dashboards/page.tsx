import type { Metadata } from "next";
import { DashboardsPage } from "@/components/dashboards/DashboardsPage";

export const metadata: Metadata = { title: "Dashboards" };

export default function Page() {
  return <DashboardsPage />;
}
