"use client";

import { useEffect } from "react";
import { isStaleBuildError, reloadForNewVersion } from "@/lib/staleBuild";

// Shown only when the root layout itself fails, so it can't rely on the
// layout's styles or settings: plain inline styles.
export default function GlobalError({ error }) {
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (stale) reloadForNewVersion();
  }, [stale]);
  const btn = { background: "#1c1917", color: "#fff", border: 0, borderRadius: 6, padding: "8px 14px", fontSize: 14, cursor: "pointer" };
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif", background: "#fafaf9", color: "#1c1917" }}>
        <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, width: "100%", textAlign: "center", background: "#fff", border: "1px solid #e7e5e4", borderRadius: 8, padding: 32 }}>
            <h1 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>{stale ? "A new version is available" : "The portal couldn't load"}</h1>
            <p style={{ fontSize: 14, color: "#57534e", marginTop: 8 }}>
              {stale ? "Loading the latest version..." : "This is usually brief. Please reload in a moment. Your data is safe."}
            </p>
            <div style={{ marginTop: 20, display: "flex", gap: 8, justifyContent: "center" }}>
              <button type="button" onClick={() => window.location.reload()} style={btn}>Reload</button>
              <a href="/get-help" style={{ ...btn, background: "#fff", color: "#1c1917", border: "1px solid #d6d3d1", textDecoration: "none" }}>Get help</a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
