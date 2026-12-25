"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import PageSkeleton from "@/components/general/PageSkeleton";
import StatTiles from "@/components/general/StatTiles";
import { Empty, InsightHeader, LoadError, Panel, money } from "@/components/insights/parts";
import { useUnusual } from "@/hooks/insights/actions";

const LABELS = { big_jump: "Far above usual", duplicate: "Possible duplicate", future: "Future date", large: "Very large" };

export default function UnusualPage() {
  const [days, setDays] = useState(90);
  const { data, isLoading, error } = useUnusual(days);
  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={AlertTriangle} title="Unusual transactions">
        Deposits, fee payments and loan repayments worth a second look. Open the member to check, and reverse
        a real mistake from there or from Bulk Reversals.
      </InsightHeader>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-stone-500">Look back</span>
        {[30, 90, 365].map((d) => (
          <button key={d} type="button" onClick={() => setDays(d)}
            className={`rounded-md border px-2.5 py-1 ${days === d ? "border-stone-800 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700"}`}>
            {d === 365 ? "1 year" : `${d} days`}
          </button>
        ))}
      </div>
      {error ? <LoadError error={error} /> : isLoading || !data ? <PageSkeleton /> : (
        <>
          <StatTiles tiles={[
            { label: "Flagged", value: data.total, tone: data.total ? "warn" : "good" },
            ...Object.entries(LABELS).map(([k, label]) => data.counts[k] ? { label, value: data.counts[k] } : null),
          ]} />
          <Panel title="Flagged transactions">
            {data.items.length === 0 ? <Empty>Nothing unusual in this period.</Empty> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-stone-500">
                    <tr><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Member</th><th className="py-2 pr-3">What</th>
                      <th className="py-2 pr-3 text-right">Amount</th><th className="py-2">Why</th></tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.items.map((r, i) => (
                      <tr key={`${r.reference}-${i}`} className="align-top">
                        <td className="py-2 pr-3 whitespace-nowrap">{r.date}</td>
                        <td className="py-2 pr-3">
                          <Link href={`/sacco-admin/members/${r.member_no}`} className="font-medium text-stone-800 hover:underline">{r.member_name}</Link>
                          <div className="text-xs text-stone-500">{r.member_no}</div>
                        </td>
                        <td className="py-2 pr-3">{r.kind}<div className="text-xs text-stone-500">{r.type} · {r.account_number}</div></td>
                        <td className="py-2 pr-3 text-right tabular-nums font-medium">{money(r.amount)}</td>
                        <td className="py-2">
                          {r.reasons.map((x) => <p key={x.code} className="text-xs text-stone-600"><span className="font-medium">{LABELS[x.code]}:</span> {x.text}</p>)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
