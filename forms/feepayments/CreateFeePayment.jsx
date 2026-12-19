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
} from "@/components/ui/page-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Field, Form, Formik } from "formik";
import { createFeePayment } from "@/services/feepayments";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import toast from "react-hot-toast";
import FeeAccountPicker, { payableFeeAccounts } from "@/components/feeaccounts/FeeAccountPicker";

function CreateFeePayment({ isOpen, onClose, refetchMember, accounts }) {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();
  const { data: paymentAccounts, isLoading: isLoadingPayment } = useFetchPaymentAccounts();

  const filteredAccounts = React.useMemo(() => payableFeeAccounts(accounts), [accounts]);

  const defaultFeeAccount = filteredAccounts.length === 1 ? filteredAccounts[0] : null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="">
            Pay Member Fee
          </DialogTitle>
        </DialogHeader>

        <Formik
          initialValues={{
            fee_account: defaultFeeAccount ? defaultFeeAccount.account_number : "",
            amount: defaultFeeAccount ? parseFloat(defaultFeeAccount.outstanding_balance) : 0,
            payment_method: "",
            transaction_status: "Completed",
            transaction_date: new Date().toISOString().split('T')[0],
            notes: "",
          }}
          onSubmit={async (values) => {
            if (!values.fee_account) {
              toast.error("Choose the member's fee account.");
              return;
            }
            setLoading(true);
            try {
              await createFeePayment(values, token);
              toast?.success("Fee payment logged successfully!");
              onClose();
              refetchMember();
            } catch (error) {
              toast?.error("Failed to log fee payment!");
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => {
            const selectedAccount = accounts?.find(a => a.account_number === values.fee_account);
            const isFullyPaid = selectedAccount ? parseFloat(selectedAccount.outstanding_balance) <= 0 : false;

            return (
            <Form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fee_account">
                  Select Fee Account
                </Label>
                <FeeAccountPicker
                  value={values.fee_account}
                  accounts={filteredAccounts}
                  onChange={(value) => {
                    setFieldValue("fee_account", value);
                    const selected = accounts?.find(a => a.account_number === value);
                    if (selected) {
                      setFieldValue("amount", parseFloat(selected.outstanding_balance));
                    }
                  }}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">
                  Amount to Pay
                </Label>
                <Field
                  as={Input}
                  type="number"
                  id="amount"
                  name="amount"
                  className="border-stone-300 "
                  placeholder="Enter amount"
                  required
                  min="0"
                  step="0.01"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="payment_method">
                  Payment Method
                </Label>
                <Select
                  value={values.payment_method}
                  onValueChange={(value) => setFieldValue("payment_method", value)}
                  disabled={isLoadingPayment}
                  required
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        isLoadingPayment ? "Loading..." : "Select payment method"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentAccounts?.map((method) => (
                      <SelectItem key={method.id || method.reference} value={method.name}>
                        {method.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="transaction_date">
                  Transaction Date
                </Label>
                <Field
                  as={Input}
                  type="date"
                  id="transaction_date"
                  name="transaction_date"
                  className="border-stone-300 "
                  placeholder="Enter transaction date"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">
                  Notes {isFullyPaid && <span className="text-red-500">*</span>}
                </Label>
                <Field
                  as={Textarea}
                  id="notes"
                  name="notes"
                  className="border-stone-300 min-h-[80px]"
                  placeholder="Enter notes (Required when exceeding fully paid amount)"
                  required={isFullyPaid}
                />
              </div>

              <DialogFooter>
                <Button
                  type="submit"
                  size={"sm"}
                  disabled={loading}
                  className="text-sm flex-1 sm:flex-none"
                >
                  {loading ? "Logging Payment..." : "Log Payment"}
                </Button>
              </DialogFooter>
            </Form>
            );
          }}
        </Formik>
      </DialogContent>
    </Dialog>
  );
}

export default CreateFeePayment;