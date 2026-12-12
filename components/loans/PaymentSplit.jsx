"use client";

import { formatCurrency } from "@/lib/utils";

// How each loan payment was split (principal, interest, fee, insurance,
// penalty, overpayment). The API stores it on the payment as `allocation`.

const PARTS = [
  ["principal", "Principal", "text-green-700"],
  ["interest", "Interest", "text-indigo-700"],
  ["fee", "Fee", "text-stone-700"],
  ["insurance", "Insurance", "text-sky-700"],
  ["penalty", "Penalty", "text-red-700"],
  ["overpayment", "Overpaid", "text-amber-700"],
];

const num = (v) => Number(v || 0);

export function PaymentSplit({ allocation }) {
  if (!allocation) return <span className="text-xs text-stone-400">—</span>;
  const parts = PARTS.filter(([k]) => num(allocation[k]) !== 0);
  if (!parts.length) return <span className="text-xs text-stone-400">—</span>;
  return (
    <div className="flex flex-col gap-0.5 text-[11px] leading-tight">
      {parts.map(([k, label, color]) => (
        <span key={k} className="whitespace-nowrap">
          <span className="text-stone-500">{label}</span>{" "}
          <span className={`font-medium tabular-nums ${color}`}>{formatCurrency(allocation[k])}</span>
        </span>
      ))}
    </div>
  );
}

const counts = (p) =>
  p?.allocation &&
  p.transaction_status !== "Reversed" &&
  p.transaction_status !== "Failed" &&
  p.repayment_type !== "Mpesa STK Push";

// Totals across the loan's payments, for admins checking where the money went.
export function PaymentSplitTotals({ payments = [] }) {
  const used = payments.filter(counts);
  if (!used.length) return null;
  const totals = Object.fromEntries(PARTS.map(([k]) => [k, used.reduce((s, p) => s + num(p.allocation[k]), 0)]));
  const shown = PARTS.filter(([k]) => totals[k] !== 0);
  const missing = payments.filter((p) => !p.allocation && p.transaction_status === "Completed" && p.repayment_type !== "Mpesa STK Push").length;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-stone-200 bg-stone-50/60 px-4 py-2.5 text-xs">
      <span className="font-medium text-stone-700">Paid so far:</span>
      {shown.map(([k, label, color]) => (
        <span key={k}>
          <span className="text-stone-500">{label}</span>{" "}
          <span className={`font-semibold tabular-nums ${color}`}>{formatCurrency(totals[k])}</span>
        </span>
      ))}
      {missing > 0 && (
        <span className="text-stone-400">
          ({missing} older {missing === 1 ? "payment has" : "payments have"} no split recorded)
        </span>
      )}
    </div>
  );
}
