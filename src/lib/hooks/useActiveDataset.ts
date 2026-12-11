"use client";

import { useParams } from "next/navigation";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import type { WorkspaceDataset } from "@/lib/engine/types";

export interface ActiveDataset {
  readonly dataset: WorkspaceDataset | null;
  readonly ready: boolean;
  readonly requestedId: string | null;
  readonly missing: boolean;
}

export function useActiveDataset(): ActiveDataset {
  const params = useParams();
  const { datasets, ready } = useWorkspace();
  const raw = params?.id;
  const requestedId = typeof raw === "string" ? raw : null;
  const dataset = requestedId ? datasets.find((item) => item.id === requestedId) ?? null : datasets[0] ?? null;
  return {
    dataset,
    ready,
    requestedId,
    missing: Boolean(requestedId && ready && !dataset),
  };
}
