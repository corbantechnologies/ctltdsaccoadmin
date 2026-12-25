"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import PageSkeleton from "@/components/general/PageSkeleton";
import StatTiles from "@/components/general/StatTiles";
import { InsightHeader, LoadError, Panel, money } from "@/components/insights/parts";
import { useForecast } from "@/hooks/insights/actions";

export default function ForecastPage() {
  const [months, setMonths] = useState(3);
  const { data, isLoading, error } = useForecast(months);
  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={TrendingUp} title="Cash flow forecast">
        Money expected in and out, from loan schedules and the last 6 months&apos; averages. A guide for
        deciding how much you can lend, not a promise.
      </InsightHeader>
      <div className="flex items-center gap-2 text-sm">
        <span className="text-stone-500">Months ahead</span>
        {[3, 6, 12].map((m) => (
          <button key={m} type="button" onClick={() => setMonths(m)}
            className={`rounded-md border px-2.5 py-1 ${months === m ? "border-stone-800 bg-stone-900 text-white" : "border-stone-300 bg-white text-stone-700"}`}>
            {m}
          </button>
        ))}
      </div>
      {error ? <LoadError error={error} /> : isLoading || !data ? <PageSkeleton /> : (
        <>
          <StatTiles tiles={[
            { label: "Cash now", value: money(data.opening_cash) },
            { label: "Overdue on loans now", value: money(data.overdue_now), tone: data.overdue_now > 0 ? "warn" : "default", hint: "not counted below" },
            { label: `Cash after ${data.months.length} months`, value: money(data.months.at(-1)?.closing_cash),
              tone: (data.months.at(-1)?.closing_cash ?? 0) < 0 ? "bad" : "good" },
          ]} />
          <Panel title="Month by month">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-right text-xs uppercase text-stone-500">
                  <tr><th className="py-2 pr-3 text-left">Month</th><th className="py-2 pr-3">Repayments due</th><th className="py-2 pr-3">Deposits</th>
                    <th className="py-2 pr-3">Fees</th><th className="py-2 pr-3">Loans out</th><th className="py-2 pr-3">Net</th><th className="py-2">Cash at month end</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-right tabular-nums">
                  {data.months.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2 pr-3 text-left">{m.month}</td>
                      <td className="py-2 pr-3">{money(m.repayments_due)}</td>
                      <td className="py-2 pr-3">{money(m.deposits)}</td>
                      <td className="py-2 pr-3">{money(m.fees)}</td>
                      <td className="py-2 pr-3">{money(m.money_out)}</td>
                      <td className={`py-2 pr-3 ${m.net < 0 ? "text-red-600" : "text-emerald-700"}`}>{money(m.net)}</td>
                      <td className={`py-2 font-medium ${m.closing_cash < 0 ? "text-red-600" : ""}`}>{money(m.closing_cash)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="mt-3 list-disc space-y-0.5 pl-5 text-xs text-stone-500">
              {data.assumptions.map((a) => <li key={a}>{a}</li>)}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
