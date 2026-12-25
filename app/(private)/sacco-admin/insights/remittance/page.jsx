"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import StatTiles from "@/components/general/StatTiles";
import { Empty, InsightHeader, Panel, Pill, money } from "@/components/insights/parts";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { reconcileRemittance } from "@/services/insights";
import { apiErrorMessage } from "@/lib/apiError";

const LABEL = { matched: "Matched", short: "Short", over: "Over", missing: "Missing", unexpected: "Not expected" };
const thisMonth = new Date().toISOString().slice(0, 7);

export default function RemittancePage() {
  const token = useAxiosAuth();
  const [file, setFile] = useState(null);
  const [month, setMonth] = useState(thisMonth);
  const [filter, setFilter] = useState("problems");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!file) return toast.error("Choose the payer's file.");
    setBusy(true);
    try {
      setResult(await reconcileRemittance(file, month, token));
    } catch (e) {
      toast.error(apiErrorMessage(e, "Couldn't read the file."));
    } finally {
      setBusy(false);
    }
  };
  const rows = (result?.rows || []).filter((r) => filter === "all" || r.status !== "matched");

  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={FileCheck2} title="Remittance check">
        For loans repaid through an employer or another payer (checkoff or salary products). Upload what the
        payer actually sent for the month, in their own layout: any file with a member column (member no,
        payroll no or name) and an amount column. It is compared with what was due. Nothing is recorded; record
        the repayments on the Checkoff page.
      </InsightHeader>
      <Panel title="Payer's file">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1"><Label className="text-xs">Month</Label>
            <Input type="month" className="h-9 w-44" value={month} onChange={(e) => setMonth(e.target.value)} /></div>
          <div className="space-y-1"><Label className="text-xs">File (CSV or Excel)</Label>
            <Input type="file" accept=".csv,.xlsx,.xls" className="h-9 w-72" onChange={(e) => setFile(e.target.files?.[0] || null)} /></div>
          <Button onClick={run} loading={busy}>Compare</Button>
        </div>
      </Panel>
      {result && (
        <>
          <StatTiles tiles={[
            { label: "Due", value: money(result.totals.due) },
            { label: "Received", value: money(result.totals.received) },
            ...Object.entries(LABEL).map(([k, label]) => result.summary[k] ? { label, value: result.summary[k],
              tone: k === "matched" ? "good" : k === "missing" ? "bad" : "warn" } : null),
          ]} />
          <p className="text-xs text-stone-500">
            Columns used: {Object.entries(result.columns).filter(([, v]) => v).map(([k, v]) => `${v} (${k.replace("_", " ")})`).join(", ")}
          </p>
          <Panel title="By member" right={
            <select className="h-8 rounded-md border border-stone-300 bg-white px-2 text-sm" value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="problems">Only differences</option><option value="all">Everyone</option>
            </select>}>
            {rows.length === 0 ? <Empty>Every member matches.</Empty> : (
              <table className="w-full text-sm">
                <thead className="text-xs uppercase text-stone-500">
                  <tr><th className="py-2 pr-3 text-left">Member</th><th className="py-2 pr-3 text-right">Due</th>
                    <th className="py-2 pr-3 text-right">Received</th><th className="py-2 pr-3 text-right">Difference</th><th className="py-2 text-left">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {rows.map((r, i) => (
                    <tr key={`${r.member_no}-${i}`}>
                      <td className="py-2 pr-3">{r.name}<div className="text-xs text-stone-500">{r.member_no}{r.note ? ` · ${r.note}` : ""}</div></td>
                      <td className="py-2 pr-3 text-right tabular-nums">{money(r.due)}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{money(r.received)}</td>
                      <td className={`py-2 pr-3 text-right tabular-nums ${r.difference < 0 ? "text-red-600" : r.difference > 0 ? "text-sky-700" : ""}`}>{money(r.difference)}</td>
                      <td className="py-2"><Pill value={r.status}>{LABEL[r.status]}</Pill></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
