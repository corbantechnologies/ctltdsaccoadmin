"use client";

import { useState } from "react";
import toast from "react-hot-toast";
import { HeartPulse } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PageSkeleton from "@/components/general/PageSkeleton";
import StatTiles from "@/components/general/StatTiles";
import { Empty, InsightHeader, LoadError, Panel, Pill, money } from "@/components/insights/parts";
import { useHealth } from "@/hooks/insights/actions";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { getHealth } from "@/services/insights";
import { apiErrorMessage } from "@/lib/apiError";

// "Is everything in?" Type the group's own figures next to the system's and
// see the differences, plus the ledger checks and data gaps.
export default function HealthPage() {
  const token = useAxiosAuth();
  const { data: initial, isLoading, error } = useHealth();
  const [data, setData] = useState(null);
  const [expected, setExpected] = useState({});
  const [busy, setBusy] = useState(false);
  const report = data || initial;

  if (error && !report) return <LoadError error={error} />;
  if (isLoading || !report) return <PageSkeleton />;

  const setFigure = (key, value) => setExpected((e) => ({ ...e, [key]: value }));
  const compare = async () => {
    const payload = { savings: {}, fees: {} };
    for (const [key, value] of Object.entries(expected)) {
      if (value === "" || value == null) continue;
      const n = Number(String(value).replace(/,/g, ""));
      if (Number.isNaN(n)) continue;
      if (key === "members") payload.members = n;
      else if (key === "loans_principal") payload.loans_principal = n;
      else if (key.startsWith("savings:")) payload.savings[key.slice(8)] = n;
      else if (key.startsWith("fees:")) payload.fees[key.slice(5)] = n;
    }
    setBusy(true);
    try {
      setData(await getHealth(payload, token));
    } catch (e) {
      toast.error(apiErrorMessage(e, "Couldn't compare the figures."));
    } finally {
      setBusy(false);
    }
  };

  const s = report.summary;
  const gaps = report.gaps;
  return (
    <div className="w-full space-y-5">
      <InsightHeader icon={HeartPulse} title="Onboarding health check">
        Type the figures from your old system or audited accounts next to what is in the platform, then compare.
        Use it before closing setup mode, or after any big upload.
      </InsightHeader>
      <StatTiles tiles={[
        { label: "Problems", value: s.problems, tone: s.problems ? "bad" : "good" },
        { label: "Members", value: s.members, hint: `${s.active_members} active` },
        { label: "Open loans", value: s.loans },
        { label: "Owed on loans", value: money(s.loans_outstanding) },
      ]} />

      <Panel title="Your figures vs the platform" right={<Button size="sm" onClick={compare} loading={busy}>Compare</Button>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-stone-500">
              <tr><th className="py-2 pr-3">Item</th><th className="py-2 pr-3">Your records</th>
                <th className="py-2 pr-3 text-right">In the platform</th><th className="py-2 pr-3 text-right">Difference</th><th className="py-2">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {report.figures.map((r) => (
                <tr key={r.key}>
                  <td className="py-2 pr-3 text-stone-800">{r.label}</td>
                  <td className="py-2 pr-3">
                    <Input className="h-8 w-40" inputMode="decimal" placeholder="Optional"
                      value={expected[r.key] ?? ""} onChange={(e) => setFigure(r.key, e.target.value)} />
                  </td>
                  <td className="py-2 pr-3 text-right tabular-nums">{r.key === "members" ? r.actual : money(r.actual)}</td>
                  <td className={`py-2 pr-3 text-right tabular-nums ${r.difference ? "text-red-600" : ""}`}>
                    {r.difference == null ? "" : r.key === "members" ? r.difference : money(r.difference)}
                  </td>
                  <td className="py-2"><Pill value={r.status}>{r.status === "info" ? "Not compared" : r.status === "pass" ? "Agrees" : "Differs"}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      {report.ledger.length > 0 && (
        <Panel title="Ledger checks">
          <ul className="divide-y divide-stone-100">
            {report.ledger.map((c) => (
              <li key={c.key} className="flex items-start gap-3 py-2">
                <Pill value={c.status} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-800">{c.title}</p>
                  <p className="text-xs text-stone-500">{c.summary}</p>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      )}

      <Panel title="Data gaps">
        <div className="space-y-4 text-sm">
          <div>
            <p className="font-medium text-stone-800">Possible duplicate members ({gaps.possible_duplicates.length})</p>
            {gaps.possible_duplicates.length === 0 ? <p className="text-stone-500">None found.</p> : (
              <ul className="mt-1 space-y-1">
                {gaps.possible_duplicates.map((g, i) => (
                  <li key={i} className="text-stone-600">{g.map((m) => `${m.name} (${m.member_no})`).join("  ·  ")}</li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-medium text-stone-800">Defaulted loans with no repayment recorded ({gaps.defaulted_without_repayments.length})</p>
            <p className="text-xs text-stone-500">Usually repayments that haven&apos;t been entered yet, not real defaults.</p>
            {gaps.defaulted_without_repayments.length > 0 && (
              <ul className="mt-1 space-y-1">
                {gaps.defaulted_without_repayments.slice(0, 30).map((l) => (
                  <li key={l.account_number} className="text-stone-600">
                    {l.name} ({l.member_no}) · {l.account_number} · {money(l.outstanding)} · {l.days_in_arrears} days
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <p className="font-medium text-stone-800">Members with no email or phone ({gaps.members_without_contacts_count})</p>
            {gaps.members_without_contacts_count === 0 ? <p className="text-stone-500">Every member can be reached.</p> : (
              <p className="text-stone-600">
                {gaps.members_without_contacts.slice(0, 40).map((m) => `${m.name} (${m.member_no})`).join(", ")}
                {gaps.members_without_contacts_count > 40 ? " ..." : ""}
              </p>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}
