"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/page-dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { updateGLAccount } from "@/services/glaccounts";
import { Field, Form, Formik } from "formik";
import React, { useState } from "react";
import toast from "react-hot-toast";

const CATEGORIES = [
    { value: "ASSET", label: "Asset" },
    { value: "LIABILITY", label: "Liability" },
    { value: "EQUITY", label: "Equity" },
    { value: "REVENUE", label: "Revenue" },
    { value: "EXPENSE", label: "Expense" },
];

const UpdateGLAccountModal = ({ isOpen, onClose, refetchGLAccounts, glAccount }) => {
    const [loading, setLoading] = useState(false);
    const token = useAxiosAuth();

    if (!glAccount) return null;

    const hasTransactions = glAccount?.has_transactions || false;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Update GL Account: {glAccount?.name}</DialogTitle>
                </DialogHeader>
                <Formik
                    enableReinitialize
                    initialValues={{
                        name: glAccount?.name || "",
                        category: glAccount?.category || "",
                        code: glAccount?.code || "",
                        is_active: glAccount?.is_active ?? true,
                        is_current_account: glAccount?.is_current_account ?? true,
                    }}
                    onSubmit={async (values) => {
                        try {
                            setLoading(true);
                            // Send only what changed, so an unchanged category on an
                            // account with postings is never questioned.
                            const changed = Object.fromEntries(
                                Object.entries(values).filter(([k, v]) => v !== glAccount?.[k])
                            );
                            if (Object.keys(changed).length === 0) {
                                onClose();
                                return;
                            }
                            await updateGLAccount(glAccount?.reference, changed, token);
                            toast?.success("GL Account updated successfully!");
                            onClose();
                            refetchGLAccounts();
                        } catch (error) {
                            const d = error?.response?.data;
                            const why = d && typeof d === "object"
                                ? Object.values(d).flat().join(" ")
                                : "";
                            toast?.error(why || "Failed to update GL Account!");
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
                                <p className="text-xs text-muted-foreground">
                                    Renaming keeps every posting, saving type, fee type and loan product linked to this account.
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label>Category</Label>
                                <Select
                                    name="category"
                                    value={values.category}
                                    onValueChange={(value) => setFieldValue("category", value)}
                                    className="w-full"
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select category" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {CATEGORIES.map((category) => (
                                            <SelectItem key={category.value} value={category.value}>
                                                {category.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="code">Code</Label>
                                <Field
                                    as={Input}
                                    id="code"
                                    name="code"
                                    className="border-stone-300"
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

                            <div className="flex items-center space-x-2">
                                <Checkbox
                                    id="is_current_account"
                                    checked={values.is_current_account}
                                    onCheckedChange={(checked) => setFieldValue("is_current_account", checked)}
                                />
                                <Label htmlFor="is_current_account">
                                    Is Current Account?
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

export default UpdateGLAccountModal;