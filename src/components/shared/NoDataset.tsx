"use client";

import Link from "next/link";
import { Database, Upload } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/ui/primitives";

export function NoDataset({ title, missing = false }: { readonly title: string; readonly missing?: boolean }) {
  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", title]}
        eyebrow="Workspace"
        title={title}
        description={missing ? "The requested dataset is not available in this browser. Choose another dataset or import a file." : "Import a dataset to start working in this part of the workspace."}
      />
      <EmptyState
        icon={<Database size={22} aria-hidden />}
        title={missing ? "That dataset does not exist" : `No dataset selected for ${title}`}
        description={
          missing
            ? "It may have been deleted in this browser. Choose another dataset from the switcher or import a file."
            : "Import a CSV, TSV or JSON file, or open the sample sales dataset to start working."
        }
        action={
          <Link href="/app" className="btn btn-primary btn-md">
            <Upload size={15} aria-hidden />
            Import a dataset
          </Link>
        }
      />
    </div>
  );
}
