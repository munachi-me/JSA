import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppShell } from "@/components/shell/AppShell";
import { DialogProvider } from "@/lib/providers/DialogProvider";
import { ToastProvider } from "@/lib/providers/ToastProvider";
import { WorkspaceProvider } from "@/lib/providers/WorkspaceProvider";

export const metadata: Metadata = {
  title: { default: "Workspace", template: "%s · JSA" },
  description: "JSA local-first analytics workspace.",
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { readonly children: ReactNode }) {
  return (
    <WorkspaceProvider>
      <DialogProvider>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </DialogProvider>
    </WorkspaceProvider>
  );
}
