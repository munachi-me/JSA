import { ANALYSIS_DOCS } from "./workspace-analysis";
import { DATA_DOCS } from "./workspace-data";
import { PLATFORM_DOCS } from "./reference-platform";
import { CONTRIBUTING_DOC } from "./reference-contributing";
import { REPORTING_DOCS } from "./workspace-reporting";
import { START_DOCS } from "./start";
import { TUTORIAL_DOCS } from "./tutorials";
import type { DocPage } from "./types";

export { DOC_GROUPS } from "./types";
export type { DocGroup, DocPage, DocSection } from "./types";

export const DOCS: readonly DocPage[] = [
  ...START_DOCS,
  ...TUTORIAL_DOCS,
  ...DATA_DOCS,
  ...ANALYSIS_DOCS,
  ...REPORTING_DOCS,
  ...PLATFORM_DOCS,
  CONTRIBUTING_DOC,
];

export const DOCS_BY_SLUG = new Map(DOCS.map((doc) => [doc.slug, doc]));
