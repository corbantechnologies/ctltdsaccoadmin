"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { CalendarPlus, Loader2, Undo2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { confirmToast } from "@/lib/confirm-toast";
import { formatCurrency } from "@/lib/utils";
import { chargeFeeTypeMonth, getFeeTypeCharges } from "@/services/feetypes";

// Charge a monthly fee for one month. Each member is charged once per
// month, however many times this is pressed. No messages are sent.

const thisMonth = () => new Date().toISOString().slice(0, 7);
const monthLabel = (m) =>
  m ? new Date(`${m}-01T00:00:00`).toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : "";
const why = (err) => err?.response?.data?.detail || "Something went wrong. Please try again.";

export default function ChargeMonthDialog({ feeType, onClose, onDone }) {
  const token = useAxiosAuth();
  const [month, setMonth] = useState(thisMonth());
  const [amount, setAmount] = useState("");
  const [months, setMonths] = useState([]);
  const [busy, setBusy] = useState("");

  const load = async () => {
    if (!feeType) return;
    try {
      setMonths((await getFeeTypeCharges(feeType.reference, token)).months || []);
    } catch {
      setMonths([]);
    }
  };

  useEffect(() => {
    if (feeType) {
      setMonth(thisMonth());
      setAmount("");
      load();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feeType?.reference]);

  if (!feeType) return null;
  const each = amount || feeType.amount;

  const charge = async () => {
    if (!(await confirmToast(`Charge ${formatCurrency(each)} ${feeType.name} for ${monthLabel(month)} to every active member?`, { confirmLabel: "Charge month" }))) return;
    setBusy("charge");
    try {
      const r = await chargeFeeTypeMonth(feeType.reference, { month, amount: amount || undefined }, token);
      toast.success(
        r.charged
          ? `Charged ${r.charged} member${r.charged === 1 ? "" : "s"} for ${monthLabel(r.month)}.`
          : `Everyone was already charged for ${monthLabel(r.month)}.`
      );
      await load();
      onDone?.();
    } catch (err) {
      toast.error(why(err));
    } finally {
      setBusy("");
    }
  };

  const undo = async (m) => {
    if (!(await confirmToast(`Take ${monthLabel(m)} charges back off every member's ${feeType.name}? Payments already made stay.`, { confirmLabel: "Undo month", danger: true }))) return;
    setBusy(m);
    try {
      const r = await chargeFeeTypeMonth(feeType.reference, { month: m, undo: true }, token);
      toast.success(`Removed ${r.removed} charge${r.removed === 1 ? "" : "s"} for ${monthLabel(r.month)}.`);
      await load();
      onDone?.();
    } catch (err) {
      toast.error(why(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <Dialog open={!!feeType} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Charge a month: {feeType.name}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-stone-600">
          Adds one month&apos;s fee to what each active member owes. A member is never charged twice for the same
          month. Nothing is posted to the ledger until members pay, and no messages are sent.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs text-stone-600">
            Month
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)}
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
          </label>
          <label className="space-y-1 text-xs text-stone-600">
            Amount per member
            <input type="number" min="0" step="0.01" value={amount} placeholder={String(feeType.amount)}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full rounded-md border border-stone-300 px-3 py-2 text-sm" />
          </label>
        </div>
        <Button onClick={charge} disabled={!month || !!busy} className="w-full">
          {busy === "charge" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CalendarPlus className="mr-2 h-4 w-4" />}
          Charge {monthLabel(month)}
        </Button>

        <div className="mt-2">
          <p className="mb-1 text-xs font-medium uppercase tracking-wide text-stone-400">Months charged</p>
          {months.length === 0 ? (
            <p className="text-sm text-stone-500">None yet.</p>
          ) : (
            <ul className="divide-y divide-stone-100 rounded-md border border-stone-200">
              {months.map((m) => (
                <li key={m.month} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <span className="flex-1 font-medium text-stone-800">{monthLabel(m.month)}</span>
                  <span className="text-xs text-stone-500">{m.accounts} members</span>
                  <span className="font-mono text-xs text-stone-700">{formatCurrency(m.total)}</span>
                  <Button variant="ghost" size="sm" className="h-7 px-2 text-stone-500" disabled={!!busy} onClick={() => undo(m.month)} title="Undo this month">
                    {busy === m.month ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Undo2 className="h-3.5 w-3.5" />}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
