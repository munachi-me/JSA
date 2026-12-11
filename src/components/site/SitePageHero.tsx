import type { ReactNode } from "react";

export function SitePageHero({
  eyebrow,
  title,
  description,
  actions,
  aside,
}: {
  readonly eyebrow: string;
  readonly title: ReactNode;
  readonly description: ReactNode;
  readonly actions?: ReactNode;
  readonly aside?: ReactNode;
}) {
  return (
    <section className="site-page-hero">
      <div className="site-container site-page-hero-inner">
        <div className="site-page-hero-copy">
          <span className="eyebrow"><span className="eyebrow-dot" />{eyebrow}</span>
          <h1>{title}</h1>
          <p>{description}</p>
          {actions ? <div className="site-button-row">{actions}</div> : null}
        </div>
        {aside ? <div className="site-page-hero-aside">{aside}</div> : null}
      </div>
    </section>
  );
}
