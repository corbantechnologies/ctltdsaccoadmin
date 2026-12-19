"use client";

import { Button } from "@/components/ui/button";
import { Plus, Trash2, Save } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkCreateFeePayments } from "@/services/feepayments";
import { useFetchFeeAccounts } from "@/hooks/feeaccounts/actions";
import { useFetchPaymentAccounts } from "@/hooks/paymentaccounts/actions";
import React, { useState, useMemo } from "react";
import toast from "react-hot-toast";
import FeeAccountPicker, { payableFeeAccounts } from "@/components/feeaccounts/FeeAccountPicker";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

function BulkFeePaymentCreate({ onBatchSuccess }) {
    const [loading, setLoading] = useState(false);
    const token = useAxiosAuth();

    const { data: feeAccounts, isLoading: isLoadingFees } = useFetchFeeAccounts();
    const { data: paymentAccounts, isLoading: isLoadingPayments } = useFetchPaymentAccounts();

    // Accounts a payment can go to (owed, can be overpaid, or monthly)
    const outstandingFees = useMemo(() => payableFeeAccounts(feeAccounts), [feeAccounts]);

    const emptyPayment = {
        fee_account: "", 
        amount: "",
        transaction_date: new Date().toISOString().split('T')[0],
        payment_method: "", 
        transaction_status: "Completed",
    };

    const [payments, setPayments] = useState([{ ...emptyPayment }]);

    const handleInputChange = (index, field, value) => {
        const newPayments = [...payments];
        newPayments[index][field] = value;

        // Auto-fill outstanding balance if needed
        if (field === "fee_account") {
            const selected = outstandingFees.find(acc => acc.account_number === value);
            if (selected) {
                newPayments[index].amount = selected.outstanding_balance;
            }
        }

        setPayments(newPayments);
    };

    const addPayment = () => {
        if (payments.length < 15) {
            setPayments([...payments, { ...emptyPayment }]);
        }
    };

    const removePayment = (indexToRemove) => {
        setPayments(payments.filter((_, index) => index !== indexToRemove));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);

            const invalidRow = payments.find(p => !p.fee_account || !p.amount || !p.payment_method);
            if (invalidRow) {
                toast.error("Please fill all required fields in each row.");
                setLoading(false);
                return;
            }

            await bulkCreateFeePayments({ fee_payments: payments }, token);
            toast.success("Fee payments processed successfully!");
            setPayments([{ ...emptyPayment }]);
            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Bulk fee payment error:", error.response?.data);
            toast.error(error.response?.data?.message || "Failed to process fee payments.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between pb-2">
                <div>
                    <h2 className="text-xl font-semibold text-stone-900">Manual Collection Batch</h2>
                    <p className="text-sm text-stone-500">Record multiple member fee payments across different categories.</p>
                </div>
                <Button 
                    variant="outline" 
                    type="button"
                    onClick={() => setPayments([{ ...emptyPayment }])} 
                    className="text-xs h-8"
                >
                    Clear All
                </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 gap-4">
                    {payments.map((pay, index) => (
                        <div key={index} className="p-4 border border-stone-100 rounded bg-white shadow-sm hover:shadow-sm transition-shadow relative group">
                            <div className="flex justify-between items-center mb-4">
                                <span className="text-xs font-semibold px-2 py-0.5 bg-stone-100 rounded text-stone-500 uppercase tracking-wider">
                                    Collection Entry #{index + 1}
                                </span>
                                {payments.length > 1 && (
                                    <Button 
                                        type="button" 
                                        onClick={() => removePayment(index)} 
                                        variant="ghost" 
                                        className="text-red-400 hover:text-red-600 p-1 h-auto opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </Button>
                                )}
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                                <div className="lg:col-span-4 space-y-1.5">
                                    <Label className="text-[11px] uppercase text-stone-500">Member Fee Account</Label>
                                    <FeeAccountPicker
                                        value={pay.fee_account}
                                        onChange={(val) => handleInputChange(index, "fee_account", val)}
                                        accounts={outstandingFees}
                                        disabled={isLoadingFees}
                                    />
                                </div>
                                <div className="lg:col-span-2 space-y-1.5">
                                    <Label className="text-[11px] uppercase text-stone-500">Amount</Label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 font-semibold text-[10px] uppercase">KES</span>
                                        <Input
                                            type="number"
                                            placeholder="0.00"
                                            value={pay.amount}
                                            onChange={(e) => handleInputChange(index, "amount", e.target.value)}
                                            className="h-9 pl-10 text-sm"
                                        />
                                    </div>
                                </div>
                                <div className="lg:col-span-3 space-y-1.5">
                                    <Label className="text-[11px] uppercase text-stone-500">Transaction Date</Label>
                                    <Input
                                        type="date"
                                        value={pay.transaction_date}
                                        onChange={(e) => handleInputChange(index, "transaction_date", e.target.value)}
                                        className="h-9 text-sm"
                                    />
                                </div>
                                <div className="lg:col-span-3 space-y-1.5">
                                    <Label className="text-[11px] uppercase text-stone-500">Payment Method</Label>
                                    <select
                                        value={pay.payment_method}
                                        onChange={(e) => handleInputChange(index, "payment_method", e.target.value)}
                                        className="w-full h-9 px-3 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                                        disabled={isLoadingPayments}
                                    >
                                        <option value="">Select method...</option>
                                        {paymentAccounts?.map(acc => (
                                            <option key={acc.reference} value={acc.name}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    ))}

                    {payments.length < 15 && (
                        <Button 
                            type="button" 
                            variant="outline" 
                            onClick={addPayment} 
                            className="w-full border-dashed border-2 text-stone-400 hover:text-[var(--accent)] hover:border-[var(--accent)] flex items-center justify-center gap-2 text-xs"
                        >
                            <Plus className="w-4 h-4" /> Add Another Entry
                        </Button>
                    )}
                </div>

                <div className="flex justify-end pt-4">
                    <Button variant="outline" 
                        type="submit" 
                        className="flex items-center gap-2"
                        disabled={loading}
                    >
                        {loading ? "Processing..." : <><Save className="w-4 h-4" /> Save Batch</>}
                    </Button>
                </div>
            </form>
        </div>
    );
}

export default BulkFeePaymentCreate;
