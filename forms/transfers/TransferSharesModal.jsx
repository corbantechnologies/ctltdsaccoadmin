"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { createShareTransfer } from "@/services/savingstransfers";
import { apiError, inputClass, Field, money, today } from "@/components/accounting/ui";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/page-dialog";

// Transfer share capital that is kept as a fee type (marked "Transferable" on
// the fee type) to another member. Share capital that is kept as a saving
// type is moved with "Move savings" instead.
export default function TransferSharesModal({ member, isOpen, onClose, onDone }) {
  const token = useAxiosAuth();
  const accounts = (member?.fee_accounts || []).filter((a) => Number(a.amount_paid) > 0);
  const [from, setFrom] = useState("");
  const [toMember, setToMember] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFrom(accounts[0]?.account_number || "");
      setToMember("");
      setAmount("");
      setDate(today());
      setDescription("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await createShareTransfer(
        { from_fee_account: from, to_member_no: toMember.trim(), amount, transaction_date: date, description },
        token
      );
      toast.success(`Transferred ${money(r.amount)} of ${r.fee_type} to ${r.to_member_name}.`);
      onClose();
      onDone?.();
    } catch (err) {
      toast.error(apiError(err, "Could not transfer the shares."), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle>Transfer shares</DialogTitle>
          <DialogDescription>
            Sell or hand over share capital to another member. The SACCO&apos;s share capital total does not change,
            so nothing is posted to the GL.
          </DialogDescription>
        </DialogHeader>
        {!accounts.length ? (
          <p className="text-sm text-stone-500">This member has no paid fee or share accounts.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Field label="Shares account" hint="Only fee types marked Transferable can be transferred.">
              <select className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.account_number} value={a.account_number}>
                    {a.fee_type} {a.account_number} (paid {money(a.amount_paid)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="To member number">
              <input className={inputClass} required value={toMember} onChange={(e) => setToMember(e.target.value)} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount">
                <input className={inputClass} type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
              </Field>
              <Field label="Date">
                <input className={inputClass} type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
              </Field>
            </div>
            <Field label="Note (optional)">
              <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy ? "Transferring..." : "Transfer"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
