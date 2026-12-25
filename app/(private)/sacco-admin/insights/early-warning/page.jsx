"use client";

import Link from "next/link";
import { BellRing } from "lucide-react";
import PageSkeleton from "@/components/general/PageSkeleton";
import StatTiles from "@/components/general/StatTiles";
import { Empty, InsightHeader, LoadError, Panel, Pill, money } from "@/components/insights/parts";
import { useEarlyWarning } from "@/hooks/insights/actions";

export default function EarlyWarningPage() {
  const { data, isLoading, error } = useEarlyWarning(30);
  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={BellRing} title="Arrears early warning">
        Loans that aren&apos;t overdue yet but show warning signs: no repayment for a while, a short last
        repayment, or savings that stopped. Call these members before the next instalment. Loans already in
        arrears are on the Debtors List.
      </InsightHeader>
      {error ? <LoadError error={error} /> : isLoading || !data ? <PageSkeleton /> : (
        <>
          <StatTiles tiles={[
            { label: "Call first", value: data.counts.high, tone: data.counts.high ? "bad" : "good" },
            { label: "Watch", value: data.counts.watch, tone: data.counts.watch ? "warn" : "default" },
          ]} />
          <Panel title="Loans to follow up">
            {data.items.length === 0 ? <Empty>No warning signs on current loans.</Empty> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-stone-500">
                    <tr><th className="py-2 pr-3">Member</th><th className="py-2 pr-3">Loan</th><th className="py-2 pr-3 text-right">Owed</th>
                      <th className="py-2 pr-3">Next due</th><th className="py-2 pr-3">Signs</th><th className="py-2">Level</th></tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {data.items.map((r) => (
                      <tr key={r.account_number} className="align-top">
                        <td className="py-2 pr-3">
                          <Link href={`/sacco-admin/members/${r.member_no}`} className="font-medium text-stone-800 hover:underline">{r.member_name}</Link>
                          <div className="text-xs text-stone-500">{r.member_no}{r.phone ? ` · ${r.phone}` : ""}</div>
                        </td>
                        <td className="py-2 pr-3">
                          <Link href={`/sacco-admin/members/${r.member_no}/${r.loan_reference}`} className="hover:underline">{r.account_number}</Link>
                          <div className="text-xs text-stone-500">{r.product}</div>
                        </td>
                        <td className="py-2 pr-3 text-right tabular-nums">{money(r.outstanding)}</td>
                        <td className="py-2 pr-3 whitespace-nowrap">{r.next_due_date || "—"}<div className="text-xs text-stone-500">{money(r.next_instalment)}</div></td>
                        <td className="py-2 pr-3">{r.signals.map((s) => <p key={s} className="text-xs text-stone-600">{s}</p>)}</td>
                        <td className="py-2"><Pill value={r.level}>{r.level === "high" ? "Call first" : "Watch"}</Pill></td>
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
