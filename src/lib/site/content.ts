export const SITE = {
  name: "JSA",
  fullName: "JavaScript Analytics",
  tagline: "A local-first analytics platform for turning datasets into clear, explainable results.",
  repoUrl: "https://github.com/munachi-me/JSA",
  issuesUrl: "https://github.com/munachi-me/JSA/issues",
  licenseUrl: "https://github.com/munachi-me/JSA/blob/main/LICENSE",
  numiqUrl: "https://www.npmjs.com/package/@munachi-me/numiq",
  numvizUrl: "https://www.npmjs.com/package/@munachi-me/numviz",
  appPath: "/app",
} as const;

export const PUBLIC_NAV = [
  { href: "/features", label: "Features" },
  { href: "/docs", label: "Docs" },
  { href: "/examples", label: "Examples" },
  { href: "/changelog", label: "Changelog" },
  { href: "/about", label: "About" },
] as const;

export const FOOTER_GROUPS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/examples", label: "Examples" },
      { href: "/changelog", label: "Changelog" },
      { href: "/roadmap", label: "Roadmap" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/docs", label: "Documentation" },
      { href: "/docs/quick-start", label: "Quick start" },
      { href: "/docs/numiq-numviz", label: "Numiq & Numviz" },
      { href: "/docs/troubleshooting", label: "Troubleshooting" },
      { href: "/contributing", label: "Contributing" },
    ],
  },
  {
    title: "Project",
    links: [
      { href: "/about", label: "About JSA" },
      { href: "/contact", label: "Contact" },
      { href: SITE.repoUrl, label: "GitHub repository", external: true },
      { href: SITE.issuesUrl, label: "Issues", external: true },
      { href: SITE.licenseUrl, label: "MIT license", external: true },
    ],
  },
] as const;

export type FeatureIcon =
  | "database"
  | "sliders"
  | "calculator"
  | "chart"
  | "lightbulb"
  | "layout"
  | "download"
  | "shield"
  | "table"
  | "gauge";

export interface SiteFeature {
  readonly id: string;
  readonly icon: FeatureIcon;
  readonly category: string;
  readonly title: string;
  readonly description: string;
  readonly details: readonly string[];
}

export const FEATURES: readonly SiteFeature[] = [
  {
    id: "import",
    icon: "database",
    category: "Data intake",
    title: "Bring a dataset in",
    description: "Start with a CSV, TSV or JSON file, or load the bundled sample sales dataset.",
    details: ["CSV, TSV and JSON imports", "Automatic delimiter and type detection", "25 MB browser-side limit", "Import warnings for ragged or invalid rows"],
  },
  {
    id: "prepare",
    icon: "sliders",
    category: "Preparation",
    title: "Prepare with a replayable pipeline",
    description: "Clean and reshape data through visible steps while the original import stays untouched.",
    details: ["Filter, sort and remove duplicates", "Handle missing values and clean text", "Convert types, extract dates and flag outliers", "Calculate, split, combine, rename, reorder and delete columns"],
  },
  {
    id: "profiles",
    icon: "calculator",
    category: "Analysis",
    title: "Profile every column",
    description: "Understand count, missing values, distinct values and distribution before drawing conclusions.",
    details: ["Numeric summaries through Numiq", "Categorical frequencies and modes", "Type overrides and invalid-value checks", "Row-level preview of the cleaned dataset"],
  },
  {
    id: "grouped",
    icon: "table",
    category: "Analysis",
    title: "Compare groups and relationships",
    description: "Aggregate measures by dimensions and inspect correlation with statistical context.",
    details: ["Group by one or more columns", "Count, sum, mean, median, min, max and distinct", "Sort and limit analysis results", "Pearson correlation with two-tailed p-values"],
  },
  {
    id: "kpis",
    icon: "gauge",
    category: "Analysis",
    title: "Define reusable KPIs",
    description: "Build named metrics from numerator and denominator parts, then reuse them across reports.",
    details: ["Named KPI definitions", "Count, sum, mean, median, min, max and distinct parts", "Number, percent and currency formats", "Precision control and missing-value handling"],
  },
  {
    id: "visualizations",
    icon: "chart",
    category: "Visualization",
    title: "Turn results into charts",
    description: "Use Numviz to render charts from the same calculated data that powers tables and KPIs.",
    details: ["Bar, grouped, stacked and horizontal bars", "Line, area, pie, doughnut, scatter and histogram", "Saved chart library and chart builder", "Sortable, searchable data tables"],
  },
  {
    id: "insights",
    icon: "lightbulb",
    category: "Analysis",
    title: "Review explainable insights",
    description: "Rule-based checks surface data quality issues, group differences, unusual values and period changes.",
    details: ["Every finding includes evidence and limitations", "Save, dismiss or add findings to a report", "Configure insight options per dataset", "No fabricated predictions or causal claims"],
  },
  {
    id: "reports",
    icon: "layout",
    category: "Reporting",
    title: "Assemble reports",
    description: "Arrange charts, tables, KPIs, filters, text and saved insights on a responsive 12-column grid.",
    details: ["Move, resize, rename, duplicate and remove widgets", "Filter controls bound to the dataset", "Report JSON import and export", "Standalone HTML snapshot and print output"],
  },
  {
    id: "exports",
    icon: "download",
    category: "Reporting",
    title: "Take the work with you",
    description: "Export datasets and reports in formats that fit the next step.",
    details: ["Cleaned or original dataset as CSV or JSON", "Portable report JSON bundle", "Standalone HTML report", "Print-friendly report output"],
  },
  {
    id: "local",
    icon: "shield",
    category: "Workspace",
    title: "Keep data in the browser",
    description: "JSA is local-first. Datasets and workspace state live in IndexedDB, not on a JSA server.",
    details: ["No file upload endpoint", "No account required", "Persistent workspace per browser origin", "Clear storage and quota errors"],
  },
];

export const PRINCIPLES = [
  { title: "One connected workflow", description: "Move from import and preparation through analysis, visualization and reporting without losing the source of the result." },
  { title: "Calculated, not decorative", description: "Charts and KPI cards use values calculated by Numiq and rendered by Numviz. Nothing is a hard-coded placeholder." },
  { title: "Local-first by default", description: "Files stay in the browser. There is no JSA backend, no upload endpoint and no account requirement." },
  { title: "Honest about limits", description: "Insights include evidence and limitations. Documentation separates current behaviour from future direction." },
] as const;

export const WORKFLOW = [
  { step: "01", title: "Import", description: "Bring in CSV, TSV or JSON, or load the sample sales dataset." },
  { step: "02", title: "Prepare", description: "Apply visible, replayable cleaning steps without changing the original import." },
  { step: "03", title: "Analyse", description: "Profile columns, compare groups and define KPIs with Numiq." },
  { step: "04", title: "Present", description: "Render charts with Numviz, assemble a report and export the result." },
] as const;

export interface ChangelogEntry {
  readonly version: string;
  readonly date: string;
  readonly status: string;
  readonly summary: string;
  readonly changes: readonly string[];
}

export const CHANGELOG: readonly ChangelogEntry[] = [
  {
    version: "2.1.0",
    date: "2026-12-11",
    status: "Current",
    summary: "The public website and analytics workspace are now one Next.js platform.",
    changes: [
      "Merged the public website into the main JSA repository and removed the separate website application.",
      "Moved the analytics workspace under /app with a dedicated application shell.",
      "Added public routes for features, documentation, examples, changelog, roadmap, about, pricing, contact and contributing.",
      "Unified typography, colour tokens, buttons, cards, navigation and light/dark themes across both surfaces.",
      "Added legacy redirects from the previous top-level workspace URLs.",
      "Rewrote the public documentation for the current Numiq and Numviz architecture.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-11",
    status: "Migration release",
    summary: "JSA moved from Vite and JavaScript to Next.js and TypeScript.",
    changes: [
      "Replaced Vite, React Router and the legacy JavaScript application with Next.js 16 App Router and strict TypeScript.",
      "Integrated @munachi-me/numiq for parsing, profiles, aggregation, correlation, outliers and export.",
      "Integrated @munachi-me/numviz for charts, tables and metric cards.",
      "Added a local-first workspace, reproducible cleaning pipeline, insights, reports and standalone HTML export.",
      "Introduced the current JSA identity and light/dark brand assets.",
    ],
  },
];

export const ROADMAP = [
  { status: "Now", title: "A coherent unified platform", description: "Keep the public site, documentation and /app workspace on one design system, one routing model and one deployment." },
  { status: "Next", title: "Guided sample workflows", description: "Make it easier to learn the product by walking through a sample dataset with clear, verifiable steps." },
  { status: "Next", title: "Accessibility and responsive polish", description: "Continue improving keyboard navigation, table behaviour, focus management and small-screen layouts." },
  { status: "Exploring", title: "Optional collaboration and sync", description: "Explore accounts, shared workspaces or cloud sync without weakening the local-first default. None of this is currently implemented." },
] as const;

export const EXAMPLES = [
  {
    number: "01",
    tag: "Business reporting",
    title: "Sales performance review",
    question: "Where are sales changing, and which categories contribute?",
    steps: ["Import order-level records", "Clean dates and numeric fields", "Group revenue by category and period", "Build a report around the most useful KPIs"],
    outcome: "A focused view of sales trends and category performance, built from calculated values.",
  },
  {
    number: "02",
    tag: "Data quality",
    title: "Dataset readiness check",
    question: "Can this dataset be trusted for the next analysis?",
    steps: ["Inspect types, missing values and distinct counts", "Apply preparation steps and compare row counts", "Review data-quality insights", "Export the cleaned dataset for a colleague"],
    outcome: "A cleaner dataset with transformations that can be reviewed and replayed.",
  },
  {
    number: "03",
    tag: "Customer analytics",
    title: "Segment comparison",
    question: "Which customer groups behave differently?",
    steps: ["Group records by a segment field", "Compare counts, averages and distributions", "Check correlation and sample size", "Visualize the clearest comparison"],
    outcome: "An evidence-backed comparison that shows where further investigation is worthwhile.",
  },
  {
    number: "04",
    tag: "Reporting",
    title: "Weekly operations report",
    question: "What should the team check first each week?",
    steps: ["Define a small set of KPIs", "Save supporting charts", "Arrange the report around decisions", "Export a standalone HTML snapshot"],
    outcome: "A reusable report that makes important changes easier to notice.",
  },
] as const;

export const CONTRIBUTION_STEPS = [
  { title: "Describe the problem", description: "Explain what you were trying to do, what you expected and what actually happened." },
  { title: "Make it reproducible", description: "Include the browser, viewport, JSA version and the smallest set of steps that shows the issue." },
  { title: "Keep the change focused", description: "Separate unrelated fixes. Update the documentation when user-facing behaviour changes." },
  { title: "Protect private data", description: "Use synthetic or sanitized examples. Never attach credentials, customer records or private datasets." },
] as const;
