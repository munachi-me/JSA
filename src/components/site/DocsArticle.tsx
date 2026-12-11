import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen, Check, ExternalLink } from "lucide-react";
import type { DocPage } from "@/lib/site/docs";
import { SITE } from "@/lib/site/content";

function sectionId(heading: string): string {
  return heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function DocsArticle({ doc, prev, next }: { readonly doc: DocPage; readonly prev?: DocPage; readonly next?: DocPage }) {
  return (
    <article className="docs-article">
      <nav className="docs-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/docs">Docs</Link>
        <span>/</span>
        <span>{doc.group}</span>
        <span>/</span>
        <strong>{doc.title}</strong>
      </nav>
      <header className="docs-article-head">
        <span className="eyebrow"><span className="eyebrow-dot" />{doc.group}</span>
        <h1>{doc.title}</h1>
        <p>{doc.summary}</p>
        <div className="docs-meta">
          <span><BookOpen size={13} aria-hidden /> JSA guide</span>
          <span><Check size={13} aria-hidden /> Current implementation</span>
        </div>
      </header>
      <div className="docs-prose">
        {doc.sections.map((section) => (
          <section key={section.heading} id={sectionId(section.heading)}>
            <h2>{section.heading}</h2>
            {section.body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {section.code ? (
              <div className="docs-code">
                <div className="docs-code-head"><span>{section.code.title}</span><span>{section.code.language}</span></div>
                <pre><code>{section.code.content}</code></pre>
              </div>
            ) : null}
            {section.callout ? (
              <div className={`docs-note docs-note-${section.callout.tone}`}>
                <strong>{section.callout.title}</strong>
                <p>{section.callout.body}</p>
              </div>
            ) : null}
          </section>
        ))}
      </div>
      <div className="docs-pager">
        {prev ? (
          <Link href={`/docs/${prev.slug}`} className="docs-pager-link">
            <span><ArrowLeft size={13} aria-hidden /> Previous</span>
            <strong>{prev.title}</strong>
          </Link>
        ) : <span />}
        {next ? (
          <Link href={`/docs/${next.slug}`} className="docs-pager-link docs-pager-next">
            <span>Next <ArrowRight size={13} aria-hidden /></span>
            <strong>{next.title}</strong>
          </Link>
        ) : <span />}
      </div>
      <div className="docs-feedback">
        <span>Found something unclear?</span>
        <a href={SITE.issuesUrl} target="_blank" rel="noreferrer">Suggest a documentation improvement <ExternalLink size={12} aria-hidden /></a>
      </div>
    </article>
  );
}
