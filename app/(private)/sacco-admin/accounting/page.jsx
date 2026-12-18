"use client";
import { downloadGLAccountsCsv } from "@/lib/glAccountsCsv";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { useFetchGLAccounts } from "@/hooks/glaccounts/actions";
import { useFetchJournalBatches } from "@/hooks/journalbatches/actions";
import { useFetchJournalEntries } from "@/hooks/journalentries/actions";
import CreateGLAccountModal from "@/forms/glaccounts/CreateGLAccount";
import UpdateGLAccountModal from "@/forms/glaccounts/UpdateGLAccount";
import JournalBatchDetails from "@/components/saccoadmin/accounting/JournalBatchDetails";
import BulkJournalBatchCreate from "@/forms/journalbatches/BulkJournalBatchCreate";
import BulkJournalBatchUploadCreate from "@/forms/journalbatches/BulkJournalBatchUploadCreate";
import LoadingSpinner from "@/components/general/LoadingSpinner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

import {
    Search,
    Filter,
    Plus,
    Eye,
    Pencil,
    BookOpen,
    List,
    Receipt,
    ChevronLeft,
    ChevronRight,
    Download,
    Fingerprint
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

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

export default function AccountingPage() {
    const [activeTab, setActiveTab] = useState("gl-accounts");

    // States for GL Accounts
    const [createGLOpen, setCreateGLOpen] = useState(false);
    const [editGL, setEditGL] = useState(null);
    const [glSearch, setGlSearch] = useState("");
    const { data: glAccounts, isLoading: isLoadingGL, refetch: refetchGL } = useFetchGLAccounts();

    const filteredGLAccounts = useMemo(() => {
        if (!glAccounts) return [];
        if (!glSearch) return glAccounts;
        const lower = glSearch.toLowerCase();
        return glAccounts.filter(acc => 
            (acc.name && acc.name.toLowerCase().includes(lower)) || 
            (acc.code && acc.code.toLowerCase().includes(lower)) || 
            (acc.category && acc.category.toLowerCase().includes(lower))
        );
    }, [glAccounts, glSearch]);

    // States for Journal Batches
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [batchDetailsOpen, setBatchDetailsOpen] = useState(false);
    const [batchViewMode, setBatchViewMode] = useState("list"); // "list", "form", "upload"
    const [batchSearch, setBatchSearch] = useState("");
    const [batchDateFrom, setBatchDateFrom] = useState("");
    const [batchDateTo, setBatchDateTo] = useState("");
    const [batchCurrentPage, setBatchCurrentPage] = useState(1);
    const batchItemsPerPage = 100;

    const batchParams = useMemo(() => ({
        page: batchCurrentPage,
        page_size: batchItemsPerPage,
        search: batchSearch || undefined,
        start_date: batchDateFrom || undefined,
        end_date: batchDateTo || undefined,
    }), [batchCurrentPage, batchItemsPerPage, batchSearch, batchDateFrom, batchDateTo]);

    const { data: batchesData, isLoading: isLoadingBatches, refetch: refetchBatches } = useFetchJournalBatches(batchParams);

    const journalBatches = batchesData?.results || [];
    const totalBatchCount = batchesData?.count || 0;
    const totalBatchPages = Math.ceil(totalBatchCount / batchItemsPerPage) || 1;

    // States for Journal Entries
    const [page, setPage] = useState(1);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedGL, setSelectedGL] = useState("all");
    const [selectedBatchFilter, setSelectedBatchFilter] = useState("all");
    const [entryDateFrom, setEntryDateFrom] = useState("");
    const [entryDateTo, setEntryDateTo] = useState("");

    const params = useMemo(() => ({
        page,
        search: searchQuery || undefined,
        account: selectedGL !== "all" ? selectedGL : undefined,
        batch: selectedBatchFilter !== "all" ? selectedBatchFilter : undefined,
        start_date: entryDateFrom || undefined,
        end_date: entryDateTo || undefined,
    }), [page, searchQuery, selectedGL, selectedBatchFilter, entryDateFrom, entryDateTo]);

    const { data: entriesData, isLoading: isLoadingEntries } = useFetchJournalEntries(params);

    const entries = entriesData?.results || [];

    const totalEntries = entriesData?.count || 0;
    const totalPages = Math.ceil(totalEntries / 10); // Assuming page_size=10

    return (
        <div className="space-y-6 w-full overflow-x-hidden">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-xl font-semibold tracking-tight text-stone-900 flex items-center gap-2">
                        <BookOpen className="w-6 h-6 text-[var(--accent)]" />
                        Accounting Dashboard
                    </h1>
                    <p className="text-stone-500 text-sm">
                        Manage General Ledger, Journal Batches and Entries
                    </p>
                </div>
                <div className="flex gap-2">
                    {activeTab === "gl-accounts" && (
                        <Button variant="outline"
                            onClick={() => setCreateGLOpen(true)}
                            className="flex items-center gap-2"
                        >
                            <Plus className="w-4 h-4" />
                            New GL Account
                        </Button>
                    )}
                    {/* <Button variant="outline" className="flex items-center gap-2">
                        <Download className="w-4 h-4" />
                        Export
                    </Button> */}
                </div>
            </div>

            <Tabs defaultValue="gl-accounts" value={activeTab} onValueChange={setActiveTab} className="w-full max-w-full">
                <TabsList className="mb-4">
                    <TabsTrigger value="gl-accounts">
                        <List className="w-4 h-4" />
                        GL Accounts
                    </TabsTrigger>
                    <TabsTrigger value="journal-batches">
                        <Receipt className="w-4 h-4" />
                        Journal Batches
                    </TabsTrigger>
                    <TabsTrigger value="journal-entries">
                        <Fingerprint className="w-4 h-4" />
                        Journal Entries
                    </TabsTrigger>
                </TabsList>

                {/* GL ACCOUNTS TAB */}
                <TabsContent value="gl-accounts" className="max-w-full overflow-hidden">
                    <Card className="shadow-sm border-none w-full">
                        <CardHeader className="bg-white border-b rounded-t p-4 md:p-6">
                            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <CardTitle className="text-lg font-semibold">Chart of Accounts</CardTitle>
                                    <CardDescription>All general ledger accounts configured in the system</CardDescription>
                                </div>
                                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
                                    <div className="relative w-full sm:w-auto">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
                                        <Input
                                            placeholder="Search GL accounts..."
                                            className="pl-9 w-full sm:w-[250px] h-9 text-xs"
                                            value={glSearch}
                                            onChange={(e) => setGlSearch(e.target.value)}
                                        />
                                    </div>
                                    <Button variant="outline" size="sm" disabled={!glAccounts?.length}
                                        onClick={() => downloadGLAccountsCsv(glAccounts)}
                                        className="h-9 text-xs w-full sm:w-auto">
                                        <Download className="w-4 h-4 mr-1" /> Download CSV
                                    </Button>
                                    {glSearch && (
                                        <Button variant="ghost" size="sm" onClick={() => setGlSearch("")} className="h-9 text-xs text-[var(--accent)] w-full sm:w-auto">
                                            Clear
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 overflow-auto max-h-[calc(100vh-320px)] relative">
                            {isLoadingGL ? (
                                <TableSkeleton rows={5} cols={5} />
                            ) : filteredGLAccounts?.length > 0 ? (
                                <Table>
                                    <TableHeader className="sticky top-0 bg-stone-50 z-10 shadow-sm">
                                        <TableRow className="border-b-0">
                                            <TableHead className="text-xs">ACCOUNT NAME</TableHead>
                                            <TableHead className="text-xs">CODE</TableHead>
                                            <TableHead className="text-xs">CATEGORY</TableHead>
                                            <TableHead className="text-xs">BALANCE</TableHead>
                                            <TableHead className="text-xs">ACTION</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredGLAccounts.map((acc) => (
                                            <TableRow key={acc.id || acc.reference} className="hover:bg-stone-50/50 transition-colors">
                                                <TableCell className="font-medium text-stone-700">{acc.name}</TableCell>
                                                <TableCell className="text-stone-500 font-mono">{acc.code}</TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="capitalize text-[10px]">
                                                        {acc.category?.toLowerCase()}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell className="font-semibold text-stone-900 font-mono">
                                                    KES {Number(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-1">
                                                        <Link href={`/sacco-admin/accounting/${acc.reference}`} target="_blank">
                                                            <Button variant="ghost" size="sm" className="text-[var(--accent)] flex items-center gap-1 group">
                                                                <Eye className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                                                                View
                                                            </Button>
                                                        </Link>
                                                        <Button variant="ghost" size="sm" className="flex items-center gap-1 text-stone-600" onClick={() => setEditGL(acc)}>
                                                            <Pencil className="w-3.5 h-3.5" />
                                                            Edit
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            ) : (
                                <div className="p-12 text-center">
                                    <p className="text-stone-500 italic">No GL accounts found.</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* JOURNAL BATCHES TAB */}
                <TabsContent value="journal-batches" className="max-w-full overflow-hidden">
                    <Card className="shadow-sm border-none w-full">
                        <CardHeader className="bg-white border-b rounded-t p-4 md:p-6">
                            <div className="flex flex-col 2xl:flex-row justify-between items-start 2xl:items-center gap-4">
                                <div>
                                    <CardTitle className="text-lg font-semibold">Journal Batches</CardTitle>
                                    <CardDescription>Overview of transaction batches</CardDescription>
                                </div>
                                <div className="flex flex-col xl:flex-row gap-3 items-stretch xl:items-center w-full xl:w-auto mt-4 md:mt-0">
                                    {batchViewMode === "list" && (
                                        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2 w-full xl:w-auto">
                                            <div className="relative w-full sm:w-auto">
                                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
                                                <Input
                                                    placeholder="Search batches..."
                                                    className="pl-9 w-full sm:w-[180px] h-9 text-xs"
                                                    value={batchSearch}
                                                    onChange={(e) => {
                                                        setBatchSearch(e.target.value);
                                                        setBatchCurrentPage(1);
                                                    }}
                                                />
                                            </div>
                                            <div className="flex flex-row items-center gap-2 w-full sm:w-auto">
                                                <Input
                                                    type="date"
                                                    title="From Date"
                                                    className="w-full sm:w-[130px] h-9 text-xs flex-1 sm:flex-none"
                                                    value={batchDateFrom}
                                                    onChange={(e) => {
                                                        setBatchDateFrom(e.target.value);
                                                        setBatchCurrentPage(1);
                                                    }}
                                                />
                                                <span className="text-xs text-stone-500 shrink-0">to</span>
                                                <Input
                                                    type="date"
                                                    title="To Date"
                                                    className="w-full sm:w-[130px] h-9 text-xs flex-1 sm:flex-none"
                                                    value={batchDateTo}
                                                    onChange={(e) => {
                                                        setBatchDateTo(e.target.value);
                                                        setBatchCurrentPage(1);
                                                    }}
                                                />
                                            </div>
                                            {(batchSearch || batchDateFrom || batchDateTo) && (
                                                <Button variant="ghost" size="sm" onClick={() => {
                                                    setBatchSearch("");
                                                    setBatchDateFrom("");
                                                    setBatchDateTo("");
                                                    setBatchCurrentPage(1);
                                                }} className="h-9 text-xs text-[var(--accent)] w-full sm:w-auto">
                                                    Clear
                                                </Button>
                                            )}
                                        </div>
                                    )}
                                    <div className="flex bg-stone-100 p-1 rounded w-full sm:w-fit xl:ml-auto overflow-x-auto no-scrollbar justify-start items-center">
                                        <button
                                            onClick={() => setBatchViewMode("list")}
                                        className={`whitespace-nowrap px-4 py-1.5 text-xs font-semibold rounded transition-all ${batchViewMode === "list" ? "bg-white text-[var(--accent)] shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
                                    >
                                        List View
                                    </button>
                                    <button
                                        onClick={() => setBatchViewMode("form")}
                                        className={`whitespace-nowrap px-4 py-1.5 text-xs font-semibold rounded transition-all ${batchViewMode === "form" ? "bg-white text-[var(--accent)] shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
                                    >
                                        Bulk Form
                                    </button>
                                    <button
                                        onClick={() => setBatchViewMode("upload")}
                                        className={`whitespace-nowrap px-4 py-1.5 text-xs font-semibold rounded transition-all ${batchViewMode === "upload" ? "bg-white text-[var(--accent)] shadow-sm" : "text-stone-500 hover:text-stone-700"}`}
                                    >
                                        Bulk Upload
                                    </button>
                                    </div>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 overflow-auto max-h-[calc(100vh-320px)] min-h-[300px] relative">
                            {isLoadingBatches ? (
                                <TableSkeleton rows={5} cols={6} />
                            ) : batchViewMode === "list" ? (
                                <>
                                    {totalBatchCount > 0 ? (
                                        <Table>
                                            <TableHeader className="sticky top-0 bg-stone-50 z-10 shadow-sm">
                                                <TableRow className="border-b-0">
                                                    <TableHead className="text-xs">BATCH CODE</TableHead>
                                                    <TableHead className="text-xs">DESCRIPTION</TableHead>
                                                    <TableHead className="text-xs">POSTING DATE</TableHead>
                                                    <TableHead className="text-xs">STATUS</TableHead>
                                                    <TableHead className="text-xs text-right">ENTRIES</TableHead>
                                                    <TableHead className="text-xs text-right">ACTION</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {journalBatches.map((batch) => (
                                                    <TableRow key={batch.id || batch.reference} className="hover:bg-stone-50/50 transition-colors">
                                                        <TableCell className="font-semibold text-stone-700">{batch.code}</TableCell>
                                                        <TableCell className="text-stone-500 max-w-xs truncate">{batch.description}</TableCell>
                                                        <TableCell className="text-stone-500">
                                                            {batch.posting_date ? format(new Date(batch.posting_date), "MMM d, yyyy") : "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant={batch.posted ? "success" : "secondary"} className="text-[10px]">
                                                                {batch.posted ? "Posted" : "Draft"}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right font-medium">{batch.entries?.length || 0}</TableCell>
                                                        <TableCell className="text-right">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-[var(--accent)]"
                                                                onClick={() => {
                                                                    setSelectedBatch(batch);
                                                                    setBatchDetailsOpen(true);
                                                                }}
                                                            >
                                                                <Eye className="w-4 h-4" />
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <div className="p-12 text-center text-stone-500 italic">No journal batches available.</div>
                                    )}
                                </>
                            ) : null}

                            {batchViewMode === "form" && (
                                <div className="p-6">
                                    <BulkJournalBatchCreate
                                        onBatchSuccess={() => {
                                            setBatchViewMode("list");
                                            refetchBatches();
                                        }}
                                    />
                                </div>
                            )}

                            {batchViewMode === "upload" && (
                                <div className="p-6">
                                    <BulkJournalBatchUploadCreate
                                        onBatchSuccess={() => {
                                            setBatchViewMode("list");
                                            refetchBatches();
                                        }}
                                    />
                                </div>
                            )}
                        </CardContent>

                        {/* Pagination Controls for Batches */}
                        {batchViewMode === "list" && totalBatchCount > 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-stone-200">
                                <div className="text-sm text-stone-500 font-medium">
                                    Showing <span className="text-stone-900">{journalBatches.length}</span> of <span className="text-stone-900">{totalBatchCount}</span> batches
                                </div>
                                <div className="flex items-center gap-2 order-1 sm:order-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={batchCurrentPage === 1}
                                        onClick={() => setBatchCurrentPage(p => Math.max(1, p - 1))}
                                        className="h-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-1" />
                                        Prev
                                    </Button>
                                    <div className="flex items-center px-4 text-xs font-semibold text-stone-700 bg-white border rounded h-8">
                                        Page {batchCurrentPage} of {totalBatchPages}
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={batchCurrentPage >= totalBatchPages}
                                        onClick={() => setBatchCurrentPage(p => p + 1)}
                                        className="h-8"
                                    >
                                        Next
                                        <ChevronRight className="w-4 h-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>
                </TabsContent>

                {/* JOURNAL ENTRIES TAB */}
                <TabsContent value="journal-entries" className="max-w-full overflow-hidden">
                    <Card className="shadow-sm border-none w-full">
                        <CardHeader className="bg-white border-b rounded-t p-4 md:p-6">
                            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                                <div>
                                    <CardTitle className="text-lg font-semibold">Journal Entries</CardTitle>
                                    <CardDescription>Detailed list of all ledger entries</CardDescription>
                                </div>
                                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 mt-4 xl:mt-0 w-full xl:w-auto">
                                    <div className="relative w-full sm:w-auto">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-stone-500" />
                                        <Input
                                            placeholder="Search code or account..."
                                            className="pl-9 w-full sm:w-[160px] h-9 text-xs"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                        />
                                    </div>
                                    <div className="flex items-center gap-2 w-full sm:w-auto">
                                        <Input
                                            type="date"
                                            title="From Date"
                                            className="w-full sm:w-[130px] h-9 text-xs flex-1 sm:flex-none"
                                            value={entryDateFrom}
                                            onChange={(e) => setEntryDateFrom(e.target.value)}
                                        />
                                        <span className="text-xs text-stone-500 shrink-0">to</span>
                                        <Input
                                            type="date"
                                            title="To Date"
                                            className="w-full sm:w-[130px] h-9 text-xs flex-1 sm:flex-none"
                                            value={entryDateTo}
                                            onChange={(e) => setEntryDateTo(e.target.value)}
                                        />
                                    </div>
                                    <Select value={selectedGL} onValueChange={setSelectedGL}>
                                        <SelectTrigger className="w-full sm:w-[150px] h-9 text-xs">
                                            <Filter className="w-3 h-3 mr-2 text-stone-500 shrink-0" />
                                            <SelectValue placeholder="GL Account" className="truncate" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Accounts</SelectItem>
                                            {glAccounts?.map(acc => (
                                                <SelectItem key={acc.id || acc.reference} value={acc.name}>{acc.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Select value={selectedBatchFilter} onValueChange={setSelectedBatchFilter}>
                                        <SelectTrigger className="w-full sm:w-[150px] h-9 text-xs">
                                            <Receipt className="w-3 h-3 mr-2 text-stone-500 shrink-0" />
                                            <SelectValue placeholder="Batch" className="truncate" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Batches</SelectItem>
                                            {journalBatches?.map(batch => (
                                                <SelectItem key={batch.id || batch.reference} value={batch.code}>{batch.code}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {(searchQuery || entryDateFrom || entryDateTo || selectedGL !== "all" || selectedBatchFilter !== "all") && (
                                        <Button variant="ghost" size="sm" onClick={() => {
                                            setSearchQuery("");
                                            setEntryDateFrom("");
                                            setEntryDateTo("");
                                            setSelectedGL("all");
                                            setSelectedBatchFilter("all");
                                            setPage(1);
                                        }} className="h-9 text-xs text-[var(--accent)] w-full sm:w-auto">
                                            Clear
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="p-0 overflow-auto max-h-[calc(100vh-320px)] relative">
                            {isLoadingEntries ? (
                                <TableSkeleton rows={5} cols={6} />
                            ) : entries.length > 0 ? (
                                <>
                                    <Table>
                                        <TableHeader className="sticky top-0 bg-stone-50 z-10 shadow-sm">
                                            <TableRow className="border-b-0">
                                                <TableHead className="text-xs">CODE</TableHead>
                                                <TableHead className="text-xs">ACCOUNT</TableHead>
                                                <TableHead className="text-xs text-right">DEBIT</TableHead>
                                                <TableHead className="text-xs text-right">CREDIT</TableHead>
                                                <TableHead className="text-xs">BATCH</TableHead>
                                                <TableHead className="text-xs">POSTING DATE</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {entries.map((entry) => (
                                                <TableRow key={entry.id || entry.reference} className="hover:bg-stone-50/50 transition-colors">
                                                    <TableCell className="font-medium text-stone-600">{entry.code}</TableCell>
                                                    <TableCell className="font-semibold text-stone-800">{entry.account}</TableCell>
                                                    <TableCell className="text-right font-mono text-stone-900 font-semibold">
                                                        {Number(entry.debit) > 0 ? Number(entry.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                                                    </TableCell>
                                                    <TableCell className="text-right font-mono text-stone-900 font-semibold">
                                                        {Number(entry.credit) > 0 ? Number(entry.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                                                    </TableCell>
                                                    <TableCell className="text-stone-500 font-mono text-xs">{entry.batch}</TableCell>
                                                    <TableCell className="text-stone-500">
                                                        {(() => {
                                                            const rawDate = entry.posting_date || entry.batch_details?.posting_date || journalBatches?.find(b => b.code === entry.batch)?.posting_date;
                                                            if (rawDate) {
                                                                return format(new Date(rawDate.includes("T") ? rawDate : `${rawDate}T00:00:00`), "MMM d, yyyy");
                                                            }
                                                            return entry.created_at ? format(new Date(entry.created_at), "MMM d, yyyy") : "-";
                                                        })()}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </>
                            ) : (
                                <div className="p-12 text-center text-stone-500 italic">No journal entries found matching filters.</div>
                            )}
                        </CardContent>

                        {/* Pagination */}
                        {!isLoadingEntries && entries.length > 0 && (
                            <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t bg-stone-50/30 gap-4 rounded-b">
                                <p className="text-xs text-stone-500 font-medium order-2 sm:order-1">
                                    Showing <span className="text-stone-900">{entries.length}</span> of <span className="text-stone-900">{totalEntries}</span> entries
                                </p>
                                <div className="flex items-center gap-2 order-1 sm:order-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page === 1}
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        className="h-8"
                                    >
                                        <ChevronLeft className="w-4 h-4 mr-1" />
                                        Prev
                                    </Button>
                                    <div className="flex items-center px-4 text-xs font-semibold text-stone-700 bg-white border rounded h-8">
                                        Page {page} of {totalPages || 1}
                                    </div>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={page >= totalPages}
                                        onClick={() => setPage(p => p + 1)}
                                        className="h-8"
                                    >
                                        Next
                                        <ChevronRight className="w-4 h-4 ml-1" />
                                    </Button>
                                </div>
                            </div>
                        )}
                    </Card>
                </TabsContent>
            </Tabs>

            {/* MODALS */}
            <CreateGLAccountModal
                isOpen={createGLOpen}
                onClose={() => setCreateGLOpen(false)}
                refetchGLAccounts={refetchGL}
            />

            <UpdateGLAccountModal
                isOpen={!!editGL}
                onClose={() => setEditGL(null)}
                refetchGLAccounts={refetchGL}
                glAccount={editGL}
            />

            <JournalBatchDetails
                isOpen={batchDetailsOpen}
                onClose={() => setBatchDetailsOpen(false)}
                batch={selectedBatch}
                refetch={refetchBatches}
            />
        </div>
    );
}
