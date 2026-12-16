"use client";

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { createSavingType } from "@/services/savingtypes";
import { useFetchGLAccounts } from "@/hooks/glaccounts/actions";
import { Field, Form, Formik } from "formik";
import { apiError } from "@/components/accounting/ui";
import SavingTypeRules, { SAVING_TYPE_RULE_DEFAULTS, savingTypeRuleValues } from "@/components/savings/SavingTypeRules";
import React, { useState } from "react";
import toast from "react-hot-toast";

const CreateSavingTypeModal = ({ isOpen, onClose, refetchSavingTypes }) => {
  const [loading, setLoading] = useState(false);
  const token = useAxiosAuth();
  const { data: glAccounts, isLoading: isLoadingGL } = useFetchGLAccounts();

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="">Create New Saving Type</DialogTitle>
        </DialogHeader>
        <Formik
          initialValues={{
            name: "",
            interest_rate: 0,
            can_guarantee: true,
            gl_account: "", //GL Account Name
            ...SAVING_TYPE_RULE_DEFAULTS,
          }}
          onSubmit={async (values) => {
                        try {
                            setLoading(true);
                            await createSavingType(values, token);
                            toast?.success("Saving type created successfully!");
                            onClose();
                            refetchSavingTypes();
                        } catch (error) {
                            toast?.error(apiError(error, "Failed to create saving type!"));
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
                <Label htmlFor="interest_rate">
                  Interest Rate (%)
                </Label>
                <Field
                  as={Input}
                  type="number"
                  id="interest_rate"
                  name="interest_rate"
                  className="border-stone-300 "
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gl_account">
                  GL Account
                </Label>
                <Select
                  value={values.gl_account}
                  onValueChange={(value) => setFieldValue("gl_account", value)}
                  disabled={isLoadingGL}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue
                      placeholder={
                        isLoadingGL ? "Loading..." : "Select GL Account"
                      }
                    />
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
                <Field
                  type="checkbox"
                  id="can_guarantee"
                  name="can_guarantee"
                  className="h-4 w-4 rounded border-stone-300 text-primary focus:ring-primary"
                />
                <Label htmlFor="can_guarantee">
                  Can be used as guarantee?
                </Label>
              </div>
              <SavingTypeRules />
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
                  disabled={loading || isLoadingGL}
                >
                  {loading ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </Form>
          )}
        </Formik>
      </DialogContent>
    </Dialog>
  );
};

export default CreateSavingTypeModal;
