"use client";

import { UPLOAD_ACCEPT } from "@/lib/uploadFiles";
import React, { useRef, useState } from "react";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { Download, HandCoins, Upload } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchPayoutRun } from "@/hooks/payouts/actions";
import { useFetchSavingsTypes } from "@/hooks/savingtypes/actions";
import {
  downloadPayoutCsv,
  payoutRunAction,
  updatePayoutLine,
  uploadPayoutCsv,
} from "@/services/savingspayouts";
import { confirmToast } from "@/lib/confirm-toast";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, Loading, StatusBadge, apiError, money } from "@/components/accounting/ui";
import { PAYOUT_ACTIONS } from "@/components/payouts/constants";

const CONFIRM = {
  submit: "Send this run for approval? It can't be edited while it waits.",
  "send-back": "Send this run back to draft so it can be edited?",
  cancel: "Cancel this payout run? Nothing has been paid yet.",
  approve:
    "Approve and run the payouts now? Every Pay line becomes a withdrawal paid from the chosen account, and every Move line moves the money between saving types. This posts to the GL.",
  "apply-default": "Set every member back to the run's default choice?",
};

const small = "h-8 rounded border border-stone-300 bg-white px-2 text-xs";

export default function PayoutRunDetail() {
  const { reference } = useParams();
  const token = useAxiosAuth();
  const { data: run, isLoading, refetch } = useFetchPayoutRun(reference);
  const { data: types } = useFetchSavingsTypes();
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("");
  const fileRef = useRef(null);

  if (isLoading || !run) return <Loading />;
  const draft = run.status === "Draft";
  const t = run.totals || {};
  const lines = (run.lines || []).filter((l) => {
    if (!filter) return true;
    if (filter === "problems") return !!l.problem;
    return l.action === filter;
  });
  const problems = (run.lines || []).filter((l) => l.problem).length;
  const moveTypes = (types || []).filter((x) => x.name !== run.saving_type);

  const act = async (op) => {
    if (!(await confirmToast(CONFIRM[op], { danger: op === "cancel" }))) return;
    setBusy(true);
    try {
      const r = await payoutRunAction(reference, op, {}, token);
      toast.success(op === "approve" ? "Payouts done." : `Run is now ${r.status.toLowerCase()}.`);
      refetch();
    } catch (err) {
      toast.error(apiError(err), { duration: 9000 });
      refetch();
    } finally {
      setBusy(false);
    }
  };

  const saveLine = async (line, values) => {
    try {
      await updatePayoutLine(reference, line.id, values, token);
      refetch();
    } catch (err) {
      toast.error(apiError(err, "Could not save the line."), { duration: 8000 });
    }
  };

  const download = async () => {
    try {
      const blob = await downloadPayoutCsv(reference, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `payout-${reference}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, "Could not download the CSV."));
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const r = await uploadPayoutCsv(reference, file, token);
      toast.success(`Updated ${r.updated} members from the CSV.`);
      refetch();
    } catch (err) {
      const errs = err?.response?.data?.errors;
      if (errs?.length) {
        toast.error(
          `Nothing was changed. ${errs.slice(0, 4).map((x) => `Row ${x.row}: ${x.error}`).join(" ")}${errs.length > 4 ? ` (+${errs.length - 4} more)` : ""}`,
          { duration: 12000 }
        );
      } else toast.error(apiError(err, "Could not read the CSV."), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage
      backHref="/sacco-admin/payouts"
      backLabel="Savings payouts"
      title={run.name || run.reference}
      icon={HandCoins}
      description={`${run.saving_type}, paid ${run.payout_date}${run.payment_method ? ` from ${run.payment_method}` : ""}. Prepared by ${run.created_by || "-"}${run.approved_by ? `, approved by ${run.approved_by}` : ""}.`}
    >
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={run.status} />
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={download}>
            <Download className="h-4 w-4 mr-1" /> CSV
          </Button>
          {draft && (
            <>
              <input ref={fileRef} type="file" accept={UPLOAD_ACCEPT} className="hidden" onChange={upload} />
              <Button variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4 mr-1" /> Upload CSV
              </Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("apply-default")}>Reset to default</Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("cancel")}>Cancel run</Button>
              <Button size="sm" disabled={busy || problems > 0} onClick={() => act("submit")}>Send for approval</Button>
            </>
          )}
          {run.status === "Submitted" && (
            <>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("send-back")}>Send back</Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("cancel")}>Cancel run</Button>
              <Button size="sm" disabled={busy} onClick={() => act("approve")}>Approve and pay</Button>
            </>
          )}
        </div>
      </div>

      {run.error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">Last attempt failed: {run.error}</p>
      )}
      {draft && problems > 0 && (
        <p className="rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {problems} member{problems === 1 ? " needs" : "s need"} attention before the run can be sent for approval.
        </p>
      )}
      {draft && (
        <p className="text-xs text-stone-500">
          The CSV has one row per member with columns Member No, Account Number, Action (Pay All, Pay Amount, Move,
          Keep), Amount and Move To. Download it, fill it in, and upload it back. All rows are checked first; if one is
          wrong, nothing changes.
        </p>
      )}

      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 border-b border-stone-200 pb-3 text-sm">
        <Stat label={`Members (${t.lines ?? 0})`} value={money(t.balance)} />
        <Stat label="To pay out" value={money(t.to_pay)} />
        <Stat label="To move" value={money(t.to_move)} />
        <Stat label="Kept" value={money(t.kept)} />
      </div>

      <div className="flex gap-2">
        <select className={small} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All members</option>
          {PAYOUT_ACTIONS.map((a) => (
            <option key={a.value} value={a.value}>{a.label}</option>
          ))}
          {draft && <option value="problems">Only problems</option>}
        </select>
      </div>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {!lines.length ? (
            <Empty>No members to show.</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Member</TableHead>
                  <TableHead>Account</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                  <TableHead>Choice</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Move to</TableHead>
                  <TableHead>Result</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell>
                      {l.member_name} <span className="text-stone-400">({l.member_no})</span>
                      {l.problem && <span className="block text-[11px] text-red-600">{l.problem}</span>}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{l.account_number}</TableCell>
                    <TableCell className="text-right">{money(l.balance)}</TableCell>
                    <TableCell>
                      {draft ? (
                        <select className={small} value={l.action} onChange={(e) => saveLine(l, { action: e.target.value })}>
                          {PAYOUT_ACTIONS.map((a) => (
                            <option key={a.value} value={a.value}>{a.label}</option>
                          ))}
                        </select>
                      ) : (
                        l.action
                      )}
                    </TableCell>
                    <TableCell>
                      {draft && (l.action === "Pay Amount" || l.action === "Move") ? (
                        <input
                          key={`${l.id}-${l.amount}`}
                          className={`${small} w-28`}
                          type="number"
                          min="0"
                          step="0.01"
                          defaultValue={Number(l.amount) || ""}
                          placeholder={l.action === "Move" ? "All" : ""}
                          onBlur={(e) => {
                            const v = e.target.value || "0";
                            if (Number(v) !== Number(l.amount)) saveLine(l, { amount: v });
                          }}
                        />
                      ) : Number(l.amount) ? (
                        money(l.amount)
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      {draft && (l.action === "Pay Amount" || l.action === "Move") ? (
                        <select
                          className={small}
                          value={l.move_to_saving_type || ""}
                          onChange={(e) => saveLine(l, { move_to_saving_type: e.target.value || null })}
                        >
                          <option value="">
                            {l.action === "Move" ? `Run default${run.move_to_saving_type ? ` (${run.move_to_saving_type})` : ""}` : "Keep the rest"}
                          </option>
                          {moveTypes.map((x) => (
                            <option key={x.name} value={x.name}>{x.name}</option>
                          ))}
                        </select>
                      ) : (
                        l.move_to_saving_type || "-"
                      )}
                    </TableCell>
                    <TableCell className="text-xs">
                      {l.status !== "Pending" && <StatusBadge status={l.status} />}
                      {l.withdrawal_reference && <span className="block font-mono text-[11px]">{l.withdrawal_reference}</span>}
                      {l.transfer_reference && <span className="block font-mono text-[11px]">{l.transfer_reference}</span>}
                    </TableCell>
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

function Stat({ label, value }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className="text-stone-500">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  );
}
