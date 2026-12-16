"use client";

import React from "react";
import { money } from "@/components/accounting/ui";

// Read-only view of an exit settlement (from the API's settlement()).
export default function SettlementView({ settlement: s, sharesEditor }) {
  if (!s) return null;
  const t = s.totals || {};
  return (
    <div className="space-y-3">
      {s.blockers?.length > 0 && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <p className="font-semibold">Before this exit can go ahead</p>
          <ul className="ml-4 list-disc">
            {s.blockers.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </div>
      )}
      {s.warnings?.length > 0 && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <ul className="ml-4 list-disc">
            {s.warnings.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-stone-200 pb-3 text-sm">
        <Stat label="Refundable savings" value={money(t.refundable_savings)} />
        <Stat label="Loans owed" value={money(t.loans_owed)} />
        <Stat label="Offset from savings" value={money(t.offset)} />
        <Stat label="Net payout" value={money(t.net_payable)} strong />
        {Number(t.loan_shortfall) > 0 && <Stat label="Loan shortfall" value={money(t.loan_shortfall)} warn />}
        {Number(t.fees_owed) > 0 && <Stat label={`Unpaid fees${Number(t.fees_deducted) ? " (deducted)" : ""}`} value={money(t.fees_owed)} />}
        {Number(t.fee_refunds) > 0 && <Stat label="Fees refunded" value={money(t.fee_refunds)} />}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Section title="Savings paid out (after loans)" rows={s.savings} cols={[["type", "Type"], ["account_number", "Account"], ["balance", "Balance", true]]} />
        <Section title="Loans" rows={s.loans} cols={[["product", "Product"], ["account_number", "Account"], ["owed", "Owed", true]]} />
        {sharesEditor || (
          <Section
            title="Share capital"
            rows={s.shares}
            cols={[["type", "Type"], ["account_number", "Account"], ["balance", "Amount", true], ["action", "Action"], ["to_member_no", "To"]]}
          />
        )}
        {s.fees_owed?.length > 0 && <Section title="Unpaid fees" rows={s.fees_owed} cols={[["type", "Type"], ["account_number", "Account"], ["amount", "Owed", true]]} />}
        {s.fee_refunds?.length > 0 && <Section title="Fees refunded" rows={s.fee_refunds} cols={[["type", "Type"], ["account_number", "Account"], ["amount", "Amount", true]]} />}
        {s.guarantees_given?.length > 0 && (
          <Section title="Guarantees on other members' loans" rows={s.guarantees_given} cols={[["borrower_name", "Borrower"], ["borrower", "No."], ["amount", "Guaranteed", true]]} />
        )}
        {s.beneficiary_split?.length > 0 && (
          <Section title="Beneficiaries' shares" rows={s.beneficiary_split} cols={[["name", "Name"], ["relationship", "Relationship"], ["percentage", "%"], ["amount", "Amount", true]]} />
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, strong, warn }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-stone-500">{label}</span>
      <span className={`tabular-nums ${strong ? "font-bold" : "font-semibold"} ${warn ? "text-amber-700" : ""}`}>{value}</span>
    </div>
  );
}

export function Section({ title, rows = [], cols }) {
  return (
    <div className="rounded border bg-white">
      <p className="border-b px-3 py-2 text-sm font-semibold text-stone-800">{title}</p>
      {!rows?.length ? (
        <p className="px-3 py-2 text-xs text-stone-500">None.</p>
      ) : (
        <table className="w-full text-xs">
          <thead>
            <tr className="text-stone-500">
              {cols.map(([k, label, num]) => (
                <th key={k} className={`px-3 py-1.5 font-medium ${num ? "text-right" : "text-left"}`}>{label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t">
                {cols.map(([k, , num]) => (
                  <td key={k} className={`px-3 py-1.5 ${num ? "text-right font-mono" : ""}`}>
                    {num ? money(r[k]) : r[k] || "-"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
