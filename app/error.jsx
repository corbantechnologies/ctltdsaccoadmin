"use client";

import { useEffect } from "react";
import { isStaleBuildError, reloadForNewVersion } from "@/lib/staleBuild";
import StatusPage, { primaryBtn, outlineBtn } from "@/components/general/StatusPage";

export default function Error({ error, reset }) {
  const stale = isStaleBuildError(error);
  useEffect(() => {
    if (stale) reloadForNewVersion();
    else console.error(error);
  }, [stale, error]);

  if (stale) {
    return <StatusPage title="A new version is available" message="Loading the latest version..." actions={null} />;
  }
  return (
    <StatusPage
      code="Something went wrong"
      title="This page couldn't load"
      message="We hit a problem showing this page. Your data is safe. Try again, or reload the page."
      actions={
        <>
          <button type="button" onClick={() => reset()} className={primaryBtn}>Try again</button>
          <button type="button" onClick={() => window.location.reload()} className={outlineBtn}>Reload</button>
        </>
      }
    />
  );
}
