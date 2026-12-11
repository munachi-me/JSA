import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Check, CirclePlay, ShieldCheck, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EngineSection } from "@/components/site/EngineSection";
import { FeatureGrid } from "@/components/site/FeatureGrid";
import { ProductPreview } from "@/components/site/ProductPreview";
import { SiteCTA } from "@/components/site/SiteCTA";
import { FEATURES, PRINCIPLES, SITE, WORKFLOW } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: { absolute: "JSA — JavaScript Analytics" },
  description: "JSA is a local-first analytics platform for importing data, preparing it, analysing it with Numiq and visualising it with Numviz.",
  path: "/",
  keywords: ["JavaScript analytics", "local-first analytics", "Numiq", "Numviz", "data analysis", "reports"],
});

export default function HomePage() {
  return (
    <>
      <section className="site-hero">
        <div className="site-container site-hero-inner">
          <div className="site-hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" />Local-first analytics platform</span>
            <h1>Make your data<br /><span className="site-title-muted">mean something.</span></h1>
            <p className="site-lede">JSA brings import, preparation, Numiq analysis, Numviz charts and reporting into one focused workspace. Your files stay in your browser.</p>
            <div className="site-button-row">
              <ButtonLink href={SITE.appPath} variant="primary" size="lg">
                Open JSA <ArrowUpRight size={16} aria-hidden />
              </ButtonLink>
              <ButtonLink href="/docs/quick-start" variant="secondary" size="lg">
                <CirclePlay size={16} aria-hidden /> Get started
              </ButtonLink>
            </div>
            <div className="site-proof">
              <span><Check size={13} aria-hidden /> No account required</span>
              <span><Check size={13} aria-hidden /> Data stays local</span>
              <span><Check size={13} aria-hidden /> Open source</span>
            </div>
          </div>
          <div className="site-hero-visual"><ProductPreview /></div>
        </div>
        <div className="site-container site-hero-strip">
          <span>One workspace, one clear workflow</span>
          <div><b>Import</b><i /> <b>Prepare</b><i /> <b>Analyse</b><i /> <b>Visualise</b><i /> <b>Report</b></div>
        </div>
      </section>

      <section className="site-section site-section-intro">
        <div className="site-container site-intro-grid">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" />Less friction, more clarity</span>
            <h2>Your data has a story.<br /><span className="site-title-muted">Find the signal.</span></h2>
          </div>
          <div className="site-intro-copy">
            <p>Analysis gets scattered across files, formulas, charts and exports. JSA keeps the essential steps together so you can spend less time switching tools and more time understanding the result.</p>
            <Link href="/about" className="site-text-link">Get to know JSA <ArrowRight size={14} aria-hidden /></Link>
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />What you can do</span>
            <h2>A practical toolkit for the whole workflow</h2>
            <p>From the first import to a report you can share, every step is visible, reproducible and built on calculated data.</p>
          </div>
          <FeatureGrid features={FEATURES.slice(0, 6)} />
          <div className="site-center-link"><ButtonLink href="/features" variant="secondary">Explore all capabilities <ArrowRight size={15} aria-hidden /></ButtonLink></div>
        </div>
      </section>

      <section className="site-section site-section-surface">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />How it fits together</span>
            <h2>From raw data to a clearer decision</h2>
            <p>A simple mental model for moving through an analysis, at your own pace.</p>
          </div>
          <div className="site-workflow-grid">
            {WORKFLOW.map((step) => (
              <article className="site-workflow-card" key={step.step}>
                <span className="site-workflow-number">{step.step}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Built on focused libraries</span>
            <h2>Numiq calculates. Numviz visualises.</h2>
            <p>JSA integrates both packages directly. There is no second analytics engine and no hand-written chart renderer.</p>
          </div>
          <EngineSection />
        </div>
      </section>

      <section className="site-section site-section-intro">
        <div className="site-container site-principles-grid">
          {PRINCIPLES.map((principle) => (
            <article key={principle.title}>
              <span className="site-principle-icon"><ShieldCheck size={17} aria-hidden /></span>
              <h3>{principle.title}</h3>
              <p>{principle.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="site-section">
        <div className="site-container">
          <div className="site-docs-callout">
            <div>
              <span className="eyebrow"><span className="eyebrow-dot" />New to JSA?</span>
              <h2>Start with the question.<br /><span className="site-title-muted">We&apos;ll take it from there.</span></h2>
              <p>Use the quick start to walk through the core workflow, understand the workspace and learn how to check a result before acting on it.</p>
              <div className="site-button-row">
                <ButtonLink href="/docs/quick-start" variant="primary">Read the quick start <ArrowRight size={15} aria-hidden /></ButtonLink>
                <Link href="/docs" className="site-text-link">Browse docs</Link>
              </div>
            </div>
            <div className="site-docs-stack" aria-hidden="true">
              <div className="site-docs-card site-docs-card-back"><span>ƒx</span><div><strong>Prepare your data</strong><small>Make the next step count</small></div></div>
              <div className="site-docs-card site-docs-card-mid"><span><Sparkles size={18} /></span><div><strong>Explore the numbers</strong><small>Ask better questions</small></div></div>
              <div className="site-docs-card site-docs-card-front"><span>JSA</span><div><strong>Quick start guide</strong><small>5 min read · Start here</small></div><ArrowUpRight size={16} /></div>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA />
    </>
  );
}
