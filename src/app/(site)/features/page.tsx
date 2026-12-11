import type { Metadata } from "next";
import { ArrowUpRight, Check, CircleHelp, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EngineSection } from "@/components/site/EngineSection";
import { FeatureGrid } from "@/components/site/FeatureGrid";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { FEATURES, PRINCIPLES, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Features",
  description: "Explore JSA capabilities: data import, reproducible preparation, Numiq analysis, Numviz visualizations, insights, reports and exports.",
  path: "/features",
  keywords: ["JSA features", "data preparation", "statistical analysis", "Numviz charts", "reports"],
});

export default function FeaturesPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Capabilities"
        title={<>Everything you need to<br /><span className="site-title-muted">make data more useful.</span></>}
        description="Explore the complete JSA workflow, from getting a dataset ready to presenting a calculated result. The workspace is local-first, and the public site is part of the same application."
        actions={
          <>
            <ButtonLink href={SITE.appPath} variant="primary" size="lg">Open JSA <ArrowUpRight size={16} aria-hidden /></ButtonLink>
            <ButtonLink href="/docs/quick-start" variant="secondary" size="lg">Read the documentation</ButtonLink>
          </>
        }
        aside={
          <div className="site-fact-panel">
            <span className="badge badge-accent">Current workspace</span>
            <ul>
              <li><Check size={14} aria-hidden /> 10 chart types plus data tables</li>
              <li><Check size={14} aria-hidden /> Numiq profiles, aggregation and correlation</li>
              <li><Check size={14} aria-hidden /> 12-column report grid</li>
              <li><Check size={14} aria-hidden /> CSV, JSON, HTML and print exports</li>
            </ul>
          </div>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />The full toolkit</span>
            <h2>One workflow, without the tool switching</h2>
            <p>Each capability is connected to the same dataset, pipeline and calculated results.</p>
          </div>
          <FeatureGrid features={FEATURES} detailed />
        </div>
      </section>

      <section className="site-section site-section-surface">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Engine boundaries</span>
            <h2>Calculated by Numiq. Rendered by Numviz.</h2>
            <p>JSA does not maintain a parallel analytical engine or a hand-written chart renderer. The integration layer keeps package internals out of feature components.</p>
          </div>
          <EngineSection />
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Product principles</span>
            <h2>Clear, local and honest about limits</h2>
          </div>
          <div className="site-principles-grid">
            {PRINCIPLES.map((principle) => (
              <article key={principle.title}>
                <span className="site-principle-icon"><ShieldCheck size={17} aria-hidden /></span>
                <h3>{principle.title}</h3>
                <p>{principle.description}</p>
              </article>
            ))}
          </div>
          <div className="site-note">
            <CircleHelp size={18} aria-hidden />
            <div>
              <strong>No invented capabilities</strong>
              <p>This page describes the current implementation. If an operation is not available in the workspace, it is not presented here as a supported feature.</p>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA title="Ready to explore what your data can tell you?" description="Open the workspace, import a dataset and follow the result from preparation to report." />
    </>
  );
}
