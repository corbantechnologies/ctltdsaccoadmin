// After a new version goes live, a tab that was already open still asks for
// the old version's files, which no longer exist ("ChunkLoadError", "module
// factory is not available"). Reloading once loads the new version.
const KEY = "stale-build-reload-at";

export function isStaleBuildError(error) {
  const text = `${error?.name || ""} ${error?.message || error || ""}`;
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|module factory is not available|Failed to fetch dynamically imported module|error loading dynamically imported module/i.test(
    text
  );
}

// Reload at most once a minute, so a real outage can't loop.
export function reloadForNewVersion() {
  if (typeof window === "undefined") return false;
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 60000) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // storage blocked: still reload once
  }
  window.location.reload();
  return true;
}
