import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, GraduationCap, Wrench } from "lucide-react";
import { DOCS, DOC_GROUPS } from "@/lib/site/docs";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Documentation",
  description: "JSA documentation and tutorials: quick start, core concepts, data preparation, Numiq analysis, Numviz charts, reports, exports and architecture.",
  path: "/docs",
  keywords: ["JSA documentation", "Numiq docs", "Numviz docs", "analytics guide"],
});

const GROUP_ICONS = {
  "Start here": Compass,
  Tutorials: GraduationCap,
  Workspace: BookOpen,
  Reference: Wrench,
} as const;

export default function DocsIndexPage() {
  return (
    <div className="docs-index">
      <header className="docs-index-head">
        <span className="eyebrow"><span className="eyebrow-dot" />Documentation</span>
        <h1>Learn the workflow, then verify the result.</h1>
        <p>Explanatory guides, step-by-step tutorials and reference material for the local-first workspace, Numiq analysis and Numviz visualization.</p>
        <div className="docs-index-actions">
          <Link href="/docs/quick-start" className="btn btn-primary btn-md">Start with the quick start <ArrowRight size={14} aria-hidden /></Link>
          <Link href="/docs/tutorial-first-analysis" className="btn btn-secondary btn-md"><GraduationCap size={14} aria-hidden /> Browse tutorials</Link>
          <Link href="/docs/architecture" className="btn btn-secondary btn-md">Read the architecture</Link>
        </div>
      </header>
      <div className="docs-index-groups">
        {DOC_GROUPS.map((group) => {
          const Icon = GROUP_ICONS[group];
          const items = DOCS.filter((doc) => doc.group === group);
          return (
            <section key={group} className="docs-index-group">
              <div className="docs-index-group-head">
                <span><Icon size={16} aria-hidden /> {group}</span>
                <small>{items.length} page{items.length === 1 ? "" : "s"}</small>
              </div>
              <div className="docs-index-grid">
                {items.map((doc) => (
                  <Link key={doc.slug} href={`/docs/${doc.slug}`} className="docs-index-card">
                    <strong>{doc.title}</strong>
                    <p>{doc.summary}</p>
                    <span>Read page <ArrowRight size={13} aria-hidden /></span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
