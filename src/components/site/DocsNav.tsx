"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ExternalLink, FileText, Menu, Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { SITE } from "@/lib/site/content";
import { DOCS, DOC_GROUPS } from "@/lib/site/docs";
import { cn } from "@/lib/utils";

export function DocsNav() {
  const pathname = usePathname();
  const activeSlug = pathname.split("/").filter(Boolean)[1] ?? "";
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return DOCS;
    return DOCS.filter((doc) => `${doc.title} ${doc.summary} ${doc.group}`.toLowerCase().includes(term));
  }, [query]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const typing = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT" || target?.isContentEditable;
      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <aside className={cn("docs-nav", open && "is-open")} aria-label="Documentation navigation">
      <button type="button" className="docs-nav-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {open ? <X size={16} aria-hidden /> : <Menu size={16} aria-hidden />}
        Documentation menu
      </button>
      <div className="docs-nav-panel">
        <div className="docs-search">
          <Search size={15} aria-hidden />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search documentation"
            aria-label="Search documentation"
          />
          <kbd>/</kbd>
        </div>
        {query ? <p className="docs-search-count">{filtered.length} matching page{filtered.length === 1 ? "" : "s"}</p> : null}
        {DOC_GROUPS.map((group) => {
          const items = filtered.filter((doc) => doc.group === group);
          if (!items.length) return null;
          return (
            <div className="docs-nav-group" key={group}>
              <span className="docs-nav-label">{group}</span>
              {items.map((doc) => {
                const active = doc.slug === activeSlug;
                return (
                  <Link key={doc.slug} href={`/docs/${doc.slug}`} className={cn("docs-nav-link", active && "is-active")} aria-current={active ? "page" : undefined} onClick={() => setOpen(false)}>
                    <FileText size={14} aria-hidden />
                    <span>{doc.title}</span>
                    {active ? <span className="docs-active-dot" aria-hidden /> : null}
                  </Link>
                );
              })}
            </div>
          );
        })}
        {query && !filtered.length ? <p className="docs-empty">No pages found. Try a different term.</p> : null}
        <div className="docs-nav-footer">
          <strong>Need a hand?</strong>
          <p>Read troubleshooting or open an issue with a reproducible example.</p>
          <Link href="/docs/troubleshooting">Troubleshooting <ArrowRight size={13} aria-hidden /></Link>
          <a href={SITE.issuesUrl} target="_blank" rel="noreferrer">GitHub issues <ExternalLink size={12} aria-hidden /></a>
        </div>
      </div>
    </aside>
  );
}
