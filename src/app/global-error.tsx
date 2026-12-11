"use client";

export default function GlobalError({ error, reset }: { readonly error: Error & { digest?: string }; readonly reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <main style={{ maxWidth: 680, margin: "10vh auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: 26, letterSpacing: "-0.03em" }}>JSA could not start</h1>
          <p style={{ color: "#71717a", marginTop: 8 }}>{error.message || "An unexpected error occurred while loading the application."}</p>
          <button type="button" onClick={reset} style={{ marginTop: 18, padding: "9px 14px", borderRadius: 8, border: "1px solid #d4d4d8", background: "#fff", cursor: "pointer" }}>
            Reload the application
          </button>
        </main>
      </body>
    </html>
  );
}
