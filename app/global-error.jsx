"use client";

import { useEffect } from "react";
import { isStaleBuildError, reloadForNewVersion } from "@/lib/staleBuild";

export default function GlobalError({ error }) {
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (stale) reloadForNewVersion();
  }, [stale]);
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#fafaf9", color: "#1c1917" }}>
        <div style={{ minHeight: "80vh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ maxWidth: 420, textAlign: "center" }}>
            <h2 style={{ fontSize: 18, fontWeight: 600 }}>{stale ? "A new version is available" : "This page couldn't load"}</h2>
            <p style={{ fontSize: 14, color: "#57534e" }}>{stale ? "Loading the latest version..." : "Please reload the page."}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ marginTop: 8, background: "#1c1917", color: "#fff", border: 0, borderRadius: 6, padding: "8px 14px", fontSize: 14 }}
            >
              Reload
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
