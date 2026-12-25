"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { Calculator, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import StatTiles from "@/components/general/StatTiles";
import { InsightHeader, Panel, money } from "@/components/insights/parts";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { runSimulator } from "@/services/insights";
import { apiErrorMessage } from "@/lib/apiError";

const year = new Date().getFullYear() - 1;

export default function SimulatorPage() {
  const token = useAxiosAuth();
  const { data: types } = useFetchSavingsTypes();
  const list = Array.isArray(types) ? types : types?.results || [];
  const [lines, setLines] = useState([{ saving_type: "", kind: "Dividend", rate: "" }]);
  const [start, setStart] = useState(`${year}-01-01`);
  const [end, setEnd] = useState(`${year}-12-31`);
  const [tax, setTax] = useState("5");
  const [method, setMethod] = useState("Closing Balance");
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const run = async () => {
    const ready = lines.filter((l) => l.saving_type && l.rate !== "");
    if (!ready.length) return toast.error("Pick a saving type and a rate.");
    setBusy(true);
    try {
      setResult(await runSimulator({ lines: ready, period_start: start, period_end: end, withholding_tax_rate: tax, method }, token));
    } catch (e) {
      toast.error(apiErrorMessage(e, "Couldn't run the simulation."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={Calculator} title="Dividend & interest simulator">
        Try different rates before the AGM. Nothing is saved or posted; when you&apos;re ready, declare it
        under Accounting &gt; Dividends.
      </InsightHeader>
      <Panel title="Rates to try">
        <div className="space-y-3">
          {lines.map((l, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Saving type</Label>
                <select className="h-9 rounded-md border border-stone-300 bg-white px-2 text-sm" value={l.saving_type}
                  onChange={(e) => update(i, { saving_type: e.target.value })}>
                  <option value="">Choose...</option>
                  {list.map((t) => <option key={t.reference} value={t.reference}>{t.name}</option>)}
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Kind</Label>
                <select className="h-9 rounded-md border border-stone-300 bg-white px-2 text-sm" value={l.kind}
                  onChange={(e) => update(i, { kind: e.target.value })}>
                  <option>Dividend</option><option>Interest on Deposits</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Rate % a year</Label>
                <Input className="h-9 w-28" inputMode="decimal" value={l.rate} onChange={(e) => update(i, { rate: e.target.value })} />
              </div>
              {lines.length > 1 && (
                <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}
                  className="mb-2 text-stone-400 hover:text-red-600" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
              )}
            </div>
          ))}
          <button type="button" onClick={() => setLines((ls) => [...ls, { saving_type: "", kind: "Dividend", rate: "" }])}
            className="inline-flex items-center gap-1 text-sm text-stone-600 hover:text-stone-900"><Plus className="h-4 w-4" /> Add another</button>
          <div className="flex flex-wrap items-end gap-3 border-t border-stone-100 pt-3">
            <div className="space-y-1"><Label className="text-xs">Period from</Label><Input type="date" className="h-9 w-40" value={start} onChange={(e) => setStart(e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-xs">to</Label><Input type="date" className="h-9 w-40" value={end} onChange={(e) => setEnd(e.target.value)} /></div>
            <div className="space-y-1"><Label className="text-xs">Withholding tax %</Label><Input className="h-9 w-24" value={tax} onChange={(e) => setTax(e.target.value)} /></div>
            <div className="space-y-1">
              <Label className="text-xs">Balance used</Label>
              <select className="h-9 rounded-md border border-stone-300 bg-white px-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option>Closing Balance</option><option>Monthly Average</option>
              </select>
            </div>
            <Button onClick={run} loading={busy}>Simulate</Button>
          </div>
        </div>
      </Panel>
      {result && (
        <>
          <StatTiles tiles={[
            { label: "Total cost (gross)", value: money(result.totals.gross) },
            { label: "Paid to members (net)", value: money(result.totals.net) },
            { label: "Withholding tax", value: money(result.totals.tax) },
            { label: "Surplus for the period", value: money(result.surplus) },
            { label: "Retained earnings", value: money(result.retained_earnings) },
            { label: "Left after", value: money(result.left_after), tone: result.affordable ? "good" : "bad" },
          ]} />
          {!result.affordable && (
            <p className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              These rates cost more than the period&apos;s surplus plus retained earnings.
            </p>
          )}
          <Panel title="By saving type">
            <table className="w-full text-sm">
              <thead className="text-right text-xs uppercase text-stone-500">
                <tr><th className="py-2 pr-3 text-left">Saving type</th><th className="py-2 pr-3">Rate</th><th className="py-2 pr-3">Members</th>
                  <th className="py-2 pr-3">Qualifying balance</th><th className="py-2 pr-3">Gross</th><th className="py-2 pr-3">Tax</th><th className="py-2">Net</th></tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-right tabular-nums">
                {result.lines.map((l) => (
                  <tr key={l.saving_type + l.kind}>
                    <td className="py-2 pr-3 text-left">{l.saving_type}<div className="text-xs text-stone-500">{l.kind}</div></td>
                    <td className="py-2 pr-3">{l.rate}%</td><td className="py-2 pr-3">{l.members}</td>
                    <td className="py-2 pr-3">{money(l.qualifying_balance)}</td><td className="py-2 pr-3">{money(l.gross)}</td>
                    <td className="py-2 pr-3">{money(l.tax)}</td><td className="py-2">{money(l.net)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {result.period.fraction_of_year < 1 && (
              <p className="mt-2 text-xs text-stone-500">The period is shorter than a year, so rates are applied pro rata.</p>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
