"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useFetchGLAccounts } from "@/hooks/glaccounts/actions";
import { useFetchMember } from "@/hooks/members/actions";
import LoadingSpinner from "@/components/general/LoadingSpinner";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
    Building2,
    Pencil,
    Plus,
    FileUp,
    ListFilter,
    Download
} from "lucide-react";
import { downloadGLAccountsCsv } from "@/lib/glAccountsCsv";

import CreateGLAccountModal from "@/forms/glaccounts/CreateGLAccount";
import UpdateGLAccountModal from "@/forms/glaccounts/UpdateGLAccount";
import BulkGLAccountCreate from "@/forms/glaccounts/BulkGLAccountCreate";
import BulkGLAccountUploadCreate from "@/forms/glaccounts/BulkGLAccountUploadCreate";
import CashCodesPanel, { useCashCodes } from "@/components/glaccounts/CashCodesPanel";

const TableSkeleton = ({ rows = 5, cols = 6 }) => {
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

export default function GLAccountsSetupPage() {
    const router = useRouter();
    const { data: myself } = useFetchMember();
    const {
        data: glaccounts,
        isLoading,
        refetch
    } = useFetchGLAccounts();

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [newCode, setNewCode] = useState("");
    const cashCodes = new Set(useCashCodes().map((c) => c.code));

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.push("/sacco-admin/setup")}
                        className="hover:bg-white"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-stone-900 flex items-center gap-2">
                            <Building2 className="w-6 h-6 text-[var(--accent)]" /> GL Accounts Setup
                        </h1>
                        <p className="text-stone-500 text-sm">
                            Manage your General Ledger chart of accounts and batch operations.
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline"
                        disabled={!glaccounts?.length}
                        onClick={() => downloadGLAccountsCsv(glaccounts)}
                        className="text-xs"
                    >
                        <Download className="w-4 h-4 mr-1" /> Download CSV
                    </Button>
                    <Button variant="outline"
                        onClick={() => { setNewCode(""); setIsCreateModalOpen(true); }}
                        className="text-xs"
                    >
                        <Plus className="w-4 h-4 mr-1" /> Add Single Account
                    </Button>
                </div>
            </div>

            <CashCodesPanel
                glaccounts={glaccounts || []}
                onAdd={(code) => { setNewCode(code); setIsCreateModalOpen(true); }}
                onEdit={(acc) => { setSelectedAccount(acc); setIsUpdateModalOpen(true); }}
            />

            {/* Main Content Tabs */}
            <Tabs defaultValue="list" className="w-full">
                <TabsList className="mb-4">
                    <TabsTrigger
                        value="list"
                    >
                        <ListFilter className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden sm:inline">List View</span>
                        <span className="sm:hidden">List</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="bulk-create"
                    >
                        <Plus className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden sm:inline">Bulk Form</span>
                        <span className="sm:hidden">Bulk</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="bulk-upload"
                    >
                        <FileUp className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden md:inline">Bulk Upload</span>
                        <span className="md:hidden">Upload</span>
                    </TabsTrigger>
                </TabsList>

                {/* List Tab */}
                <TabsContent value="list" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <Card className="shadow-sm border-none">
                        <CardHeader className="bg-white border-b rounded-t px-6 py-4">
                            <CardTitle className="text-lg font-semibold">Configured GL Accounts</CardTitle>
                            <CardDescription className="text-xs">A comprehensive list of all your current ledger accounts.</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="bg-stone-50/50">
                                            <TableHead className="text-xs text-stone-500">Account Name</TableHead>
                                            <TableHead className="text-xs text-stone-500">Code</TableHead>
                                            <TableHead className="text-xs text-stone-500">Category</TableHead>
                                            <TableHead className="text-xs text-stone-500">Status</TableHead>
                                            <TableHead className="text-xs text-stone-500">Type</TableHead>
                                            <TableHead className="text-xs text-stone-500 text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={6} className="p-6">
                                                    <TableSkeleton rows={5} cols={6} />
                                                </TableCell>
                                            </TableRow>
                                        ) : glaccounts?.length > 0 ? (
                                            glaccounts.map((acc) => (
                                                <TableRow key={acc.reference} className="hover:bg-stone-50 transition-colors group">
                                                    <TableCell className="font-medium">{acc.name}</TableCell>
                                                    <TableCell className="font-mono text-stone-600">
                                                        {acc.code}
                                                        {cashCodes.has(String(acc.code)) && (
                                                            <span className="ml-2 rounded-full bg-emerald-50 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-emerald-700">Cash</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="">
                                                        <span className={`px-2 py-1 rounded text-[10px] font-semibold uppercase tracking-wider ${acc.category === "ASSET" ? "bg-blue-50 text-blue-700" :
                                                            acc.category === "LIABILITY" ? "bg-amber-50 text-amber-700" :
                                                                acc.category === "EQUITY" ? "bg-purple-50 text-purple-700" :
                                                                    acc.category === "REVENUE" ? "bg-green-50 text-green-700" :
                                                                        "bg-rose-50 text-rose-700"
                                                                }`}>
                                                            {acc.category}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-1.5">
                                                            <div className={`w-1.5 h-1.5 rounded ${acc.is_active ? "bg-green-500" : "bg-stone-300"}`} />
                                                            <span className={`text-[11px] font-semibold ${acc.is_active ? "text-green-700" : "text-stone-500"}`}>
                                                                {acc.is_active ? "ACTIVE" : "INACTIVE"}
                                                            </span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-[11px] text-stone-500 italic">
                                                        {acc.is_current_account ? "Current Account" : "Standard"}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-stone-400 hover:text-[var(--accent)] hover:bg-white border-transparent hover:border-stone-100 border"
                                                            onClick={() => {
                                                                setSelectedAccount(acc);
                                                                setIsUpdateModalOpen(true);
                                                            }}
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-center h-48 text-stone-400">
                                                    No GL accounts found. Use the buttons above to create some.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Bulk Form Tab */}
                <TabsContent value="bulk-create" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <Card className="shadow-sm border-none bg-transparent">
                        <CardContent className="p-0">
                            <BulkGLAccountCreate onBatchSuccess={refetch} />
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* Bulk Upload Tab */}
                <TabsContent value="bulk-upload" className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <BulkGLAccountUploadCreate onBatchSuccess={refetch} />
                </TabsContent>
            </Tabs>

            {/* Existing Modals */}
            <CreateGLAccountModal
                key={newCode || "new"}
                initialCode={newCode}
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                refetchGLAccounts={refetch}
            />
            <UpdateGLAccountModal
                isOpen={isUpdateModalOpen}
                onClose={() => setIsUpdateModalOpen(false)}
                refetchGLAccounts={refetch}
                glAccount={selectedAccount}
            />
        </div>
    );
}
