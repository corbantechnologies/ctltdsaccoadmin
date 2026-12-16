"use client";

import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { createSavingsTransfer } from "@/services/savingstransfers";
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

// Move money from one of the member's savings accounts to another of their
// saving types (for example holiday savings into normal savings), or to the
// same saving type of another member. The API posts the GL entry.
export default function MoveSavingsModal({ member, isOpen, onClose, onDone }) {
  const token = useAxiosAuth();
  const { data: types } = useFetchSavingsTypes();
  const accounts = (member?.savings || []).filter((a) => Number(a.balance) > 0);
  const [from, setFrom] = useState("");
  const [mode, setMode] = useState("type");
  const [toType, setToType] = useState("");
  const [toMember, setToMember] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFrom(accounts[0]?.account_number || "");
      setMode("type");
      setToType("");
      setToMember("");
      setAmount("");
      setDate(today());
      setDescription("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const source = accounts.find((a) => a.account_number === from);
  const typeOptions = (types || []).filter((t) => t.is_active !== false && t.name !== source?.account_type);

  const submit = async (e) => {
    e.preventDefault();
    if (!from) return toast.error("Choose the account to move money from.");
    if (mode === "type" && !toType) return toast.error("Choose the saving type to move it to.");
    if (mode === "member" && !toMember.trim()) return toast.error("Enter the member number to move it to.");
    setBusy(true);
    try {
      const values = { from_account: from, amount, transaction_date: date, description };
      if (mode === "type") values.to_saving_type = toType;
      else values.to_member_no = toMember.trim();
      const r = await createSavingsTransfer(values, token);
      toast.success(`Moved ${money(r.amount)} to ${r.to_detail?.account_type} ${r.to_detail?.account_number}.`);
      onClose();
      onDone?.();
    } catch (err) {
      toast.error(apiError(err, "Could not move the savings."), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] sm:max-w-md bg-white">
        <DialogHeader>
          <DialogTitle>Move savings</DialogTitle>
          <DialogDescription>
            Move money to another of {member?.first_name}&apos;s saving types, or to another member&apos;s account of
            the same type. No cash leaves the SACCO.
          </DialogDescription>
        </DialogHeader>
        {!accounts.length ? (
          <p className="text-sm text-stone-500">This member has no savings with a balance.</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <Field label="From">
              <select className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)}>
                {accounts.map((a) => (
                  <option key={a.account_number} value={a.account_number}>
                    {a.account_type} {a.account_number} ({money(a.balance)})
                  </option>
                ))}
              </select>
            </Field>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={mode === "type"} onChange={() => setMode("type")} /> Another saving type
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={mode === "member"} onChange={() => setMode("member")} /> Another member
              </label>
            </div>
            {mode === "type" ? (
              <Field label="To saving type" hint="An account is opened for the member if they don't have one.">
                <select className={inputClass} value={toType} onChange={(e) => setToType(e.target.value)}>
                  <option value="">Choose...</option>
                  {typeOptions.map((t) => (
                    <option key={t.reference || t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </Field>
            ) : (
              <Field label="To member number" hint={`Goes to their ${source?.account_type || ""} account.`}>
                <input className={inputClass} value={toMember} onChange={(e) => setToMember(e.target.value)} />
              </Field>
            )}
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
              <Button type="submit" disabled={busy}>{busy ? "Moving..." : "Move"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
