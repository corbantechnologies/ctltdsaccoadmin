"use client";

import { UPLOAD_ACCEPT } from "@/lib/uploadFiles";
import React, { useRef, useState } from "react";
import Link from "next/link";
import { SACCO_CONFIG } from "@/lib/sacco-config";
import toast from "react-hot-toast";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchCheckoff } from "@/hooks/payouts/actions";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import { downloadCheckoffCsv, uploadCheckoff } from "@/services/loanaccounts";
import { confirmToast } from "@/lib/confirm-toast";
import StepsHint from "@/components/general/StepsHint";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, Field, Loading, apiError, inputClass, money, today } from "@/components/accounting/ui";

const thisMonth = () => new Date().toISOString().slice(0, 7);

// Checkoff: the list each employer deducts from payslips, and the upload of
// what was actually deducted. Covers loan products whose recovery mode is
// Checkoff, Salary, or Checkoff or Salary.
export default function Checkoff() {
  const token = useAxiosAuth();
  const [month, setMonth] = useState(thisMonth());
  const [employer, setEmployer] = useState("");
  const [mode, setMode] = useState("");
  const params = { month, ...(employer ? { employer } : {}), ...(mode ? { recovery_mode: mode } : {}) };
  const { data, isLoading } = useFetchCheckoff(params);
  const { data: paymentAccounts } = useFetchPaymentAccounts();
  const [file, setFile] = useState(null);
  const [method, setMethod] = useState("");
  const [paidOn, setPaidOn] = useState(today());
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const download = async () => {
    try {
      const blob = await downloadCheckoffCsv(params, token);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `checkoff-${month}${employer ? `-${employer}` : ""}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, "Could not download the list."));
    }
  };

  const run = async (dry) => {
    if (!file) return toast.error("Choose the returned CSV file.");
    if (!method) return toast.error("Choose the bank account the employer paid into.");
    if (!dry && !(await confirmToast(`Record ${check?.would_record ?? ""} repayments totalling ${money(check?.total)}? They post to the GL.`))) return;
    setBusy(true);
    try {
      const r = await uploadCheckoff({ file, payment_method: method, transaction_date: paidOn, dry_run: dry }, token);
      setCheck(r);
      if (dry) toast.success(`File checked: ${r.would_record} repayments, ${money(r.total)}. Nothing recorded yet.`);
      else {
        toast.success(`Recorded ${r.recorded} repayments.`);
        setFile(null);
        setCheck(null);
      }
    } catch (err) {
      const d = err?.response?.data;
      if (d?.errors) setCheck(d);
      toast.error(d?.errors?.length ? `${d.errors.length} rows have problems. Nothing was recorded.` : apiError(err), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <SubPage
      backHref="/sacco-admin/loans"
      backLabel="Loans"
      title="Checkoff"
      icon={FileSpreadsheet}
      description="Send each employer the list of loan deductions for the month, then upload the file they return to record the repayments. Only loan products with a checkoff or salary recovery mode appear here."
    >
      <StepsHint steps={[
        "Choose the month and download the list. It shows what each member should have deducted.",
        "Send it to the employer or payer. When it comes back, fill in the Amount Deducted column.",
        "Upload the returned file to record the repayments.",
      ]} />
      {SACCO_CONFIG.enableInsights && <p className="text-xs text-stone-500">
        Want to check what was actually sent against what was expected first?{" "}
        <Link href="/sacco-admin/insights/remittance" className="font-medium text-stone-800 underline underline-offset-2">Run a remittance check</Link>.
      </p>}
      <Card className="shadow-sm">
        <CardContent className="flex flex-wrap items-end gap-3 p-4">
          <div className="w-40">
            <Field label="Month">
              <input className={inputClass} type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </Field>
          </div>
          <div className="w-56">
            <Field label="Employer">
              <select className={inputClass} value={employer} onChange={(e) => setEmployer(e.target.value)}>
                <option value="">All employers</option>
                {(data?.employers || []).map((e) => (
                  <option key={e.employer} value={e.employer}>{e.employer || "(no employer)"}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="w-48">
            <Field label="Recovery mode">
              <select className={inputClass} value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="">Checkoff and salary</option>
                <option value="Checkoff">Checkoff</option>
                <option value="Salary">Salary</option>
                <option value="Checkoff or Salary">Checkoff or Salary</option>
              </select>
            </Field>
          </div>
          <Button variant="outline" onClick={download} className="ml-auto">
            <Download className="mr-1 h-4 w-4" /> Download list (CSV)
          </Button>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="p-0">
          {isLoading ? (
            <Loading />
          ) : !data?.rows?.length ? (
            <Empty>No checkoff or salary loans due for this month.</Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employer</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Payroll no.</TableHead>
                  <TableHead>Loan</TableHead>
                  <TableHead className="text-right">Due this month</TableHead>
                  <TableHead className="text-right">Arrears</TableHead>
                  <TableHead className="text-right">To deduct</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.rows.map((r) => (
                  <TableRow key={r.loan_account_number}>
                    <TableCell>{r.employer || "-"}</TableCell>
                    <TableCell>{r.member_name} <span className="text-stone-400">({r.member_no})</span></TableCell>
                    <TableCell>{r.payroll_number || "-"}</TableCell>
                    <TableCell>
                      {r.product} <span className="block font-mono text-[11px] text-stone-400">{r.loan_account_number}</span>
                    </TableCell>
                    <TableCell className="text-right">{money(r.due_this_month)}</TableCell>
                    <TableCell className="text-right">{money(r.arrears)}</TableCell>
                    <TableCell className="text-right font-semibold">{money(r.total_to_deduct)}</TableCell>
                  </TableRow>
                ))}
                <TableRow>
                  <TableCell colSpan={6} className="text-right font-semibold">Total</TableCell>
                  <TableCell className="text-right font-bold">{money(data.total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-semibold">Upload what the employer deducted</p>
          <p className="text-xs text-stone-500">
            Use the downloaded list. Fill the &quot;Amount Deducted&quot; column (leave it blank or 0 where nothing was
            deducted) and upload it. Check the file first; nothing is recorded until you press Record.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <input ref={fileRef} type="file" accept={UPLOAD_ACCEPT} className="hidden" onChange={(e) => { setFile(e.target.files?.[0] || null); setCheck(null); }} />
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-1 h-4 w-4" /> {file ? file.name : "Choose file"}
            </Button>
            <div className="w-56">
              <Field label="Paid into">
                <select className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="">Choose...</option>
                  {(paymentAccounts || []).filter((p) => p.is_active !== false).map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="w-40">
              <Field label="Date paid">
                <input className={inputClass} type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
              </Field>
            </div>
            <Button variant="outline" disabled={busy} onClick={() => run(true)}>Check file</Button>
            <Button disabled={busy || !check || check.errors?.length > 0 || !check.dry_run} onClick={() => run(false)}>Record repayments</Button>
          </div>
          {check?.errors?.length > 0 && (
            <ul className="ml-4 list-disc text-xs text-red-600">
              {check.errors.slice(0, 30).map((e) => <li key={`${e.row}-${e.error}`}>Row {e.row}: {e.error}</li>)}
            </ul>
          )}
          {check && !check.errors?.length && check.dry_run && (
            <p className="text-xs text-emerald-700">
              Ready: {check.would_record} repayments, {money(check.total)}.
            </p>
          )}
        </CardContent>
      </Card>
    </SubPage>
  );
}
