import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <main className="site-main">
        <section className="site-notfound">
          <div className="site-container">
            <span className="eyebrow"><span className="eyebrow-dot" />404</span>
            <h1>This page went off the chart.</h1>
            <p>The page may have moved, or the URL might be incorrect. Your local workspace data has not been affected.</p>
            <div className="site-button-row">
              <Link href="/" className="btn btn-primary btn-lg"><Home size={15} aria-hidden /> Back home</Link>
              <Link href="/app" className="btn btn-secondary btn-lg"><ArrowLeft size={15} aria-hidden /> Open JSA</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
