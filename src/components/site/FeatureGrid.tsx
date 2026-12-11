import { Check } from "lucide-react";
import type { SiteFeature } from "@/lib/site/content";
import { FeatureIcon } from "./FeatureIcon";

export function FeatureGrid({ features, detailed = false }: { readonly features: readonly SiteFeature[]; readonly detailed?: boolean }) {
  return (
    <div className={detailed ? "site-feature-grid site-feature-grid-detailed" : "site-feature-grid"}>
      {features.map((feature) => (
        <article className="site-feature-card" key={feature.id}>
          <div className="site-feature-card-top">
            <span className="site-feature-icon"><FeatureIcon name={feature.icon} size={18} /></span>
            <span className="site-feature-category">{feature.category}</span>
          </div>
          <h3>{feature.title}</h3>
          <p>{feature.description}</p>
          {detailed ? (
            <ul className="site-feature-details">
              {feature.details.map((detail) => <li key={detail}><Check size={13} aria-hidden />{detail}</li>)}
            </ul>
          ) : null}
        </article>
      ))}
    </div>
  );
}
