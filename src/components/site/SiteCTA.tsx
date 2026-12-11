import { ArrowUpRight, BookOpen } from "lucide-react";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { SITE } from "@/lib/site/content";

export function SiteCTA({
  title = "Bring your next question to JSA.",
  description = "Open the local-first workspace, import a dataset and follow the result from preparation to report.",
  primaryHref = SITE.appPath,
  primaryLabel = "Open JSA",
  secondaryHref = "/docs/quick-start",
  secondaryLabel = "Read the quick start",
}: {
  readonly title?: string;
  readonly description?: string;
  readonly primaryHref?: string;
  readonly primaryLabel?: string;
  readonly secondaryHref?: string;
  readonly secondaryLabel?: string;
}) {
  return (
    <section className="site-cta-section">
      <div className="site-container">
        <div className="site-cta">
          <div>
            <span className="eyebrow"><span className="eyebrow-dot" />Start with a dataset</span>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
          <div className="site-button-row">
            <ButtonLink href={primaryHref} variant="primary" size="lg">
              {primaryLabel} <ArrowUpRight size={15} aria-hidden />
            </ButtonLink>
            <ButtonLink href={secondaryHref} variant="secondary" size="lg">
              <BookOpen size={15} aria-hidden /> {secondaryLabel}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
