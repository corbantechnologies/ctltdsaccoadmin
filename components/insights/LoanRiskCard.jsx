"use client";

import { Gauge } from "lucide-react";
import { useLoanRisk } from "@/hooks/insights/actions";
import { Pill } from "@/components/insights/parts";
import { SACCO_CONFIG } from "@/lib/sacco-config";

const BAND = { low: "Low risk", medium: "Medium risk", high: "High risk" };
const BAR = { low: "bg-emerald-500", medium: "bg-amber-500", high: "bg-red-500" };

// A guide for the committee, worked out from the member's records. Shown on
// the loan application page; it never approves or declines anything.
export default function LoanRiskCard({ reference }) {
  if (!SACCO_CONFIG.enableInsights) return null;
  return <RiskCard reference={reference} />;
}

function RiskCard({ reference }) {
  const { data, isLoading, error } = useLoanRisk(reference);
  if (isLoading || error || !data) return null;
  return (
    <div className="rounded-lg border border-stone-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <Gauge className="h-4 w-4 text-stone-500" />
        <h3 className="text-sm font-semibold text-stone-900">Risk score</h3>
        <span className="ml-auto"><Pill value={data.band}>{BAND[data.band]}</Pill></span>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <span className="text-2xl font-semibold tabular-nums text-stone-900">{data.score}</span>
        <div className="h-2 flex-1 rounded-full bg-stone-100">
          <div className={`h-2 rounded-full ${BAR[data.band]}`} style={{ width: `${Math.max(4, data.score)}%` }} />
        </div>
        <span className="text-xs text-stone-400">/ 100</span>
      </div>
      <ul className="mt-3 space-y-1">
        {data.factors.map((f, i) => (
          <li key={i} className="flex gap-2 text-xs">
            <span className={`w-8 shrink-0 text-right tabular-nums ${f.points > 0 ? "text-red-600" : "text-emerald-700"}`}>
              {f.points > 0 ? `+${f.points}` : f.points}
            </span>
            <span className="text-stone-600"><span className="font-medium text-stone-700">{f.factor}:</span> {f.text}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-stone-400">{data.note}</p>
    </div>
  );
}
