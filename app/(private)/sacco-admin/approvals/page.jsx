"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardCheck, Loader2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import StagedUploads from "@/components/setupmode/StagedUploads";
import { useApprovals } from "@/hooks/approvals/actions";
import { formatCurrency } from "@/lib/utils";

// One place for everything waiting on admins. Setup mode first; other areas
// (withdrawals, payout runs, member exits, loan applications) join later as
// the API adds sections. Each item says who can act on it.

const when = (v) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

function ItemList({ section }) {
  return (
    <ul className="divide-y divide-stone-100">
      {(section.items || []).map((i) => (
        <li key={i.id} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-stone-900">{i.title}</p>
            {i.subtitle && <p className="text-xs text-stone-500">{i.subtitle}</p>}
            {(i.by || i.at) && (
              <p className="text-xs text-stone-400">
                {i.by?.name}{i.by && i.at ? " · " : ""}{when(i.at)}
              </p>
            )}
          </div>
          {i.amount != null && <p className="text-sm font-semibold text-stone-800">{formatCurrency(i.amount)}</p>}
          <div className="sm:w-64 sm:text-right">
            {i.can_act ? <Badge variant="warning">Needs you</Badge> : null}
            {i.note && <p className="mt-1 text-xs text-stone-500">{i.note}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Section({ section }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-3">
        <span className="text-xs font-medium uppercase tracking-wide text-stone-400">{section.area}</span>
        <h2 className="text-sm font-semibold text-stone-900">{section.title}</h2>
        <Badge variant="secondary">{section.count}</Badge>
        {section.needs_you > 0 && <Badge variant="warning">{section.needs_you} need you</Badge>}
        {section.amount != null && (
          <span className="text-sm font-semibold text-stone-700">{formatCurrency(section.amount)}</span>
        )}
        <Link href={section.link}
          className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-[color-mix(in_srgb,var(--primary)_85%,black)] hover:underline">
          Go to page <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
      {section.description && <p className="px-4 pt-3 text-xs text-stone-500">{section.description}</p>}
      <div className="pt-2">
        <ItemList section={section} />
      </div>
    </section>
  );
}

export default function ApprovalsPage() {
  const { data, isLoading } = useApprovals(false);
  const sections = data?.sections || [];
  const uploads = sections.find((s) => s.key === "setup_uploads");
  const others = sections.filter((s) => s.key !== "setup_uploads");

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-xl font-semibold text-stone-900">
          <ClipboardCheck className="h-5 w-5 text-stone-500" /> Approvals
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Everything waiting on an admin, in one place. Items marked &quot;Needs you&quot; are yours to act on.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center gap-2 text-sm text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
        </div>
      ) : sections.length === 0 ? (
        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-6 py-10 text-sm text-stone-600 shadow-sm">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Nothing is waiting for approval.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-xs text-amber-800">Waiting for you</p>
              <p className="text-xl font-semibold text-amber-900">{data.needs_you}</p>
            </div>
            <div className="rounded-lg border border-stone-200 bg-white px-4 py-3">
              <p className="text-xs text-stone-500">Waiting in total</p>
              <p className="text-xl font-semibold text-stone-900">{data.count}</p>
            </div>
          </div>

          {/* Setup-mode uploads can be approved, rejected or withdrawn right here. */}
          {uploads && (
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-wide text-stone-400">Setup mode</p>
              <StagedUploads onlyWaiting />
            </div>
          )}

          {others.map((s) => <Section key={s.key} section={s} />)}
        </>
      )}
    </div>
  );
}
