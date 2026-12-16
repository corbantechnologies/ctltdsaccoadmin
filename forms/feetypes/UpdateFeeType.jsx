"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateFeeType } from "@/services/feetypes";
import { useFetchGLAccounts } from "@/hooks/glaccounts/actions";
import { Field, Form, Formik } from "formik";
import FeeScheduleFields, { FEE_SCHEDULE_DEFAULTS, cleanFeeValues, feeScheduleValues } from "@/components/fees/FeeScheduleFields";
import React, { useState } from "react";
import toast from "react-hot-toast";

const UpdateFeeTypeModal = ({ isOpen, onClose, refetchFeeTypes, feeType }) => {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();
  const { data: glAccounts, isLoading: isLoadingGL } = useFetchGLAccounts();

  if (!feeType) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Update Fee Type: {feeType?.name}</DialogTitle>
        </DialogHeader>
        <Formik
          initialValues={{
            name: feeType?.name || "",
            amount: feeType?.amount || "",
            can_exceed_limit: feeType?.can_exceed_limit ?? false,
            is_transferable: feeType?.is_transferable ?? false,
            refundable_on_exit: feeType?.refundable_on_exit ?? false,
            is_active: feeType?.is_active ?? true,
            gl_account: feeType?.gl_account || "",
            ...feeScheduleValues(feeType),
          }}
          enableReinitialize={true}
          onSubmit={async (values) => {
            setLoading(true);
            try {
              await updateFeeType(feeType?.reference, cleanFeeValues(values), token);
              toast?.success("Fee type updated successfully!");
              onClose();
              refetchFeeTypes();
            } catch (error) {
              toast?.error("Failed to update fee type!");
            } finally {
              setLoading(false);
            }
          }}
        >
          {({ values, setFieldValue }) => (
            <Form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">
                  Name
                </Label>
                <Field
                  as={Input}
                  id="name"
                  name="name"
                  className="border-stone-300 "
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">
                  Amount
                </Label>
                <Field
                  as={Input}
                  type="number"
                  id="amount"
                  name="amount"
                  className="border-stone-300 "
                  required
                />
              </div>

              <FeeScheduleFields />

              <div className="space-y-2">
                <Label htmlFor="gl_account">
                  GL Account
                </Label>
                <Select
                  value={values.gl_account}
                  onValueChange={(value) => setFieldValue("gl_account", value)}
                // disabled={true}
                >
                  <SelectTrigger className="w-full bg-stone-50">
                    <SelectValue placeholder="Select GL Account" />
                  </SelectTrigger>
                  <SelectContent>
                    {glAccounts?.map((acc) => (
                      <SelectItem key={acc.id || acc.reference} value={acc.name}>
                        {acc.name} ({acc.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="can_exceed_limit"
                  checked={values.can_exceed_limit}
                  onCheckedChange={(checked) =>
                    setFieldValue("can_exceed_limit", checked)
                  }
                />
                <Label htmlFor="can_exceed_limit">
                  Can exceed amount limit?
                </Label>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox
                  id="is_transferable"
                  checked={values.is_transferable}
                  onCheckedChange={(checked) => setFieldValue("is_transferable", checked)}
                />
                <div>
                  <Label htmlFor="is_transferable">Share capital (transferable)</Label>
                  <p className="text-xs text-stone-500">Members can transfer what they paid to another member, e.g. when they leave.</p>
                </div>
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox
                  id="refundable_on_exit"
                  checked={values.refundable_on_exit}
                  onCheckedChange={(checked) => setFieldValue("refundable_on_exit", checked)}
                />
                <div>
                  <Label htmlFor="refundable_on_exit">Refunded when a member leaves</Label>
                  <p className="text-xs text-stone-500">For refundable deposits. Leave off for membership fees.</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="is_active"
                  checked={values.is_active}
                  onCheckedChange={(checked) =>
                    setFieldValue("is_active", checked)
                  }
                />
                <Label htmlFor="is_active">
                  Is Active?
                </Label>
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                >
                  Cancel
                </Button>
                <Button variant="outline"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Updating..." : "Update"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
};


export default UpdateFeeTypeModal;
