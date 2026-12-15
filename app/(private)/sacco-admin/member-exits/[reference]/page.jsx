"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import { Download, LogOut, Paperclip, Plus, Printer, Trash2 } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchMemberExit } from "@/hooks/memberexits/actions";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import {
  downloadExitDocument,
  memberExitAction,
  updateMemberExit,
  uploadExitDocument,
} from "@/services/memberexits";
import { confirmToast } from "@/lib/confirm-toast";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Loading, StatusBadge, apiError, inputClass, money } from "@/components/accounting/ui";
import { EXIT_TYPES, SHORTFALL_ACTIONS } from "@/components/memberexits/constants";
import SettlementView, { Section } from "@/components/memberexits/SettlementView";

const CONFIRM = {
  submit: "Send this exit for approval? It can't be changed while it waits.",
  "send-back": "Send this exit back to draft?",
  cancel: "Cancel this exit? The member goes back to Active (unless deceased).",
  approve:
    "Approve and complete this exit now? Loans are offset, shares transferred or refunded, the rest paid out, and the member's accounts closed. This posts to the GL and can't be undone here.",
};

export default function MemberExitDetail() {
  const { reference } = useParams();
  const token = useAxiosAuth();
  const { data: x, isLoading, refetch } = useFetchMemberExit(reference);
  const { data: paymentAccounts } = useFetchPaymentAccounts();
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (!x) return;
    const instructions = {};
    (x.settlement?.shares || []).forEach((s) => {
      instructions[`${s.kind}:${s.account_number}`] = { action: s.action || "", to_member_no: s.to_member_no || "" };
    });
    setForm({
      exit_type: x.exit_type,
      notice_date: x.notice_date,
      reason: x.reason || "",
      payment_method: x.payment_method || "",
      deduct_unpaid_fees: !!x.deduct_unpaid_fees,
      loan_shortfall_action: x.loan_shortfall_action,
      write_off_reason: x.write_off_reason || "",
      instructions,
      beneficiaries: (x.beneficiaries || []).map((b) => ({ ...b })),
    });
  }, [x]);

  if (isLoading || !x || !form) return <Loading />;
  const draft = x.status === "Draft";
  const completed = x.status === "Completed";
  const s = completed ? x.settlement?.before : x.settlement;
  const moves = completed ? x.settlement?.moves : null;
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const save = async () => {
    setBusy(true);
    try {
      const share_instructions = (s?.shares || [])
        .map((sh) => {
          const ins = form.instructions[`${sh.kind}:${sh.account_number}`] || {};
          return ins.action
            ? { kind: sh.kind, account_number: sh.account_number, action: ins.action, to_member_no: ins.action === "Transfer" ? ins.to_member_no : "" }
            : null;
        })
        .filter(Boolean);
      await updateMemberExit(
        reference,
        {
          exit_type: form.exit_type,
          notice_date: form.notice_date,
          reason: form.reason,
          payment_method: form.payment_method || null,
          deduct_unpaid_fees: form.deduct_unpaid_fees,
          loan_shortfall_action: form.loan_shortfall_action,
          write_off_reason: form.write_off_reason,
          share_instructions,
          beneficiaries: form.beneficiaries.filter((b) => b.name?.trim()),
        },
        token
      );
      toast.success("Saved.");
      await refetch();
      return true;
    } catch (err) {
      const d = err?.response?.data;
      const msg = Array.isArray(d?.share_instructions)
        ? d.share_instructions.map((r) => Object.values(r || {}).flat().join(" ")).filter(Boolean).join(" ")
        : apiError(err, "Could not save.");
      toast.error(msg, { duration: 9000 });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const act = async (op) => {
    if (!(await confirmToast(CONFIRM[op], { danger: op === "cancel" || op === "approve" }))) return;
    if (op === "submit" && !(await save())) return;
    setBusy(true);
    try {
      const r = await memberExitAction(reference, op, token);
      toast.success(op === "approve" ? "Exit completed." : `Exit is now ${r.status === "Submitted" ? "waiting for approval" : r.status.toLowerCase()}.`);
    } catch (err) {
      toast.error(apiError(err), { duration: 10000 });
    } finally {
      setBusy(false);
      refetch();
    }
  };

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await uploadExitDocument(reference, file, null, token);
      toast.success("Document attached.");
      refetch();
    } catch (err) {
      toast.error(apiError(err, "Could not attach the document."));
    }
  };

  const download = async () => {
    try {
      const blob = await downloadExitDocument(reference, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = x.document_name || "document";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, "Could not download the document."));
    }
  };

  const setInstruction = (key, patch) =>
    setForm((f) => ({ ...f, instructions: { ...f.instructions, [key]: { ...(f.instructions[key] || {}), ...patch } } }));
  const setBen = (i, k, v) =>
    setForm((f) => ({ ...f, beneficiaries: f.beneficiaries.map((b, j) => (j === i ? { ...b, [k]: v } : b)) }));
  const pctTotal = form.beneficiaries.reduce((a, b) => a + Number(b.percentage || 0), 0);

  const sharesEditor = draft && s?.shares?.length ? (
    <div className="rounded border bg-white">
      <p className="border-b px-3 py-2 text-sm font-semibold text-stone-800">Share capital: transfer or refund</p>
      <div className="divide-y">
        {s.shares.map((sh) => {
          const key = `${sh.kind}:${sh.account_number}`;
          const ins = form.instructions[key] || {};
          return (
            <div key={key} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
              <span className="min-w-40 flex-1">
                {sh.type} <span className="font-mono text-stone-400">{sh.account_number}</span>
                <span className="block font-semibold">{money(sh.balance)}</span>
              </span>
              <select className="h-8 rounded border border-stone-300 px-2" value={ins.action || ""} onChange={(e) => setInstruction(key, { action: e.target.value })}>
                <option value="">Choose...</option>
                <option value="Transfer">Transfer to a member</option>
                <option value="Refund">Refund</option>
              </select>
              {ins.action === "Transfer" && (
                <input
                  className="h-8 w-32 rounded border border-stone-300 px-2"
                  placeholder="Member no."
                  value={ins.to_member_no || ""}
                  onChange={(e) => setInstruction(key, { to_member_no: e.target.value })}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <SubPage
      backHref="/sacco-admin/member-exits"
      backLabel="Member exits"
      title={`${x.member_name} (${x.member})`}
      icon={LogOut}
      description={`${EXIT_TYPES.find((t) => t.value === x.exit_type)?.label}, notice ${x.notice_date}${x.exit_date ? `, exited ${x.exit_date}` : ""}. Prepared by ${x.created_by || "-"}${x.approved_by ? `, approved by ${x.approved_by}` : ""}.`}
    >
      <div className="flex flex-wrap items-center gap-2 print:hidden">
        <StatusBadge status={x.status === "Submitted" ? "Pending" : x.status} />
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1" /> Print statement
          </Button>
          {draft && (
            <>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("cancel")}>Cancel exit</Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={save}>Save</Button>
              <Button size="sm" disabled={busy} onClick={() => act("submit")}>Save and send for approval</Button>
            </>
          )}
          {x.status === "Submitted" && (
            <>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("send-back")}>Send back</Button>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => act("cancel")}>Cancel exit</Button>
              <Button size="sm" disabled={busy} onClick={() => act("approve")}>Approve and complete</Button>
            </>
          )}
        </div>
      </div>
      {x.error && <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-700">Last attempt failed: {x.error}</p>}

      {draft && (
        <Card className="shadow-sm print:hidden">
          <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <Field label="Type of exit">
              <select className={inputClass} value={form.exit_type} onChange={set("exit_type")}>
                {EXIT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </Field>
            <Field label="Notice date">
              <input className={inputClass} type="date" value={form.notice_date} onChange={set("notice_date")} />
            </Field>
            <Field label="Paid from" hint="Bank or cash account for the payout and any refunds.">
              <select className={inputClass} value={form.payment_method} onChange={set("payment_method")}>
                <option value="">Choose...</option>
                {(paymentAccounts || []).filter((p) => p.is_active !== false).map((p) => (
                  <option key={p.name} value={p.name}>{p.name}</option>
                ))}
              </select>
            </Field>
            <Field label="If savings don't cover the loans">
              <select className={inputClass} value={form.loan_shortfall_action} onChange={set("loan_shortfall_action")}>
                {SHORTFALL_ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
              </select>
            </Field>
            {form.loan_shortfall_action.includes("Write Off") && (
              <Field label="Write-off reason" hint="For example the board minute number.">
                <input className={inputClass} value={form.write_off_reason} onChange={set("write_off_reason")} />
              </Field>
            )}
            <Field label="Reason (optional)">
              <input className={inputClass} value={form.reason} onChange={set("reason")} />
            </Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-3">
              <input type="checkbox" checked={form.deduct_unpaid_fees} onChange={set("deduct_unpaid_fees")} />
              Deduct unpaid fees (for example membership fee arrears) from the savings
            </label>
            <p className="text-xs text-stone-500 sm:col-span-2 lg:col-span-3">
              Press Save to refresh the figures below after a change.
            </p>
          </CardContent>
        </Card>
      )}

      {(form.exit_type === "Deceased" || x.has_document) && (
        <Card className="shadow-sm print:hidden">
          <CardContent className="flex flex-wrap items-center gap-2 p-4 text-sm">
            <Paperclip className="h-4 w-4 text-stone-400" />
            {x.has_document ? (
              <button className="underline" onClick={download}>
                <Download className="mr-1 inline h-3 w-3" />{x.document_name}
              </button>
            ) : (
              <span className="text-stone-500">No document attached (death certificate, exit letter).</span>
            )}
            {draft && (
              <>
                <input ref={fileRef} type="file" className="hidden" onChange={upload} />
                <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                  {x.has_document ? "Replace" : "Attach"} (max 5 MB)
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {draft && form.exit_type === "Deceased" && (
        <Card className="shadow-sm print:hidden">
          <CardContent className="space-y-2 p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Beneficiaries</p>
              <span className={`text-xs ${pctTotal === 100 ? "text-emerald-700" : "text-red-600"}`}>Total {pctTotal}%</span>
            </div>
            <p className="text-xs text-stone-500">Filled from the member&apos;s next of kin. Change them if the estate or a court order says otherwise.</p>
            {form.beneficiaries.map((b, i) => (
              <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                <input className={`${inputClass} sm:col-span-2`} placeholder="Name" value={b.name || ""} onChange={(e) => setBen(i, "name", e.target.value)} />
                <input className={inputClass} placeholder="Relationship" value={b.relationship || ""} onChange={(e) => setBen(i, "relationship", e.target.value)} />
                <input className={inputClass} placeholder="Phone" value={b.phone || ""} onChange={(e) => setBen(i, "phone", e.target.value)} />
                <input className={inputClass} placeholder="ID number" value={b.id_number || ""} onChange={(e) => setBen(i, "id_number", e.target.value)} />
                <div className="flex gap-1">
                  <input className={inputClass} type="number" min="0" max="100" step="0.01" placeholder="%" value={b.percentage ?? ""} onChange={(e) => setBen(i, "percentage", e.target.value)} />
                  <Button type="button" variant="ghost" size="sm" onClick={() => setForm((f) => ({ ...f, beneficiaries: f.beneficiaries.filter((_, j) => j !== i) }))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => setForm((f) => ({ ...f, beneficiaries: [...f.beneficiaries, { name: "", relationship: "", phone: "", id_number: "", percentage: "" }] }))}>
              <Plus className="mr-1 h-4 w-4" /> Add beneficiary
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="hidden print:block">
        <h2 className="text-lg font-semibold">Member exit statement</h2>
        <p className="text-sm">
          {x.member_name} ({x.member}), {x.exit_type}. Notice {x.notice_date}
          {x.exit_date ? `, exit ${x.exit_date}` : ""}. Reference {x.reference}.
        </p>
      </div>

      <SettlementView settlement={s} sharesEditor={sharesEditor} />

      {moves && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Section title="Loan repayments from savings" rows={moves.loans} cols={[["loan", "Loan"], ["payment", "Payment"], ["amount", "Amount", true]]} />
          <Section title="Recovered from guarantors" rows={moves.recoveries} cols={[["loan", "Loan"], ["amount", "Amount", true]]} />
          <Section title="Written off" rows={moves.write_offs} cols={[["loan", "Loan"], ["amount", "Amount", true]]} />
          <Section title="Shares" rows={moves.shares} cols={[["account", "Account"], ["action", "Action"], ["to", "To"], ["amount", "Amount", true]]} />
          <Section title="Fees paid from savings" rows={moves.fees} cols={[["fee_account", "Fee account"], ["amount", "Amount", true]]} />
          <Section title="Paid out" rows={[...(moves.payouts || []), ...(moves.fee_refunds || [])]} cols={[["account", "Account"], ["reference", "Reference"], ["amount", "Amount", true]]} />
        </div>
      )}
    </SubPage>
  );
}
