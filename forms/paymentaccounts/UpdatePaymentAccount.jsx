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
import { Checkbox } from "@/components/ui/checkbox";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updatePaymentAccount } from "@/services/paymentaccounts";
import { Field, Form, Formik } from "formik";
import React, { useState } from "react";
import toast from "react-hot-toast";

const UpdatePaymentAccountModal = ({ isOpen, onClose, refetchPaymentAccounts, paymentAccount }) => {
    const [loading, setLoading] = useState(false);
    const token = useAxiosAuth();

    if (!paymentAccount) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Update Payment Account: {paymentAccount?.name}</DialogTitle>
                </DialogHeader>
                <Formik
                    initialValues={{
                        name: paymentAccount?.name || "",
                        is_active: paymentAccount?.is_active ?? true,
                    }}
                    onSubmit={async (values) => {
                        try {
                            setLoading(true);
                            await updatePaymentAccount(paymentAccount?.reference, values, token);
                            toast?.success("Payment Account updated successfully!");
                            onClose();
                            refetchPaymentAccounts();
                        } catch (error) {
                            toast?.error("Failed to update Payment Account!");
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
                                    className="border-stone-300"
                                    required
                                />
                            </div>
                            
                            <div className="space-y-2">
                                <Label>GL Account (Read-only)</Label>
                                <Input
                                    value={paymentAccount?.gl_account}
                                    className="bg-stone-50"
                                    disabled
                                />
                            </div>

                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_active"
                                    checked={values.is_active}
                                    onCheckedChange={(checked) => setFieldValue("is_active", checked)}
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

export default UpdatePaymentAccountModal;
