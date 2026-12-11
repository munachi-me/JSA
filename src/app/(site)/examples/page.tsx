import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Lightbulb } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { EXAMPLES, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Examples",
  description: "Illustrative JSA workflows for sales reporting, data quality, segment comparison and weekly operations reports.",
  path: "/examples",
  keywords: ["JSA examples", "analytics workflows", "data quality", "sales reporting"],
});

export default function ExamplesPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Examples and workflows"
        title={<>See the question.<br /><span className="site-title-muted">Picture the analysis.</span></>}
        description="Explore example workflows that show how JSA can be used to investigate a dataset. These are learning scenarios, not prebuilt templates or measured results."
        actions={
          <>
            <ButtonLink href={SITE.appPath} variant="primary" size="lg">Try it in JSA <ArrowUpRight size={16} aria-hidden /></ButtonLink>
            <ButtonLink href="/docs/quick-start" variant="secondary" size="lg">Read the quick start</ButtonLink>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Practical scenarios</span>
            <h2>Start with a question worth answering</h2>
            <p>Each example follows the same rhythm: define the question, prepare the data, inspect the evidence and communicate the result.</p>
          </div>
          <div className="site-examples-grid">
            {EXAMPLES.map((example) => (
              <article className="site-example-card" key={example.number}>
                <div className="site-example-top"><span className="site-example-number">{example.number}</span><span className="badge">{example.tag}</span></div>
                <h3>{example.title}</h3>
                <div className="site-example-question"><Lightbulb size={14} aria-hidden /><p>{example.question}</p></div>
                <div className="site-example-steps">
                  <strong>Suggested workflow</strong>
                  {example.steps.map((step, index) => <div key={step}><span>{index + 1}</span>{step}</div>)}
                </div>
                <div className="site-example-outcome"><span>What you are aiming for</span><p>{example.outcome}</p></div>
                <small>Illustrative workflow</small>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="site-section site-section-surface">
        <div className="site-container site-example-callout">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" />Learn by doing</span>
            <h2>Start small. Verify every step.</h2>
            <p>Use a small, non-sensitive CSV or JSON sample. Check the rows and columns after transformations, and validate every insight against the underlying data before making a decision.</p>
            <Link href="/docs/importing-data" className="site-text-link">Read about importing data <ArrowRight size={14} aria-hidden /></Link>
          </div>
          <div className="site-sample-table">
            <div className="site-sample-head"><span>sample_dataset.csv</span><span>CSV</span></div>
            <div className="site-sample-row site-sample-row-head"><span>segment</span><span>orders</span><span>revenue</span></div>
            {[["North", "128", "$8,420"], ["South", "96", "$6,180"], ["East", "154", "$9,770"], ["West", "112", "$7,250"]].map((row) => (
              <div className="site-sample-row" key={row[0]}>{row.map((cell) => <span key={cell}>{cell}</span>)}</div>
            ))}
            <div className="site-sample-note">Illustrative sample values · Not JSA output</div>
          </div>
        </div>
      </section>

      <SiteCTA title="Bring your own question to JSA." description="The best example is the one that helps you understand your own data." />
    </>
  );
}
