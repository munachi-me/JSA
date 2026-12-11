import Link from "next/link";
import { ArrowRight, ArrowUpRight, BarChart3, Calculator, Database, FileText } from "lucide-react";
import { SITE } from "@/lib/site/content";

export function EngineSection() {
  return (
    <div className="site-engine">
      <div className="site-engine-flow" aria-label="JSA data flow">
        <span><Database size={15} aria-hidden /> Data</span>
        <ArrowRight size={14} aria-hidden />
        <span><Calculator size={15} aria-hidden /> Numiq</span>
        <ArrowRight size={14} aria-hidden />
        <span><BarChart3 size={15} aria-hidden /> Numviz</span>
        <ArrowRight size={14} aria-hidden />
        <span><FileText size={15} aria-hidden /> Report</span>
      </div>
      <div className="site-engine-grid">
        <article className="site-engine-card">
          <div className="site-engine-card-head">
            <span className="site-engine-icon"><Calculator size={19} aria-hidden /></span>
            <span className="badge badge-accent">Analytical engine</span>
          </div>
          <h3>Numiq</h3>
          <code>@munachi-me/numiq</code>
          <p>Parsing, dataset construction, descriptive profiles, aggregation, correlation, outlier detection, period helpers and export.</p>
          <div className="site-engine-links">
            <a href={SITE.numiqUrl} target="_blank" rel="noreferrer">npm package <ArrowUpRight size={13} aria-hidden /></a>
            <Link href="/docs/numiq-numviz">Integration docs <ArrowRight size={13} aria-hidden /></Link>
          </div>
        </article>
        <article className="site-engine-card">
          <div className="site-engine-card-head">
            <span className="site-engine-icon"><BarChart3 size={19} aria-hidden /></span>
            <span className="badge badge-accent">Visualization engine</span>
          </div>
          <h3>Numviz</h3>
          <code>@munachi-me/numviz</code>
          <p>Charts, data tables and metric cards rendered from the results Numiq calculates. Loaded only in Client Components.</p>
          <div className="site-engine-links">
            <a href={SITE.numvizUrl} target="_blank" rel="noreferrer">npm package <ArrowUpRight size={13} aria-hidden /></a>
            <Link href="/docs/numiq-numviz">Integration docs <ArrowRight size={13} aria-hidden /></Link>
          </div>
        </article>
      </div>
    </div>
  );
}
