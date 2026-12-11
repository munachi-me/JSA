import type { Metadata } from "next";
import { ArrowUpRight, Bug, Github, MessageSquare, ShieldAlert } from "lucide-react";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Contact",
  description: "Contact the JSA project through GitHub issues, discussions or the repository. JSA does not run a contact form or upload service.",
  path: "/contact",
  keywords: ["contact JSA", "JSA support", "GitHub issues"],
});

export default function ContactPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Contact"
        title={<>Talk to the project<br /><span className="site-title-muted">where the work happens.</span></>}
        description="JSA is an open-source project. The most useful contact route is a reproducible GitHub issue or a focused discussion in the repository."
        actions={
          <>
            <a href={SITE.issuesUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">Open an issue <ArrowUpRight size={15} aria-hidden /></a>
            <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg"><Github size={15} aria-hidden /> Browse repository</a>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Best routes</span>
            <h2>Make the conversation useful</h2>
            <p>JSA does not run a contact form, a file upload endpoint or a support inbox. Use the repository so the context stays with the work.</p>
          </div>
          <div className="site-contact-grid">
            <a className="site-contact-card" href={SITE.issuesUrl} target="_blank" rel="noreferrer">
              <span className="site-contact-icon"><Bug size={19} aria-hidden /></span>
              <h3>Report a bug</h3>
              <p>Include the browser, viewport, JSA version, expected behaviour and the smallest reproduction you can provide.</p>
              <span>Open GitHub issues <ArrowUpRight size={13} aria-hidden /></span>
            </a>
            <a className="site-contact-card" href={SITE.repoUrl} target="_blank" rel="noreferrer">
              <span className="site-contact-icon"><MessageSquare size={19} aria-hidden /></span>
              <h3>Suggest an improvement</h3>
              <p>Describe the workflow you are trying to complete and what would make it clearer or more reliable.</p>
              <span>Visit the repository <ArrowUpRight size={13} aria-hidden /></span>
            </a>
            <a className="site-contact-card" href="/contributing">
              <span className="site-contact-icon"><Github size={19} aria-hidden /></span>
              <h3>Contribute code or docs</h3>
              <p>Read the contribution guidance, run the verification commands and keep changes focused.</p>
              <span>Read contributing <ArrowUpRight size={13} aria-hidden /></span>
            </a>
          </div>
          <div className="site-note">
            <ShieldAlert size={18} aria-hidden />
            <div>
              <strong>Do not share private data</strong>
              <p>Use synthetic or sanitized examples in public issues. Never attach credentials, customer records or private datasets.</p>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA title="Prefer to explore first?" description="Read the documentation or open the workspace with the bundled sample dataset." secondaryHref="/docs" secondaryLabel="Browse documentation" />
    </>
  );
}
