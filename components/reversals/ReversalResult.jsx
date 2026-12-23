"use client";

// The answer from a bulk reversal, an upload undo or a selective reset
// (reversals/bulk.py in the API): what was (or would be) reversed, and any
// item that stops the whole run.
const money = (v) =>
  `KES ${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function ReversalResult({ result }) {
  if (!result) return null;
  const problems = result.problems || [];
  const rows = result.results || [];
  const tone = result.applied
    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
    : problems.length
      ? "border-red-200 bg-red-50 text-red-800"
      : "border-amber-200 bg-amber-50 text-amber-800";
  return (
    <div className="space-y-3">
      <div className={`rounded-md border px-3 py-2 text-sm ${tone}`}>
        {result.detail}
        {rows.length > 0 && (
          <span className="ml-1 font-medium">
            {result.count} item(s), {money(result.total_amount)}.
          </span>
        )}
      </div>
      {result.summary && Object.keys(result.summary).length > 0 && (
        <p className="text-sm text-stone-600">
          {Object.entries(result.summary)
            .map(([label, s]) => `${label}: ${s.count} (${money(s.amount)})`)
            .join(" · ")}
        </p>
      )}
      {problems.length > 0 && (
        <div className="border border-red-200 rounded-md bg-white overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-red-50 text-left text-xs uppercase text-red-700">
              <tr>
                <th className="px-3 py-2">Reference</th>
                <th className="px-3 py-2">Member</th>
                <th className="px-3 py-2 text-right">Amount</th>
                <th className="px-3 py-2">Why it can't be reversed</th>
              </tr>
            </thead>
            <tbody>
              {problems.map((p, i) => (
                <tr key={`${p.reference}-${i}`} className="border-t align-top">
                  <td className="px-3 py-2 font-mono text-xs">{p.reference}</td>
                  <td className="px-3 py-2">{p.member_no ? `${p.member_no} ${p.member_name || ""}` : "-"}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{p.amount ? money(p.amount) : "-"}</td>
                  <td className="px-3 py-2 text-red-700">{p.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-stone-600">
            {result.applied ? "Reversed" : "Would be reversed"} ({rows.length})
          </summary>
          <div className="mt-2 border rounded-md bg-white overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-left text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Type</th>
                  <th className="px-3 py-2">Member</th>
                  <th className="px-3 py-2">Account</th>
                  <th className="px-3 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={`${r.reference}-${i}`} className="border-t">
                    <td className="px-3 py-1.5 whitespace-nowrap">{r.date}</td>
                    <td className="px-3 py-1.5">{r.type_label}{r.account_type ? ` · ${r.account_type}` : ""}</td>
                    <td className="px-3 py-1.5">{r.member_no} {r.member_name}</td>
                    <td className="px-3 py-1.5 font-mono text-xs">{r.account}</td>
                    <td className="px-3 py-1.5 text-right tabular-nums">{money(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
