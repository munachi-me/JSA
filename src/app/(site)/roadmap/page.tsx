import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Compass, Lightbulb, Rocket, Target } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SiteCTA } from "@/components/site/SiteCTA";
import { SitePageHero } from "@/components/site/SitePageHero";
import { ROADMAP, SITE } from "@/lib/site/content";
import { pageMetadata } from "@/lib/site/metadata";

export const metadata: Metadata = pageMetadata({
  title: "Roadmap",
  description: "The directional JSA roadmap: unified platform work, guided workflows, accessibility and exploratory collaboration.",
  path: "/roadmap",
  keywords: ["JSA roadmap", "analytics roadmap", "product direction"],
});

const ICONS = [Target, Rocket, Compass, Lightbulb];

export default function RoadmapPage() {
  return (
    <>
      <SitePageHero
        eyebrow="Where JSA is heading"
        title={<>Built with a direction.<br /><span className="site-title-muted">Shaped as we learn.</span></>}
        description="This roadmap shares themes being considered for JSA. It is directional, not a promise of dates or guaranteed delivery."
        actions={
          <>
            <a href={SITE.issuesUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-lg">Suggest an idea <ArrowUpRight size={15} aria-hidden /></a>
            <ButtonLink href="/changelog" variant="secondary" size="lg">See release history</ButtonLink>
          </>
        }
      />

      <section className="site-section">
        <div className="site-container">
          <div className="site-section-heading">
            <span className="eyebrow"><span className="eyebrow-dot" />Direction of travel</span>
            <h2>The work ahead</h2>
            <p>The goal is a more understandable, dependable experience from first import through the final report.</p>
          </div>
          <div className="site-roadmap-list">
            {ROADMAP.map((item, index) => {
              const Icon = ICONS[index] ?? Target;
              return (
                <article className="site-roadmap-item" key={item.title}>
                  <div className="site-roadmap-rail"><span>{String(index + 1).padStart(2, "0")}</span><i /></div>
                  <div className="site-roadmap-card">
                    <div className="site-roadmap-card-top"><span className={`badge status-${item.status.toLowerCase()}`}>{item.status}</span><Icon size={18} aria-hidden /></div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
          <div className="site-note">
            <Compass size={18} aria-hidden />
            <div>
              <strong>Roadmap note</strong>
              <p>Priorities may change as the application is tested and feedback comes in. Released functionality is documented separately in the <Link href="/changelog">changelog</Link>.</p>
            </div>
          </div>
        </div>
      </section>

      <SiteCTA title="Have a workflow JSA should support?" description="Share the problem you are trying to solve. Specific examples help turn broad ideas into useful improvements." />
    </>
  );
}
