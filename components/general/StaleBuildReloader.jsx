"use client";

import { useEffect } from "react";
import { isStaleBuildError, reloadForNewVersion } from "@/lib/staleBuild";

// Listens for errors caused by an update going live while the tab was open,
// and reloads the page once so the new version loads.
export default function StaleBuildReloader() {
  useEffect(() => {
    const onError = (e) => {
      if (isStaleBuildError(e?.error || e?.message)) reloadForNewVersion();
    };
    const onRejection = (e) => {
      if (isStaleBuildError(e?.reason)) reloadForNewVersion();
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
