import type { ReactNode } from "react";
import { DocsNav } from "@/components/site/DocsNav";

export default function DocsLayout({ children }: { readonly children: ReactNode }) {
  return (
    <div className="site-container docs-layout">
      <DocsNav />
      <div className="docs-content">{children}</div>
    </div>
  );
}
