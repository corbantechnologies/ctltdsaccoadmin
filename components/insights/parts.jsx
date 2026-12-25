"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const money = (v) =>
  v == null ? "—" : `KES ${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function InsightHeader({ icon: Icon, title, children, back = true }) {
  return (
    <div>
      {back && (
        <Link href="/sacco-admin/insights" className="mb-2 inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-800">
          <ArrowLeft className="h-3.5 w-3.5" /> Insights
        </Link>
      )}
      <h1 className="flex items-center gap-2 text-xl font-semibold text-stone-900">
        {Icon && <Icon className="h-5 w-5 text-stone-500" />} {title}
      </h1>
      {children && <p className="mt-1 max-w-3xl text-sm text-stone-500">{children}</p>}
    </div>
  );
}

const TONE = {
  pass: "bg-emerald-50 text-emerald-700",
  matched: "bg-emerald-50 text-emerald-700",
  low: "bg-emerald-50 text-emerald-700",
  info: "bg-stone-100 text-stone-600",
  watch: "bg-amber-50 text-amber-700",
  medium: "bg-amber-50 text-amber-700",
  warning: "bg-amber-50 text-amber-700",
  short: "bg-amber-50 text-amber-700",
  over: "bg-sky-50 text-sky-700",
  possible: "bg-amber-50 text-amber-700",
  fail: "bg-red-50 text-red-700",
  high: "bg-red-50 text-red-700",
  missing: "bg-red-50 text-red-700",
  unexpected: "bg-violet-50 text-violet-700",
  not_found: "bg-red-50 text-red-700",
  skipped: "bg-stone-100 text-stone-500",
};

export function Pill({ value, children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${TONE[value] || TONE.info}`}>
      {children || value}
    </span>
  );
}

export function Panel({ title, right, children }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white">
      {(title || right) && (
        <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 px-4 py-2.5">
          <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
          <div className="ml-auto">{right}</div>
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Empty({ children }) {
  return <p className="py-6 text-center text-sm text-stone-500">{children}</p>;
}

export function LoadError({ error }) {
  const msg = error?.response?.data?.detail || "Couldn't load this right now.";
  return <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{msg}</p>;
}
