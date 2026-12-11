"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Github, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandLockup } from "@/components/brand/Logo";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PUBLIC_NAV, SITE } from "@/lib/site/content";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // Close the mobile panel after a route change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="site-header">
      <div className="site-container site-header-inner">
        <BrandLockup />
        <nav className="site-nav" aria-label="Main navigation">
          {PUBLIC_NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={cn("site-nav-link", active && "is-active")} aria-current={active ? "page" : undefined}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="site-header-actions">
          <ThemeToggle />
          <a className="icon-btn site-github-link" href={SITE.repoUrl} target="_blank" rel="noreferrer" aria-label="JSA on GitHub">
            <Github size={17} aria-hidden />
          </a>
          <ButtonLink href={SITE.appPath} variant="primary" size="sm">
            Open JSA <ArrowUpRight size={14} aria-hidden />
          </ButtonLink>
        </div>
        <div className="site-mobile-controls">
          <ThemeToggle />
          <button
            type="button"
            className="icon-btn site-menu-button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X size={19} aria-hidden /> : <Menu size={19} aria-hidden />}
          </button>
        </div>
      </div>
      {open ? (
        <div className="site-mobile-nav" id="site-mobile-nav">
          <nav className="site-container" aria-label="Mobile navigation">
            {PUBLIC_NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link key={item.href} href={item.href} className={cn("site-mobile-link", active && "is-active")} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                  {item.label}
                </Link>
              );
            })}
            <div className="site-mobile-actions">
              <a className="btn btn-secondary btn-md" href={SITE.repoUrl} target="_blank" rel="noreferrer">
                <Github size={15} aria-hidden /> GitHub <ArrowUpRight size={13} aria-hidden />
              </a>
              <ButtonLink href={SITE.appPath} variant="primary" size="md" onClick={() => setOpen(false)}>
                Open JSA <ArrowUpRight size={14} aria-hidden />
              </ButtonLink>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
