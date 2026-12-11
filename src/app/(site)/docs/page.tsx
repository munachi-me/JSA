import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Wrench } from "lucide-react";
import { DOCS, DOC_GROUPS } from "@/lib/site/docs";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Documentation",
  description: "JSA documentation: quick start, importing data, preparation, Numiq analysis, Numviz visualizations, reports, exports and architecture.",
  path: "/docs",
  keywords: ["JSA documentation", "Numiq docs", "Numviz docs", "analytics guide"],
});

const GROUP_ICONS = {
  "Start here": Compass,
  Workspace: BookOpen,
  Reference: Wrench,
} as const;

export default function DocsIndexPage() {
  return (
    <div className="docs-index">
      <header className="docs-index-head">
        <span className="eyebrow"><span className="eyebrow-dot" />Documentation</span>
        <h1>Learn the workflow, then verify the result.</h1>
        <p>Practical guides for the public site, the local-first workspace, and the Numiq and Numviz integration that powers analysis and visualization.</p>
        <div className="docs-index-actions">
          <Link href="/docs/quick-start" className="btn btn-primary btn-md">Start with the quick start <ArrowRight size={14} aria-hidden /></Link>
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
