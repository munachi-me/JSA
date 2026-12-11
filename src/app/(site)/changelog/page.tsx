import type { Metadata } from "next";
import { ArrowUpRight, GitCommit, Info } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { CHANGELOG, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Changelog",
  description: "JSA release notes: the unified website and workspace, the Next.js migration, Numiq and Numviz integration, and current product changes.",
  path: "/changelog",
  keywords: ["JSA changelog", "release notes", "Next.js analytics"],
});

export default function ChangelogPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Changelog and releases"
        title={<>Progress, made<br /><span className="site-title-muted">visible.</span></>}
        description="Follow the evolution of JSA and review release information before relying on a specific capability. The repository remains the authoritative source for code and history."
        actions={
          <>
            <a href={`${SITE.repoUrl}/releases`} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">GitHub releases <ArrowUpRight size={15} aria-hidden /></a>
            <ButtonLink href="/docs/introduction" variant="secondary" size="lg">Read the docs</ButtonLink>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container site-changelog-layout">
          <div className="site-changelog-main">
            <div className="site-section-heading">
              <span className="eyebrow"><span className="eyebrow-dot" />Version history</span>
              <h2>Release notes</h2>
              <p>A human-readable overview of the current application and the migration that produced it.</p>
            </div>
            <div className="site-changelog-list">
              {CHANGELOG.map((release, index) => (
                <article className={`site-changelog-entry${index === 0 ? " is-current" : ""}`} key={release.version}>
                  <div className="site-changelog-marker"><span /></div>
                  <div className="site-changelog-body">
                    <div className="site-changelog-head">
                      <div>
                        <span className="badge badge-accent">{release.status}</span>
                        <h3>v{release.version}</h3>
                      </div>
                      <time dateTime={release.date}>{release.date}</time>
                    </div>
                    <p className="site-changelog-summary">{release.summary}</p>
                    <ul>
                      {release.changes.map((change) => <li key={change}><GitCommit size={14} aria-hidden />{change}</li>)}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
            <div className="site-note">
              <Info size={18} aria-hidden />
              <div>
                <strong>Authoritative history</strong>
                <p>For the exact code, commits and tagged releases, use the GitHub repository. This page summarizes user-facing changes and does not replace the source history.</p>
              </div>
            </div>
          </div>
          <aside className="site-changelog-aside">
            <div className="site-aside-card">
              <span className="badge badge-accent">Current</span>
              <strong>v2.1.0</strong>
              <p>One Next.js application for the public site, documentation and the local-first workspace.</p>
              <ButtonLink href={SITE.appPath} variant="primary" size="sm">Open JSA</ButtonLink>
            </div>
            <div className="site-aside-card">
              <h3>Found an issue?</h3>
              <p>Report a reproducible problem or suggest an improvement through the project repository.</p>
              <a href={SITE.issuesUrl} target="_blank" rel="noreferrer" className="site-text-link">Open issues <ArrowUpRight size={13} aria-hidden /></a>
            </div>
          </aside>
        </div>
      </section>

      <SiteCTA title="Build with the version you can verify." description="Check the documentation and current workspace before depending on a specific feature." />
    </>
  );
}
