"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useFetchLoanProducts } from "@/hooks/loanproducts/actions";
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
    HandCoins,
    Pencil,
    Copy,
    Plus,
    FileUp,
    ListFilter,
    Settings
} from "lucide-react";

import CreateLoanProductModal from "@/forms/loanproducts/CreateLoanProduct";
import UpdateLoanProductModal from "@/forms/loanproducts/UpdateLoanProduct";
import BulkLoanProductCreate from "@/forms/loanproducts/BulkLoanProductCreate";
import BulkLoanProductUploadCreate from "@/forms/loanproducts/BulkLoanProductUploadCreate";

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

export default function LoanProductsSetupPage() {
    const router = useRouter();
    const { data: myself } = useFetchMember();
    const {
        data: loanProducts,
        isLoading,
        refetch
    } = useFetchLoanProducts();

    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [selectedProduct, setSelectedProduct] = useState(null);
    const [duplicateSource, setDuplicateSource] = useState(null);

    return (
        <div className="w-full space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => router.push("/sacco-admin/setup")}
                        className="hover:bg-white text-stone-400 hover:text-[var(--accent)] transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5" />
                    </Button>
                    <div>
                        <h1 className="text-lg font-semibold text-stone-900 flex items-center gap-2">
                            <HandCoins className="w-6 h-6 text-[var(--accent)]" /> Loan Product Configuration
                        </h1>
                        <p className="text-stone-500 text-sm italic">
                            Establish loan types, interest computation methods, and risk fees.
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline"
                        onClick={() => setIsCreateModalOpen(true)}
                        className="text-xs"
                    >
                        <Plus className="w-4 h-4 mr-1.5" /> New Loan Scheme
                    </Button>
                </div>
            </div>

            {/* Content Tabs */}
            <Tabs defaultValue="list">
                <TabsList className="mb-4">
                    <TabsTrigger
                        value="list"
                    >
                        <ListFilter className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden sm:inline">Schemes</span>
                        <span className="sm:hidden">Schemes</span>
                    </TabsTrigger>
                    <TabsTrigger
                        value="bulk-create"
                    >
                        <Plus className="w-4 h-4 flex-shrink-0" />
                        <span className="hidden sm:inline">Bulk Entry</span>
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
                    <Card className="shadow-sm border-none overflow-hidden rounded">
                        <CardHeader className="bg-white border-b px-6 py-4">
                            <CardTitle className="text-lg font-semibold text-stone-800">Available Loan Facilities</CardTitle>
                            <CardDescription className="text-xs">System Registered Schemes: {loanProducts?.length || 0}</CardDescription>
                        </CardHeader>
                        <CardContent className="p-0">
                            <div className="overflow-x-auto">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Product Description</TableHead>
                                            <TableHead>Method</TableHead>
                                            <TableHead>Interest / Fee</TableHead>
                                            <TableHead>Ledger Tracking</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {isLoading ? (
                                            <TableRow>
                                                <TableCell colSpan={5} className="p-6">
                                                    <TableSkeleton rows={5} cols={5} />
                                                </TableCell>
                                            </TableRow>
                                        ) : loanProducts?.length > 0 ? (
                                            loanProducts.map((p) => (
                                                <TableRow key={p.reference} className="hover:bg-stone-50 transition-colors group border-b border-stone-50">
                                                    <TableCell>
                                                        {p.name}
                                                        {p.insurance_enabled && (
                                                            <span className="ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-100">
                                                                Insured{p.insurance_provider ? ` · ${p.insurance_provider}` : ""}
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {p.interest_method}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center justify-center gap-2">
                                                            <span className="text-sm font-semibold text-green-700 font-mono">{p.interest_rate}%</span>
                                                            <span className="text-stone-200">|</span>
                                                            {p.processing_fee_type === "Fixed" ? (
                                                                <span className="text-sm font-semibold text-amber-600 font-mono">KES {p.processing_fee_fixed_amount}</span>
                                                            ) : (
                                                                <span className="text-sm font-semibold text-amber-600 font-mono">{p.processing_fee}%</span>
                                                            )}
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        {p.gl_principal_asset}
                                                    </TableCell>
                                                    <TableCell>
                                                        {p.is_onboarding_only ? (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-700 border border-amber-200">
                                                                Onboarding Only
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-700 border border-green-100">
                                                                Active
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-stone-400 hover:text-[var(--accent)] hover:bg-white border-transparent hover:border-stone-200 border"
                                                            onClick={() => {
                                                                setSelectedProduct(p);
                                                                setIsUpdateModalOpen(true);
                                                            }}
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            title="Duplicate"
                                                            aria-label={`Duplicate ${p.name}`}
                                                            className="h-8 w-8 text-stone-400 hover:text-[var(--accent)] hover:bg-white border-transparent hover:border-stone-200 border"
                                                            onClick={() => setDuplicateSource(p)}
                                                        >
                                                            <Copy className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow>
                                                <TableCell colSpan={5} className="text-center h-48 text-stone-400 italic py-12">
                                                    No loan products found.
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
                <TabsContent value="bulk-create" className="animate-in fade-in zoom-in-95 duration-200">
                    <BulkLoanProductCreate onBatchSuccess={refetch} />
                </TabsContent>

                {/* Bulk Upload Tab */}
                <TabsContent value="bulk-upload" className="animate-in fade-in zoom-in-95 duration-200">
                    <BulkLoanProductUploadCreate onBatchSuccess={refetch} />
                </TabsContent>
            </Tabs>

            {/* Modals */}
            <CreateLoanProductModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                refetchLoanTypes={refetch}
            />
            <CreateLoanProductModal
                isOpen={!!duplicateSource}
                onClose={() => setDuplicateSource(null)}
                refetchLoanTypes={refetch}
                source={duplicateSource}
            />
            <UpdateLoanProductModal
                isOpen={isUpdateModalOpen}
                onClose={() => setIsUpdateModalOpen(false)}
                refetchLoanTypes={refetch}
                loanProduct={selectedProduct}
            />
        </div>
    );
}
