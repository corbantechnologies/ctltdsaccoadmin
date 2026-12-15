"use client";

import { useApprovals } from "@/hooks/approvals/actions";

/** Small count beside "Approvals" in the menu: items the signed-in admin can act on. */
export default function ApprovalsCount({ className = "" }) {
  const { data } = useApprovals(true);
  const n = data?.needs_you || 0;
  if (!n) return null;
  return <span className={`ml-auto rounded-full bg-amber-500 px-1.5 text-xs font-medium leading-5 text-white ${className}`}>{n}</span>;
}
