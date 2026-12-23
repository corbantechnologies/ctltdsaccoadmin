"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Loader2, Search, Undo2 } from "lucide-react";
import { confirmToast } from "@/lib/confirm-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import ReversalResult from "@/components/reversals/ReversalResult";
import StatTiles from "@/components/general/StatTiles";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { useFetchFeeTypes } from "@/hooks/feetypes/actions";
import { useFetchLoanProducts } from "@/hooks/loanproducts/actions";
import { apiErrorMessage } from "@/lib/apiError";
import { bulkReverse, getReversalCandidates } from "@/services/reversals";

const TYPES = [
  { value: "savings_deposit", label: "Savings deposits", typeLabel: "Saving type" },
  { value: "fee_payment", label: "Fee payments", typeLabel: "Fee type" },
  { value: "loan_payment", label: "Loan repayments", typeLabel: "Loan product" },
];

const money = (v) =>
  `KES ${Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const names = (data) => (data?.results || data || []).map((t) => t.name).filter(Boolean);

// Reverse many transactions at once. Every one goes through the normal
// reversal (GL contra-entries, nothing deleted). Check first, then reverse;
// if any one can't be reversed, nothing changes.
function BulkReversals() {
  const token = useAxiosAuth();
  const { data: savingTypes } = useFetchSavingsTypes();
  const { data: feeTypes } = useFetchFeeTypes();
  const { data: products } = useFetchLoanProducts();

  const searchParams = useSearchParams();
  const [type, setType] = useState("savings_deposit");
  // Opened from the Deposits, Fee Payments or Loans actions menu.
  useEffect(() => {
    const wanted = searchParams.get("type");
    if (TYPES.some((t) => t.value === wanted)) setType(wanted);
  }, [searchParams]);
  const [filters, setFilters] = useState({ date_from: "", date_to: "", account_type: "", search: "" });
  const [list, setList] = useState(null);
  const [selected, setSelected] = useState({});
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");
  const [originalDates, setOriginalDates] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const typeOptions = { savings_deposit: names(savingTypes), fee_payment: names(feeTypes), loan_payment: names(products) }[type];
  const rows = list?.results || [];
  const chosen = useMemo(() => rows.filter((r) => selected[r.reference]), [rows, selected]);
  const chosenTotal = chosen.reduce((s, r) => s + Number(r.amount || 0), 0);
  const allChosen = rows.length > 0 && chosen.length === rows.length;

  const find = async () => {
    setLoading(true);
    setResult(null);
    setSelected({});
    try {
      const params = Object.fromEntries(Object.entries({ type, ...filters }).filter(([, v]) => v));
      setList(await getReversalCandidates(token, params));
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not load transactions."));
    } finally {
      setLoading(false);
    }
  };

  const [busyLabel, setBusyLabel] = useState("");

  const send = (dryRun) =>
    bulkReverse(
      {
        items: chosen.map((r) => ({ type: r.type, reference: r.reference })),
        reason,
        dry_run: dryRun,
        use_original_dates: originalDates,
      },
      token
    );

  // Check only (dry run), or Reverse: checks first, asks, then reverses.
  const run = async (dryRun) => {
    if (!chosen.length) return toast.error("Tick the transactions to reverse.");
    if (!reason.trim()) return toast.error("Give a reason.");
    setBusy(true);
    try {
      setBusyLabel(`Checking ${chosen.length}...`);
      const check = await send(true);
      setResult(check);
      if (dryRun || check.problems?.length) {
        if (check.problems?.length) toast.error("Some transactions can't be reversed. See the list below.");
        return;
      }
      setBusy(false);
      const ok = await confirmToast(
        `Reverse ${check.count} transaction(s) totalling ${money(check.total_amount)}? Each gets a reversal entry in the GL.`,
        { title: "Reverse now?", confirmLabel: "Yes, reverse", danger: true }
      );
      if (!ok) return;
      setBusy(true);
      setBusyLabel(`Reversing ${check.count}...`);
      const data = await send(false);
      setResult(data);
      if (data.applied) {
        toast.success(data.detail);
        await find();
        setResult(data);
      } else {
        toast.error(data.detail || "Nothing was reversed.");
      }
    } catch (e) {
      toast.error(apiErrorMessage(e, "Could not reverse."));
    } finally {
      setBusy(false);
      setBusyLabel("");
    }
  };

  const setFilter = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));
  const typeMeta = TYPES.find((t) => t.value === type);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-stone-900">Bulk Reversals</h1>
        <p className="text-sm text-stone-500">
          Reverse many deposits, fee payments or loan repayments at once. Each one is reversed the normal way: the GL
          gets a reversal entry and the record stays in the history, marked Reversed. To take back a whole upload, open
          it under Upload History and use Undo this upload.
        </p>
      </div>

      <div className="flex flex-wrap gap-1 border-b border-stone-200">
        {TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => { setType(t.value); setList(null); setResult(null); setFilters((f) => ({ ...f, account_type: "" })); }}
            className={`px-3 py-2 text-sm -mb-px border-b-2 ${type === t.value ? "border-[var(--primary)] text-stone-900 font-medium" : "border-transparent text-stone-500 hover:text-stone-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 items-end">
        <div className="space-y-1">
          <Label htmlFor="date_from">From</Label>
          <Input id="date_from" type="date" value={filters.date_from} onChange={setFilter("date_from")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="date_to">To</Label>
          <Input id="date_to" type="date" value={filters.date_to} onChange={setFilter("date_to")} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="account_type">{typeMeta.typeLabel}</Label>
          <select id="account_type" value={filters.account_type} onChange={setFilter("account_type")}
            className="h-9 w-full rounded-md border border-stone-300 bg-white px-2 text-sm">
            <option value="">All</option>
            {typeOptions.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="search">Member or reference</Label>
          <Input id="search" value={filters.search} onChange={setFilter("search")} placeholder="Member no., name, ref" />
        </div>
        <Button size="sm" onClick={find} disabled={loading}>
          <Search className="h-4 w-4 mr-2" /> {loading ? "Finding..." : "Find transactions"}
        </Button>
      </div>

      {list && (
        <>
          <StatTiles
            tiles={[
              { label: "Found", value: list.count },
              list.count > list.shown && { label: "Showing", value: list.shown, hint: "narrow the filters to see the rest", tone: "warn" },
              { label: "Ticked", value: chosen.length, tone: chosen.length ? "accent" : "default" },
              { label: "Ticked total", value: money(chosenTotal) },
            ]}
          />
          {rows.length === 0 ? (
            <p className="text-sm text-stone-500">No completed transactions match these filters.</p>
          ) : (
            <div className="border rounded-md bg-white overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-left text-xs uppercase text-stone-500">
                  <tr>
                    <th className="px-3 py-2 w-8">
                      <Checkbox
                        checked={allChosen}
                        onCheckedChange={(v) => setSelected(v ? Object.fromEntries(rows.map((r) => [r.reference, true])) : {})}
                        aria-label="Tick all"
                      />
                    </th>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Member</th>
                    <th className="px-3 py-2">Account</th>
                    <th className="px-3 py-2">{typeMeta.typeLabel}</th>
                    <th className="px-3 py-2">Reference</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.reference} className="border-t hover:bg-stone-50">
                      <td className="px-3 py-1.5">
                        <Checkbox
                          checked={!!selected[r.reference]}
                          onCheckedChange={(v) => setSelected((s) => ({ ...s, [r.reference]: !!v }))}
                          aria-label={`Tick ${r.reference}`}
                        />
                      </td>
                      <td className="px-3 py-1.5 whitespace-nowrap">{r.date}</td>
                      <td className="px-3 py-1.5">{r.member_no} {r.member_name}</td>
                      <td className="px-3 py-1.5 font-mono text-xs">{r.account}</td>
                      <td className="px-3 py-1.5">{r.account_type}{r.detail ? ` · ${r.detail}` : ""}</td>
                      <td className="px-3 py-1.5 font-mono text-xs">{r.reference}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums">{money(r.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {rows.length > 0 && (
            <div className="space-y-3 border-t border-stone-200 pt-4">
              <div className="space-y-1">
                <Label htmlFor="reason">Reason</Label>
                <Textarea id="reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Deposits loaded from the wrong column" />
              </div>
              <label className="flex items-start gap-2 text-sm">
                <Checkbox checked={originalDates} onCheckedChange={(v) => setOriginalDates(!!v)} className="mt-0.5" />
                <span>
                  Date the reversals on the original transaction dates
                  <span className="block text-xs text-stone-500">
                    Use this to clear a mistake so that reports for that period read as if it never happened. Leave it
                    unticked to date the reversals today.
                  </span>
                </span>
              </label>
              <ReversalResult result={result} />
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="destructive" onClick={() => run(false)} disabled={busy || !chosen.length}>
                  {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Undo2 className="h-4 w-4 mr-2" />}
                  {busy ? busyLabel : `Reverse ${chosen.length} transaction(s)`}
                </Button>
                <Button size="sm" variant="outline" onClick={() => run(true)} disabled={busy || !chosen.length}>
                  Check only
                </Button>
              </div>
              <p className="text-xs text-stone-500">
                Reverse checks every ticked transaction first and asks before changing anything. If any one can&apos;t be
                reversed, nothing is.
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function BulkReversalsPage() {
  // useSearchParams needs a Suspense boundary for the static build.
  return (
    <Suspense fallback={null}>
      <BulkReversals />
    </Suspense>
  );
}
