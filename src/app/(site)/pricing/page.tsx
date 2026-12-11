import type { Metadata } from "next";
import { Check, Github, ShieldCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Pricing",
  description: "JSA is open source and free to self-host. There are no paid plans or account tiers in the current product.",
  path: "/pricing",
  keywords: ["JSA pricing", "open source analytics", "free analytics"],
});

export default function PricingPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Pricing"
        title={<>Open source.<br /><span className="site-title-muted">No account tiers.</span></>}
        description="JSA is an MIT-licensed Next.js application. You can run it locally or deploy it yourself. The current product does not have paid plans, subscriptions or a hosted account tier."
        actions={
          <>
            <ButtonLink href={SITE.appPath} variant="primary" size="lg">Open JSA</ButtonLink>
            <a href={SITE.repoUrl} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg"><Github size={15} aria-hidden /> View source</a>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-pricing-card">
            <div>
              <span className="badge badge-accent">Current model</span>
              <h2>Free and self-hosted</h2>
              <p>Use the hosted deployment or run the application on your own infrastructure. Your datasets stay in your browser either way.</p>
            </div>
            <div className="site-pricing-list">
              <span><Check size={14} aria-hidden /> No account required</span>
              <span><Check size={14} aria-hidden /> No upload endpoint</span>
              <span><Check size={14} aria-hidden /> MIT license</span>
              <span><Check size={14} aria-hidden /> No paid feature tiers</span>
            </div>
          </div>
          <div className="site-pricing-notes">
            <article><ShieldCheck size={18} aria-hidden /><h3>Local-first by design</h3><p>Datasets and workspace state are stored in IndexedDB in the browser. Hosting does not change that model.</p></article>
            <article><Github size={18} aria-hidden /><h3>Self-hosting is supported</h3><p>The repository contains one Next.js application with a single build and deployment process. See the deployment documentation for details.</p></article>
          </div>
          <div className="site-note">
            <div>
              <strong>No invented plans</strong>
              <p>This page reflects the current repository. If paid plans or hosted accounts are introduced later, this page and the changelog should be updated together.</p>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA title="Start with the workspace." description="No sign-in, no pricing page gate. Import a dataset and follow the workflow." secondaryHref="/docs/quick-start" secondaryLabel="Read the quick start" />
    </>
  );
}
