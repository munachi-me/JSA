import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 620 }}>
        <span className="eyebrow">404</span>
        <h1>That page does not exist</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          The address may be mistyped, or the page may have moved. Your saved datasets are still available in this browser.
        </p>
        <div className="row" style={{ marginTop: 18 }}>
          <Link href="/" className="btn btn-primary btn-md">Go to the workspace</Link>
          <Link href="/dataset" className="btn btn-secondary btn-md">Open datasets</Link>
        </div>
      </div>
    </div>
  );
}
