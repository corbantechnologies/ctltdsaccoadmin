"use client";

import { useSupportSummary } from "@/hooks/support/actions";

/** Small count beside "Support" in the menu: tickets that need a reply. */
export default function SupportCount({ className = "" }) {
  const { data } = useSupportSummary();
  const n = data?.needs_reply || 0;
  if (!n) return null;
  return <span className={`ml-auto rounded-full bg-[var(--primary)] px-1.5 text-xs font-medium leading-5 text-white ${className}`}>{n}</span>;
}
