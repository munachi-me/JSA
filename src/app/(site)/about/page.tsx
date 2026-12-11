import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Braces, Compass, GitBranch, HeartHandshake, Layers3 } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EngineSection } from "@/components/site/EngineSection";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { PRINCIPLES, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "About",
  description: "JSA is an open-source, local-first analytics platform built with Next.js, Numiq and Numviz.",
  path: "/about",
  keywords: ["about JSA", "open source analytics", "local-first", "Numiq", "Numviz"],
});

const principles = [
  { icon: Layers3, title: "One connected workflow", description: "Move through preparation, analysis, visualization and reporting without losing sight of the question." },
  { icon: Compass, title: "Clarity over noise", description: "Keep labels, summaries and reports focused on what helps a person understand the result." },
  { icon: Braces, title: "Developer-minded", description: "Keep the project transparent, document behaviour carefully and make its evolution discoverable." },
  { icon: HeartHandshake, title: "Honest by design", description: "Separate current capabilities from future ideas, and treat automated insights as prompts to verify." },
];

export default function AboutPage() {
  return (
    <>
      <SitePageHero
        eyebrow="About the project"
        title={<>Analytics should feel<br /><span className="site-title-muted">clear, not complicated.</span></>}
        description="JSA — JavaScript Analytics — is an open-source analytics platform built around a straightforward idea: help people move from datasets to useful understanding in one connected, local-first workflow."
        actions={
          <>
            <ButtonLink href={SITE.appPath} variant="primary" size="lg">Explore JSA <ArrowUpRight size={16} aria-hidden /></ButtonLink>
            <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">View source <ArrowUpRight size={15} aria-hidden /></a>
          </>
        }
        aside={
          <div className="site-repo-card">
            <div className="site-repo-card-top"><span><GitBranch size={18} aria-hidden /></span><small>Public repository</small></div>
            <h3>munachi-me / JSA</h3>
            <p>Application source, public website, documentation and release history in one Next.js repository.</p>
            <div className="site-repo-divider" />
            <a href={SITE.repoUrl} target="_blank" rel="noreferrer">Explore the source <ArrowUpRight size={14} aria-hidden /></a>
            <Link href="/contributing">How to contribute <ArrowUpRight size={14} aria-hidden /></Link>
          </div>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />What guides JSA</span>
            <h2>A practical product, built in public</h2>
            <p>The aim is to make the core analytics workflow more approachable without hiding the details that matter.</p>
          </div>
          <div className="site-principles-grid">
            {principles.map((principle) => {
              const Icon = principle.icon;
              return (
                <article key={principle.title}>
                  <span className="site-principle-icon"><Icon size={17} aria-hidden /></span>
                  <h3>{principle.title}</h3>
                  <p>{principle.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="site-section site-section-surface">
        <div className="site-container site-about-grid">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" />The project</span>
            <h2>Open development.<br /><span className="site-title-muted">Clear history.</span></h2>
            <p>JSA is maintained in one repository. The public site, documentation and the /app workspace share a design system, routing model and production build. There is no separate website deployment to keep in sync.</p>
            <div className="site-about-facts">
              <div><span>Project</span><strong>JavaScript Analytics</strong></div>
              <div><span>Source</span><strong>GitHub</strong></div>
              <div><span>License</span><strong>MIT</strong></div>
              <div><span>Architecture</span><strong>Next.js App Router</strong></div>
            </div>
          </div>
          <div className="site-about-list">
            {PRINCIPLES.map((principle) => (
              <article key={principle.title}>
                <strong>{principle.title}</strong>
                <p>{principle.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Engine boundaries</span>
            <h2>Focused libraries, integrated directly</h2>
            <p>JSA uses Numiq for analytical work and Numviz for visualization rather than maintaining parallel implementations.</p>
          </div>
          <EngineSection />
        </div>
      </section>

      <SiteCTA title="Come explore what JSA can do." description="Open the workspace, follow the guides, or help improve the project." />
    </>
  );
}
