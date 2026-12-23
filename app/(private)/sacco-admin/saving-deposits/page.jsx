"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useFetchSavings } from "@/hooks/savings/actions";
import { useFetchMember } from "@/hooks/members/actions";
import LoadingSpinner from "@/components/general/LoadingSpinner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    ArrowLeft,
    PiggyBank,
    Plus,
    FileUp,
    ListFilter,
    ChevronLeft,
    ChevronRight,
    Eye,
    TrendingUp,
    Wallet,
    CalendarClock,
  Undo2,
} from "lucide-react";

import CreateDepositAdmin from "@/forms/savingsdeposits/CreateDepositAdmin";
import PageActions from "@/components/general/PageActions";
import SavingsDepositsTable from "@/components/savings/SavingsDepositsTable";
import { useFetchSavingsDeposits } from "@/hooks/savingsdeposits/actions";

const TableSkeleton = ({ rows = 5, cols = 5 }) => {
    return (
        <div className="space-y-4 w-full animate-pulse p-4">
            {[...Array(rows)].map((_, i) => (
                <div key={i} className="flex gap-4 items-center py-2 border-b border-stone-100 last:border-0">
                    {[...Array(cols)].map((_, j) => (
                        <div key={j} className="h-6 bg-stone-100 rounded flex-1" />
                    ))}
                </div>
            ))}
        </div>
    );
};

export default function SavingDepositsPage() {
    const router = useRouter();
    const {
        data: savingsData,
        refetch
    } = useFetchSavings();

    const { data: depositsData, isLoading: isLoadingDeposits } = useFetchSavingsDeposits();

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState(null);

    const savings = savingsData?.results || savingsData || [];

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.back()}
                        className="hover:bg-white"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-lg font-semibold text-stone-900 flex items-center gap-2">
                            <PiggyBank className="w-6 h-6 text-[var(--accent)]" /> Deposits
                        </h1>
                        <p className="text-stone-500 text-sm font-medium">
                            Every savings deposit recorded, with its date and payment method.
                        </p>
                    </div>
                </div>
                <PageActions
                    items={[
                        { label: "Single Deposit", description: "One deposit for one member", icon: Wallet, onClick: () => setIsCreateModalOpen(true) },
                        { label: "Manual Batch", description: "Several deposits by filling in a form", icon: Plus, href: "/sacco-admin/saving-deposits/batch" },
                        { label: "CSV Import", description: "Deposits in bulk from a CSV file", icon: FileUp, href: "/sacco-admin/saving-deposits/upload" },
                        { label: "Fix Deposit Dates", description: "Correct dates of saved deposits from a CSV", icon: CalendarClock, href: "/sacco-admin/saving-deposits/edit-dates" },
                        { label: "Bulk Reversal", description: "Reverse many deposits at once", icon: Undo2, href: "/sacco-admin/reversals?type=savings_deposit" },
                        null,
                        { label: "Savings Accounts", description: "Balances by member", icon: PiggyBank, href: "/sacco-admin/saving-accounts" },
                    ]}
                />
            </div>

            <Card className="shadow-sm border-none bg-white rounded">
                <CardContent className="p-6">
                    {isLoadingDeposits ? (
                        <TableSkeleton rows={8} cols={5} />
                    ) : (
                        <SavingsDepositsTable deposits={depositsData} />
                    )}
                </CardContent>
            </Card>

            {/* Single Deposit Modal */}
            <CreateDepositAdmin
                isOpen={isCreateModalOpen}
                onClose={() => {
                    setIsCreateModalOpen(false);
                    setSelectedAccount(null);
                }}
                refetchMember={refetch}
                accounts={savings}
            />
        </div>
    );
}
