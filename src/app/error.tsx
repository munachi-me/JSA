"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }) {
  return (
    <div className="page">
      <div className="card" style={{ maxWidth: 680 }}>
        <span className="eyebrow"><AlertTriangle size={13} aria-hidden /> Something went wrong</span>
        <h1>This view could not be rendered</h1>
        <p className="muted" style={{ marginTop: 8 }}>
          {error.message || "An unexpected client error occurred."} Your saved work has not been deleted.
        </p>
        {error.digest ? <p className="muted small">Error digest: {error.digest}</p> : null}
        <div className="row" style={{ marginTop: 18 }}>
          <button type="button" className="btn btn-primary btn-md" onClick={reset}><RotateCcw size={15} aria-hidden /> Try again</button>
          <Link href="/" className="btn btn-secondary btn-md">Go home</Link>
          <Link href="/app" className="btn btn-secondary btn-md">Open JSA</Link>
        </div>
      </div>
    </div>
  );
}
