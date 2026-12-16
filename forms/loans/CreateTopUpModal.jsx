"use client";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/page-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Field, Form, Formik } from "formik";
import { createLoanTopUp, disburseLoanTopUp, previewLoanTopUp, rejectLoanTopUp } from "@/services/loantopups";
import { apiError } from "@/components/accounting/ui";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import { formatCurrency } from "@/lib/utils";
import { Calculator, CheckCircle2, ChevronDown, ChevronUp, Info, Loader2, Sparkles } from "lucide-react";
import toast from "react-hot-toast";

export default function CreateTopUpModal({ isOpen, onClose, refetchLoan, loan }) {
  const [loading, setLoading] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [showSchedule, setShowSchedule] = useState(false);
  const token = useAxiosAuth();
  const { data: paymentAccounts } = useFetchPaymentAccounts();

  const handleCalculatePreview = async (values) => {
    if (!values.top_up_amount || Number(values.top_up_amount) <= 0) {
      toast.error("Please enter a valid top-up amount.");
      return;
    }
    if (!values.new_term_months || Number(values.new_term_months) < 1) {
      toast.error("Please enter the new term in months.");
      return;
    }

    setPreviewLoading(true);
    try {
      const data = await previewLoanTopUp(
        {
          loan_account: loan.reference,
          top_up_amount: values.top_up_amount,
          new_term_months: values.new_term_months,
          top_up_date: values.top_up_date || undefined,
        },
        token
      );
      setPreview(data);
      toast.success("Schedule preview calculated!");
    } catch (err) {
      setPreview(null);
      toast.error(apiError(err, "Failed to calculate preview."));
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleClose = () => {
    setPreview(null);
    setShowSchedule(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[620px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold text-stone-900">
            <Calculator className="h-5 w-5 text-primary" />
            Top Up Loan & Preview Schedule
          </DialogTitle>
          <DialogDescription className="text-xs text-stone-500">
            Add extra principal to this active loan. You can preview the consolidated principal, monthly installment, separate processing fee, and full amortization schedule before confirming disbursement.
          </DialogDescription>
        </DialogHeader>

        <Formik
          initialValues={{
            loan_account: loan?.reference || "",
            top_up_amount: "",
            new_term_months: "",
            payment_method: "",
            top_up_date: loan?.last_payment_date || new Date().toISOString().split("T")[0],
            notes: "",
          }}
          onSubmit={async (values) => {
            if (!values.payment_method) {
              toast.error("Please select a disbursement payment account.");
              return;
            }
            setLoading(true);
            let created = null;
            try {
              // 1. Create Top Up
              created = await createLoanTopUp(
                {
                  loan_account: loan.reference,
                  top_up_amount: values.top_up_amount,
                  new_term_months: values.new_term_months,
                  payment_method: values.payment_method,
                  top_up_date: values.top_up_date || undefined,
                  notes: values.notes,
                },
                token
              );

              // 2. Disburse Top Up immediately
              await disburseLoanTopUp(
                created.reference,
                {
                  payment_method: values.payment_method,
                  top_up_date: values.top_up_date || undefined,
                },
                token
              );

              toast.success("Loan topped up and disbursed successfully!");
              handleClose();
              if (refetchLoan) refetchLoan();
              window.location.reload();
            } catch (error) {
              // Show the API's reason (it is usually on a field, not "detail").
              toast.error(apiError(error, "Failed to process top-up!"), { duration: 8000 });
              // A top-up that was created but not disbursed would block the
              // next try ("already has a pending top-up"), so cancel it.
              if (created?.reference) {
                try {
                  await rejectLoanTopUp(created.reference, token);
                } catch (_) {
                  /* leave it; the loan page shows pending top-ups */
                }
              }
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => (
            <Form className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="top_up_amount" className="text-xs text-stone-700">
                    Top-Up Amount (KES) <span className="text-red-500">*</span>
                  </Label>
                  <Field
                    as={Input}
                    type="number"
                    id="top_up_amount"
                    name="top_up_amount"
                    placeholder="e.g. 10000"
                    required
                    className="h-9 border-stone-300 text-sm"
                    onChange={(e) => {
                      setFieldValue("top_up_amount", e.target.value);
                      setPreview(null);
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="new_term_months" className="text-xs text-stone-700">
                    New Consolidated Term (Months) <span className="text-red-500">*</span>
                  </Label>
                  <Field
                    as={Input}
                    type="number"
                    id="new_term_months"
                    name="new_term_months"
                    placeholder="e.g. 6"
                    required
                    className="h-9 border-stone-300 text-sm"
                    onChange={(e) => {
                      setFieldValue("new_term_months", e.target.value);
                      setPreview(null);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="top_up_date" className="text-xs text-stone-700">
                    Effective Date (Start of New Schedule)
                  </Label>
                  <Field
                    as={Input}
                    type="date"
                    id="top_up_date"
                    name="top_up_date"
                    className="h-9 border-stone-300 text-sm"
                    onChange={(e) => {
                      setFieldValue("top_up_date", e.target.value);
                      setPreview(null);
                    }}
                  />
                  <p className="text-[10px] text-stone-500">
                    First new installment due 1 month after this date
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="payment_method" className="text-xs text-stone-700">
                    Disbursement Account <span className="text-red-500">*</span>
                  </Label>
                  <select
                    name="payment_method"
                    value={values.payment_method}
                    onChange={(e) => setFieldValue("payment_method", e.target.value)}
                    required
                    className="w-full h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                  >
                    <option value="">Select bank/cash account</option>
                    {paymentAccounts?.map((account) => (
                      <option key={account.reference} value={account.name}>
                        {account.name} ({account.account_number})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Preview Button */}
              <div className="flex justify-end pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleCalculatePreview(values)}
                  disabled={previewLoading || !values.top_up_amount || !values.new_term_months}
                  className="h-8 text-xs gap-1.5 border"
                >
                  {previewLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                  )}
                  {preview ? "Recalculate Preview" : "Generate Schedule Preview"}
                </Button>
              </div>

              {/* Live Preview Panel */}
              {preview && (
                <div className="rounded-lg border border-stone-200 bg-stone-50/70 p-3.5 space-y-3 shadow-inner">
                  <div className="flex items-center justify-between border-b border-stone-200 pb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Consolidated Loan Preview ({preview.interest_method})
                    </span>
                    <span className="text-[11px] font-semibold text-stone-500">
                      Rate: {preview.interest_rate}%
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="bg-white p-2 rounded-lg border border-stone-200/80 shadow-xs">
                      <span className="text-stone-500 text-[11px]">Remaining Old Debt</span>
                      <p className="font-semibold text-stone-800 text-sm mt-0.5">
                        {formatCurrency(preview.current_remaining_debt)}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-stone-200/80 shadow-xs">
                      <span className="text-stone-500 text-[11px]">Top-Up Cash</span>
                      <p className="font-semibold text-emerald-700 text-sm mt-0.5">
                        +{formatCurrency(preview.top_up_amount)}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-amber-200 shadow-xs bg-amber-50/40">
                      <span className="text-amber-800 font-medium text-[11px]">Separate Processing Fee</span>
                      <p className="font-semibold text-amber-900 text-sm mt-0.5">
                        {formatCurrency(preview.processing_fee)}
                      </p>
                    </div>

                    <div className="bg-white p-2 rounded-lg border border-emerald-200 shadow-xs bg-emerald-50/30">
                      <span className="text-emerald-800 font-medium text-[11px]">New Principal Base</span>
                      <p className="font-semibold text-emerald-900 text-sm mt-0.5">
                        {formatCurrency(preview.new_consolidated_principal)}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-stone-200/80 shadow-xs">
                      <span className="text-stone-500 text-[11px]">New Monthly Due</span>
                      <p className="font-semibold text-primary text-sm mt-0.5">
                        {formatCurrency(preview.new_monthly_payment)}
                      </p>
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-stone-200/80 shadow-xs">
                      <span className="text-stone-500 text-[11px]">Total Interest</span>
                      <p className="font-semibold text-stone-800 text-sm mt-0.5">
                        {formatCurrency(preview.new_total_interest)}
                      </p>
                      {Number(preview.carried_interest) > 0 && (
                        <span className="text-[10px] text-stone-500">
                          incl. {formatCurrency(preview.carried_interest)} old interest
                        </span>
                      )}
                    </div>
                    <div className="bg-white p-2 rounded-lg border border-stone-200/80 shadow-xs col-span-2 sm:col-span-1">
                      <span className="text-stone-500 text-[11px]">Total Repayable</span>
                      <p className="font-semibold text-stone-800 text-sm mt-0.5">
                        {formatCurrency(preview.new_total_repayable)}
                      </p>
                    </div>
                  </div>

                  {/* Flat rate: old unpaid interest is carried, never dropped */}
                  {Number(preview.carried_interest) > 0 && (
                    <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5 text-[11px] text-sky-900 space-y-1">
                      <p className="font-semibold">Owed straight after this top-up</p>
                      <div className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-0.5 tabular-nums">
                        <span>Principal still owed on the old loan</span>
                        <span className="text-right">{formatCurrency(Number(preview.new_consolidated_principal) - Number(preview.top_up_amount))}</span>
                        <span>Old interest still owed (flat rate, carried over)</span>
                        <span className="text-right">{formatCurrency(preview.carried_interest)}</span>
                        <span>Top-up cash</span>
                        <span className="text-right">{formatCurrency(preview.top_up_amount)}</span>
                        <span className="font-semibold border-t border-sky-200 pt-0.5">Total owed now</span>
                        <span className="text-right font-semibold border-t border-sky-200 pt-0.5">
                          {formatCurrency(Number(preview.current_remaining_debt) + Number(preview.top_up_amount))}
                        </span>
                      </div>
                      <p className="text-sky-800/80">
                        The old interest is spread over the new instalments as interest. It is not added to principal, so no new interest is charged on it.
                      </p>
                    </div>
                  )}

                  {/* Processing Fee Notice */}
                  <div className="flex items-start gap-2 text-[11px] bg-amber-50/70 border border-amber-200/80 rounded-lg p-2.5 text-amber-900">
                    <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold">
                        Separate Processing Fee: {formatCurrency(preview.processing_fee)}
                      </span>
                      <p className="text-amber-800 text-[11px] mt-0.5">
                        {preview.processing_fee_note}. Tracked strictly in Loan Processing Fees and payable separately.
                      </p>
                    </div>
                  </div>

                  {/* Schedule Accordion */}
                  <div className="pt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowSchedule(!showSchedule)}
                      className="w-full justify-between text-xs h-8 hover:bg-stone-200/60"
                    >
                      <span>New Installments Breakdown ({preview.schedule?.length} periods)</span>
                      {showSchedule ? (
                        <ChevronUp className="h-3.5 w-3.5 text-stone-500" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-stone-500" />
                      )}
                    </Button>

                    {showSchedule && (
                      <div className="mt-2 max-h-48 overflow-y-auto rounded-lg border border-stone-200 bg-white">
                        <table className="w-full text-[11px] text-left">
                          <thead className="bg-stone-50 text-stone-600 font-semibold border-b border-stone-200 sticky top-0">
                            <tr>
                              <th className="py-1.5 px-2">#</th>
                              <th className="py-1.5 px-2">Due Date</th>
                              <th className="py-1.5 px-2 text-right">Principal</th>
                              <th className="py-1.5 px-2 text-right">Interest</th>
                              <th className="py-1.5 px-2 text-right">Total Due</th>
                              <th className="py-1.5 px-2 text-right">Balance</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100 font-mono">
                            {preview.schedule?.map((row, idx) => (
                              <tr key={idx} className="hover:bg-stone-50/50">
                                <td className="py-1 px-2 font-sans text-stone-500">{idx + 1}</td>
                                <td className="py-1 px-2 font-sans text-stone-700">{row.due_date}</td>
                                <td className="py-1 px-2 text-right text-stone-800 font-medium">
                                  {formatCurrency(row.principal_due)}
                                </td>
                                <td className="py-1 px-2 text-right text-stone-600">
                                  {formatCurrency(row.interest_due)}
                                </td>
                                <td className="py-1 px-2 text-right font-semibold text-stone-900">
                                  {formatCurrency(row.total_due)}
                                </td>
                                <td className="py-1 px-2 text-right text-stone-600">
                                  {formatCurrency(row.balance_after)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="notes" className="text-xs text-stone-700">
                  Notes / Reason
                </Label>
                <Field
                  as="textarea"
                  id="notes"
                  name="notes"
                  placeholder="Optional audit reason for this top-up..."
                  className="w-full px-3 py-2 text-xs border border-stone-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 min-h-[55px]"
                />
              </div>

              <DialogFooter className="pt-3 border-t border-stone-100 gap-2 sm:gap-0">
                <Button variant="outline" type="button" onClick={handleClose} disabled={loading} className="h-9 text-xs">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading || !values.top_up_amount || !values.new_term_months || !values.payment_method}
                  className="h-9 text-xs gap-1.5"
                >
                  {loading ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Disbursing Top-Up...
                    </>
                  ) : (
                    "Confirm & Disburse Top-Up"
                  )}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
