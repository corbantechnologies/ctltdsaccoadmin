"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { HandCoins } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchPayoutRuns } from "@/hooks/payouts/actions";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import { createPayoutRun } from "@/services/savingspayouts";
import { PAYOUT_ACTIONS } from "@/components/payouts/constants";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, Field, Loading, StatusBadge, apiError, inputClass, money, today } from "@/components/accounting/ui";


// Payout runs: pay out a saving type (holiday savings, Christmas savings,
// education savings ...) for every member at once, member by member: pay all,
// pay part, move to another saving type, or keep.
export default function PayoutRuns() {
  const router = useRouter();
  const token = useAxiosAuth();
  const { data: runs, isLoading, refetch } = useFetchPayoutRuns();
  const { data: types } = useFetchSavingsTypes();
  const { data: paymentAccounts } = useFetchPaymentAccounts();
  const payoutTypes = (types || []).filter((t) => t.allow_payouts);
  const [form, setForm] = useState({
    saving_type: "",
    name: "",
    payout_date: today(),
    default_action: "Pay All",
    payment_method: "",
    move_to_saving_type: "",
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const values = { ...form };
      if (!values.payment_method) delete values.payment_method;
      if (!values.move_to_saving_type) delete values.move_to_saving_type;
      const run = await createPayoutRun(values, token);
      toast.success(`Payout run ${run.reference} created with ${run.totals?.lines ?? 0} members.`);
      refetch();
      router.push(`/sacco-admin/payouts/${run.reference}`);
    } catch (err) {
      toast.error(apiError(err, "Could not create the payout run."), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage
      backHref="/sacco-admin/saving-accounts"
      backLabel="Savings"
      title="Savings payouts"
      icon={HandCoins}
      description="Pay out a saving type such as holiday savings for all members at once. For each member choose pay all, pay part, move to another saving type, or keep. Another admin approves the run."
    >
      <Card className="shadow-sm">
        <CardContent className="p-4">
          {!payoutTypes.length ? (
            <p className="text-sm text-stone-600">
              No saving type allows payout runs yet. Open{" "}
              <Link href="/sacco-admin/setup/saving-types" className="underline">Savings Types</Link>, edit the type
              (for example Holiday Savings) and tick &quot;Allow payout runs&quot;.
            </p>
          ) : (
            <form onSubmit={create} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Saving type">
                <select className={inputClass} required value={form.saving_type} onChange={set("saving_type")}>
                  <option value="">Choose...</option>
                  {payoutTypes.map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Name (optional)" hint="For example Holiday payout December 2026.">
                <input className={inputClass} value={form.name} onChange={set("name")} />
              </Field>
              <Field label="Payout date">
                <input className={inputClass} type="date" required value={form.payout_date} onChange={set("payout_date")} />
              </Field>
              <Field label="Default for every member" hint="Change members one by one afterwards, or with a CSV.">
                <select className={inputClass} value={form.default_action} onChange={set("default_action")}>
                  {PAYOUT_ACTIONS.map((a) => (
                    <option key={a.value} value={a.value}>{a.label}: {a.hint.toLowerCase()}</option>
                  ))}
                </select>
              </Field>
              <Field label="Paid from" hint="The bank or cash account the money leaves from.">
                <select className={inputClass} value={form.payment_method} onChange={set("payment_method")}>
                  <option value="">Choose...</option>
                  {(paymentAccounts || []).filter((p) => p.is_active !== false).map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Move to (default)" hint="Used for members set to Move. For a part payout, pick where the rest goes on the member's line.">
                <select className={inputClass} value={form.move_to_saving_type} onChange={set("move_to_saving_type")}>
                  <option value="">None</option>
                  {(types || []).filter((t) => t.name !== form.saving_type).map((t) => (
                    <option key={t.name} value={t.name}>{t.name}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
                <Button type="submit" disabled={busy}>{busy ? "Creating..." : "Create payout run"}</Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <Loading />
          ) : !runs?.length ? (
            <Empty>No payout runs yet.</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Run</TableHead>
                  <TableHead>Saving type</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead className="text-right">Members</TableHead>
                  <TableHead className="text-right">Paid out</TableHead>
                  <TableHead className="text-right">Moved</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {runs.map((r) => (
                  <TableRow key={r.reference}>
                    <TableCell>
                      <Link href={`/sacco-admin/payouts/${r.reference}`} className="font-medium hover:underline">
                        {r.name || r.reference}
                      </Link>
                      <span className="block font-mono text-[11px] text-stone-400">{r.reference}</span>
                    </TableCell>
                    <TableCell>{r.saving_type}</TableCell>
                    <TableCell>{r.payout_date}</TableCell>
                    <TableCell className="text-right">{r.totals?.lines ?? "-"}</TableCell>
                    <TableCell className="text-right">{money(r.totals?.to_pay)}</TableCell>
                    <TableCell className="text-right">{money(r.totals?.to_move)}</TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </SubPage>
  );
}
