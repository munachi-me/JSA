import type { Metadata } from "next";
import { ArrowUpRight, Bug, GitPullRequest, MessageSquare, ShieldAlert } from "lucide-react";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { CONTRIBUTION_STEPS, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Contributing",
  description: "Contribute to JSA: report reproducible issues, keep changes focused, run typecheck, lint, tests and the production build.",
  path: "/contributing",
  keywords: ["contribute to JSA", "open source analytics", "GitHub contributions"],
});

const ICONS = [MessageSquare, Bug, GitPullRequest, ShieldAlert];

export default function ContributingPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Community and contributions"
        title={<>Help make JSA<br /><span className="site-title-muted">better for everyone.</span></>}
        description="Bug reports, documentation fixes, thoughtful feature requests and tested code can all make the project stronger."
        actions={
          <>
            <a href={SITE.issuesUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">Report an issue <ArrowUpRight size={15} aria-hidden /></a>
            <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">Browse repository <ArrowUpRight size={15} aria-hidden /></a>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />A good contribution</span>
            <h2>Small, clear, verifiable changes</h2>
            <p>A useful contribution makes it easier for someone else to understand the problem, verify the fix and maintain it later.</p>
          </div>
          <div className="site-contribution-grid">
            {CONTRIBUTION_STEPS.map((step, index) => {
              const Icon = ICONS[index] ?? MessageSquare;
              return (
                <article key={step.title}>
                  <span className="site-contribution-number">0{index + 1}</span>
                  <span className="site-contribution-icon"><Icon size={19} aria-hidden /></span>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </article>
              );
            })}
          </div>
          <div className="site-contribution-checklist">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" />Before you submit</span>
              <h2>Make the change easy to review.</h2>
            </div>
            <ul>
              <li>Describe the behaviour being changed.</li>
              <li>Run <code>npm run typecheck</code>, <code>npm run lint</code>, <code>npm test</code> and <code>npm run build</code>.</li>
              <li>Report test results accurately.</li>
              <li>Update documentation when user-facing behaviour changes.</li>
              <li>Keep unrelated changes out of the same contribution.</li>
            </ul>
          </div>
          <div className="site-note">
            <MessageSquare size={18} aria-hidden />
            <div>
              <strong>Not sure where to start?</strong>
              <p>Open an issue to discuss the problem before investing time in a large change. Check the repository for current contribution conventions and issue templates.</p>
              <a href={SITE.issuesUrl} target="_blank" rel="noreferrer" className="site-text-link">Visit GitHub issues <ArrowUpRight size={13} aria-hidden /></a>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA title="Good tools get better with good feedback." description="Tell us what you were trying to do and what would make the workflow clearer." />
    </>
  );
}
