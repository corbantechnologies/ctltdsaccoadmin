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
import { adjustSchedule } from "@/services/loanaccounts";
import toast from "react-hot-toast";

export default function AdjustScheduleModal({ isOpen, onClose, refetchLoan, loan }) {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();

  const isReducing = loan?.product_details?.interest_method === "Reducing";

  // Pre-fill reschedule_date with the last payment date (from the serializer).
  // The admin should confirm this is the correct anchor date before submitting.
  const lastPaymentDate = loan?.last_payment_date ?? "";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Adjust Repayment Schedule</DialogTitle>
          <DialogDescription>
            {isReducing
              ? "Reducing balance loans are fixed term only. Adjusting will regenerate the remaining schedule based on the new term and reschedule date."
              : "Flat rate loans allow adjusting the term months or setting a new monthly payment."}
          </DialogDescription>
        </DialogHeader>

        <Formik
          initialValues={{
            mode: "term",
            new_term_months: "",
            new_monthly_payment: "",
            reschedule_date: lastPaymentDate,
          }}
          enableReinitialize
          onSubmit={async (values) => {
            setLoading(true);
            const payload = {};
            if (isReducing || values.mode === "term") {
              payload.new_term_months = values.new_term_months;
            } else {
              payload.new_monthly_payment = values.new_monthly_payment;
            }
            // Only send reschedule_date if the admin has set one
            if (values.reschedule_date) {
              payload.reschedule_date = values.reschedule_date;
            }

            try {
              await adjustSchedule(loan.reference, payload, token);
              toast.success("Schedule adjusted successfully!");
              onClose();
              if (refetchLoan) refetchLoan();
              window.location.reload();
            } catch (error) {
              toast.error(error?.response?.data?.detail || "Failed to adjust schedule!");
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => (
            <Form className="space-y-4">
              {!isReducing && (
                <div className="space-y-2">
                  <Label>Adjustment Mode</Label>
                  <select
                    className="w-full px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                    value={values.mode}
                    onChange={(e) => setFieldValue("mode", e.target.value)}
                  >
                    <option value="term">Fixed Term (Change Months)</option>
                    <option value="payment">Fixed Payment (Change Monthly Amount)</option>
                  </select>
                </div>
              )}

              {(isReducing || values.mode === "term") ? (
                <div className="space-y-2">
                  <Label htmlFor="new_term_months">
                    New Term (Months)
                  </Label>
                  <Field
                    as={Input}
                    type="number"
                    id="new_term_months"
                    name="new_term_months"
                    placeholder="Enter new term in months"
                    required
                    className="border-stone-300"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="new_monthly_payment">
                    New Monthly Payment (KES)
                  </Label>
                  <Field
                    as={Input}
                    type="number"
                    id="new_monthly_payment"
                    name="new_monthly_payment"
                    placeholder="Enter new target monthly payment"
                    required
                    className="border-stone-300"
                  />
                </div>
              )}

              {/* Reschedule date — anchor for new schedule. Pre-filled with last payment date. */}
              <div className="space-y-2">
                <Label htmlFor="reschedule_date">
                  Effective Reschedule Date (Last Payment Date)
                </Label>
                <Field
                  as={Input}
                  type="date"
                  id="reschedule_date"
                  name="reschedule_date"
                  className="border-stone-300"
                />
                <p className="text-xs text-stone-500">
                  The first new installment falls one period after this date.
                  {lastPaymentDate
                    ? ` Pre-filled with last payment date (${lastPaymentDate}).`
                    : " Leave blank to use today's date."}
                </p>
              </div>

              <DialogFooter className="pt-4">
                <Button variant="outline" type="button" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Adjusting..." : "Adjust Schedule"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}
