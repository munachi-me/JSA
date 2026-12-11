import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLockup } from "@/components/brand/Logo";
import { FOOTER_GROUPS, SITE } from "@/lib/site/content";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-container site-footer-top">
        <div className="site-footer-brand">
          <BrandLockup />
          <p>{SITE.tagline}</p>
          <div className="site-footer-badges">
            <span className="badge">Next.js</span>
            <span className="badge">TypeScript</span>
            <span className="badge badge-accent">Numiq</span>
            <span className="badge badge-accent">Numviz</span>
          </div>
        </div>
        {FOOTER_GROUPS.map((group) => (
          <div className="site-footer-col" key={group.title}>
            <h4>{group.title}</h4>
            {group.links.map((link) =>
              "external" in link && link.external ? (
                <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                  {link.label} <ArrowUpRight size={12} aria-hidden />
                </a>
              ) : (
                <Link key={link.href} href={link.href}>{link.label}</Link>
              ),
            )}
          </div>
        ))}
      </div>
      <div className="site-container site-footer-bottom">
        <span>© {new Date().getFullYear()} JSA · JavaScript Analytics</span>
        <span>Local-first analytics · Built with Next.js, Numiq and Numviz</span>
      </div>
    </footer>
  );
}
