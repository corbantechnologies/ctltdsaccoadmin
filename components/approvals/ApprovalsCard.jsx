"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck } from "lucide-react";
import { useApprovals } from "@/hooks/approvals/actions";

/** Dashboard card: what is waiting, with a link to the Approvals page. */
export default function ApprovalsCard() {
  const { data, isLoading } = useApprovals(true);
  if (isLoading || !data) return null;
  const sections = data.sections || [];

  if (!sections.length) {
    return (
      <Link href="/sacco-admin/approvals"
        className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-600 shadow-sm hover:bg-stone-50">
        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
        Nothing is waiting for approval.
        <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-stone-500">Approvals <ArrowRight className="h-3.5 w-3.5" /></span>
      </Link>
    );
  }

  const urgent = data.needs_you > 0;
  return (
    <Link href="/sacco-admin/approvals"
      className={`block rounded-lg border px-4 py-3 shadow-sm transition-colors ${urgent ? "border-amber-300 bg-amber-50 hover:bg-amber-100/60" : "border-stone-200 bg-white hover:bg-stone-50"}`}>
      <div className="flex items-center gap-2">
        <ClipboardCheck className={`h-4 w-4 ${urgent ? "text-amber-700" : "text-stone-500"}`} />
        <p className="text-sm font-semibold text-stone-900">
          {urgent ? `${data.needs_you} waiting for you` : `${data.count} waiting for someone else`}
        </p>
        <span className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-stone-600">Open Approvals <ArrowRight className="h-3.5 w-3.5" /></span>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-stone-600">
        {sections.map((s) => (
          <li key={s.key}>
            <span className="text-stone-400">{s.area}:</span> {s.title} <strong className="font-semibold text-stone-800">{s.count}</strong>
          </li>
        ))}
      </ul>
    </Link>
  );
}
