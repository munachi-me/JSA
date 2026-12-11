import type { Metadata } from "next";
import { SettingsPage } from "@/components/settings/SettingsPage";

export const metadata: Metadata = { title: "Settings", description: "Appearance and local workspace settings." };

export default function Page() {
  return <SettingsPage />;
}
