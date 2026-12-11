import type { DocPage } from "./types";

export const CONTRIBUTING_DOC: DocPage = {
  slug: "contributing",
  group: "Reference",
  title: "Contributing",
  summary: "How to make a focused, verifiable contribution to the unified platform.",
  sections: [
    {
      heading: "Before you start",
      body: ["Search the repository and existing issues first. For a large change, open an issue describing the problem and the proposed approach before investing time in an implementation."],
    },
    {
      heading: "Validate the change",
      body: ["Run npm run typecheck, npm run lint, npm test and npm run build. If you changed a public page, check direct URL access, light and dark themes, mobile layout and the browser console."],
    },
    {
      heading: "Keep the boundaries",
      body: ["Put analytical work in the Numiq integration layer. Put chart configuration in the Numviz adapter. Do not duplicate package functionality or introduce a second styling system."],
    },
  ],
};
