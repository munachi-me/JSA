export const DOC_GROUPS = ["Start here", "Tutorials", "Workspace", "Reference"] as const;
export type DocGroup = (typeof DOC_GROUPS)[number];

export interface DocSection {
  readonly heading: string;
  readonly body: readonly string[];
  readonly code?: { readonly title: string; readonly language: string; readonly content: string };
  readonly callout?: { readonly tone: "info" | "warning"; readonly title: string; readonly body: string };
}

export interface DocPage {
  readonly slug: string;
  readonly group: DocGroup;
  readonly title: string;
  readonly summary: string;
  readonly sections: readonly DocSection[];
}
