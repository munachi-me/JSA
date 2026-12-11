"use client";

import Link from "next/link";
import { Database, Upload } from "lucide-react";
import { EmptyState } from "@/components/ui/primitives";

export function NoDataset({ title, missing = false }: { readonly title: string; readonly missing?: boolean }) {
  return (
    <div className="page">
      <EmptyState
        icon={<Database size={22} aria-hidden />}
        title={missing ? "That dataset does not exist" : `No dataset selected for ${title}`}
        description={
          missing
            ? "It may have been deleted in this browser. Choose another dataset from the switcher or import a file."
            : "Import a CSV, TSV or JSON file, or open the sample sales dataset to start working."
        }
        action={
          <Link href="/" className="btn btn-primary btn-md">
            <Upload size={15} aria-hidden />
            Import a dataset
          </Link>
        }
      />
    </div>
  );
}
