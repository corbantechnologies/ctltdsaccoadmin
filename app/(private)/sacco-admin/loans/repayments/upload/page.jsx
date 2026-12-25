"use client";

import { UPLOAD_ACCEPT } from "@/lib/uploadFiles";
import React, { useRef, useState } from "react";
import toast from "react-hot-toast";
import { Download, HandCoins, Upload } from "lucide-react";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import { useFetchLoanProducts } from "@/hooks/loanproducts/actions";
import { downloadBulkRepaymentTemplate, uploadBulkRepayments } from "@/services/loanrepayments";
import { confirmToast } from "@/lib/confirm-toast";
import StepsHint from "@/components/general/StepsHint";
import SubPage from "@/components/general/SubPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Field, apiError, inputClass, money, today } from "@/components/accounting/ui";

const SPLIT_KEYS = [
  ["principal", "Principal"],
  ["interest", "Interest"],
  ["fee", "Fee"],
  ["insurance", "Insurance"],
  ["penalty", "Penalty"],
  ["overpayment", "Overpaid"],
];

function splitText(split) {
  const parts = SPLIT_KEYS.filter(([k]) => Number(split?.[k] || 0) > 0).map(([k, label]) => `${label} ${money(split[k])}`);
  return parts.length ? parts.join(" · ") : "-";
}

// Bulk loan repayments for any loan product. One row per payment; a file
// can hold several months, applied oldest date first. All rows or none.
export default function BulkLoanRepayments() {
  const token = useAxiosAuth();
  const { data: paymentAccounts } = useFetchPaymentAccounts();
  const { data: products } = useFetchLoanProducts();
  const [product, setProduct] = useState("");
  const [method, setMethod] = useState("");
  const [paidOn, setPaidOn] = useState(today());
  const [file, setFile] = useState(null);
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const download = async () => {
    try {
      const blob = await downloadBulkRepaymentTemplate(
        { transaction_date: paidOn, ...(product ? { product } : {}), ...(method ? { payment_method: method } : {}) },
        token
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `loan-repayments-${paidOn}${product ? `-${product}` : ""}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(apiError(err, "Could not download the template."));
    }
  };

  const run = async (dry) => {
    if (!file) return toast.error("Choose the filled-in file.");
    if (!dry && !(await confirmToast(`Record ${check?.would_record ?? ""} repayments totalling ${money(check?.total)}? They post to the GL.`))) return;
    setBusy(true);
    try {
      const r = await uploadBulkRepayments({ file, payment_method: method, transaction_date: paidOn, dry_run: dry }, token);
      if (r?.staged) {
        toast.success("Setup mode is on, so the upload is waiting for a second admin under Approvals.");
        setFile(null);
        setCheck(null);
        return;
      }
      setCheck(r);
      if (dry) toast.success(`File checked: ${r.would_record} repayments, ${money(r.total)}. Nothing recorded yet.`);
      else {
        toast.success(`Recorded ${r.recorded} repayments.`);
        setFile(null);
      }
    } catch (err) {
      const d = err?.response?.data;
      if (d?.errors) setCheck(d);
      toast.error(d?.errors?.length ? `${d.errors.length} rows have problems. Nothing was recorded.` : apiError(err), { duration: 8000 });
    } finally {
      setBusy(false);
    }
  };

  const rows = check?.rows || [];

  return (
    <SubPage
      backHref="/sacco-admin/loans"
      backLabel="Loans"
      title="Bulk Repayments"
      icon={HandCoins}
      description="Record many loan repayments at once, for any loan product. One row per payment. A file can cover several months: rows are applied oldest date first. If any row is refused, nothing is saved."
    >
      <StepsHint steps={[
        "Choose the loan product and date, then download the template. It lists every open loan and what is due.",
        "Fill in the Amount paid on each loan (leave the rest empty) and save. One row is fine.",
        "Choose the file, press Check file, fix anything it lists, then Record repayments.",
      ]} />
      <Card className="shadow-sm">
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-semibold">1. Download the template</p>
          <p className="text-xs text-stone-500">
            It lists every open loan with what is due by the date you pick. Fill the Amount column; leave it blank for
            loans with no payment. Add more rows for the same loan to record other months, each with its own Transaction
            Date. You can identify a loan by its account number, or by member number alone when the member has one open loan.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-56">
              <Field label="Loan product">
                <select className={inputClass} value={product} onChange={(e) => setProduct(e.target.value)}>
                  <option value="">All products</option>
                  {(products || []).map((p) => (
                    <option key={p.reference || p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="w-56">
              <Field label="Paid into (default)">
                <select className={inputClass} value={method} onChange={(e) => setMethod(e.target.value)}>
                  <option value="">Default payment method</option>
                  {(paymentAccounts || []).filter((p) => p.is_active !== false).map((p) => (
                    <option key={p.name} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="w-40">
              <Field label="Date (default)">
                <input className={inputClass} type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
              </Field>
            </div>
            <Button variant="outline" onClick={download}>
              <Download className="mr-1 h-4 w-4" /> Download template
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm">
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-semibold">2. Check and record</p>
          <p className="text-xs text-stone-500">
            CSV or Excel. Rows without a date or payment method use the defaults above. Repayment Type can be Regular
            Repayment (default), Partial Payment, Early Settlement, Penalty Payment, Processing Fee Payment, Loan
            Clearance or Interest Only. Check the file first; nothing is recorded until you press Record.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <input ref={fileRef} type="file" accept={UPLOAD_ACCEPT} className="hidden" onChange={(e) => { setFile(e.target.files?.[0] || null); setCheck(null); }} />
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload className="mr-1 h-4 w-4" /> {file ? file.name : "Choose file"}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => run(true)}>Check file (saves nothing)</Button>
            <Button disabled={busy || !check || check.errors?.length > 0 || !check.dry_run} onClick={() => run(false)}>Record repayments</Button>
          </div>
          {check?.errors?.length > 0 && (
            <ul className="ml-4 list-disc text-xs text-red-600">
              {check.errors.slice(0, 50).map((e) => (
                <li key={`${e.row}-${e.error}`}>Row {e.row}{e.member_no ? ` (${e.member_no})` : ""}: {e.error}</li>
              ))}
              {check.errors.length > 50 && <li>…and {check.errors.length - 50} more.</li>}
            </ul>
          )}
          {check && !check.errors?.length && (
            <p className="text-xs text-emerald-700">
              {check.dry_run ? "Ready" : "Recorded"}: {check.would_record} repayments, {money(check.total)}
              {check.skipped ? ` (${check.skipped} rows without an amount skipped)` : ""}.
            </p>
          )}
        </CardContent>
      </Card>

      {rows.length > 0 && (
        <Card className="shadow-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Row</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead>Loan</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Split</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={`${r.row}-${r.reference}`}>
                    <TableCell>{r.row}</TableCell>
                    <TableCell>{r.member_name} <span className="text-stone-400">({r.member_no})</span></TableCell>
                    <TableCell className="font-mono text-[11px]">{r.loan_account_number}</TableCell>
                    <TableCell>{r.transaction_date}</TableCell>
                    <TableCell>{r.repayment_type}</TableCell>
                    <TableCell className="text-right">{money(r.amount)}</TableCell>
                    <TableCell className="text-xs text-stone-500">{splitText(r.split)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </SubPage>
  );
}
