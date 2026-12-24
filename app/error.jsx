"use client";

import { useEffect } from "react";
import { isStaleBuildError, reloadForNewVersion } from "@/lib/staleBuild";

export default function Error({ error, reset }) {
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (stale) reloadForNewVersion();
  }, [stale]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center p-6">
      <div className="max-w-md space-y-3 text-center">
        <h2 className="text-lg font-semibold text-stone-900">
          {stale ? "A new version is available" : "This page couldn't load"}
        </h2>
        <p className="text-sm text-stone-600">
          {stale ? "Loading the latest version..." : "Something went wrong on this page. Try again, or reload."}
        </p>
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-stone-900 px-3.5 py-2 text-sm font-medium text-white"
          >
            Reload
          </button>
          {!stale && (
            <button type="button" onClick={() => reset()} className="rounded-md border border-stone-300 px-3.5 py-2 text-sm">
              Try again
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
