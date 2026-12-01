"use client"

import { useState } from "react";
import { postJournalBatch } from "@/services/journalbatches";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import toast from "react-hot-toast";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function JournalBatchDetails({ isOpen, onClose, batch, refetch }) {
    const [loading, setLoading] = useState(false);
    const token = useAxiosAuth();
    if (!isOpen || !batch) return null;

    const handlePost = async () => {
        try {
            setLoading(true);
            await postJournalBatch(batch.reference, token);
            toast.success("Journal batch posted successfully!");
            if (refetch) refetch();
            onClose();
        } catch (error) {
            console.error("Posting error:", error);
            toast.error(error?.response?.data?.message || "Failed to post journal batch.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-[2px] p-4 animate-in fade-in duration-200">
            <div
                className="bg-white rounded shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b bg-white">
                    <div className="space-y-1">
                        <div className="flex items-center gap-3">
                            <h2 className="text-xl font-semibold text-stone-900">
                                Batch Details: {batch.code}
                            </h2>
                            <Badge variant={batch.posted ? "success" : "secondary"} className="text-[10px] h-5 tracking-wider">
                                {batch.posted ? "Posted" : "Draft"}
                            </Badge>
                        </div>
                        <p className="text-sm text-stone-500 font-medium">
                            {batch.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-400 font-medium uppercase tracking-tight italic">
                            <span>Reference: <span className="text-stone-600 not-italic font-semibold">{batch.reference}</span></span>
                            <span>Posting Date: <span className="text-stone-600 not-italic font-semibold">{batch.posting_date}</span></span>
                        </div>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="w-10 transition-colors"
                    >
                        <X className="h-5 w-5 text-stone-500" />
                    </Button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-0 scrollbar-thin scrollbar-thumb-stone-200">
                    <Table>
                        <TableHeader className="sticky top-0 bg-stone-50 z-10 shadow-sm">
                            <TableRow className="border-b-0">
                                <TableHead className="text-xs">ENTRY CODE</TableHead>
                                <TableHead className="text-xs">ACCOUNT</TableHead>
                                <TableHead className="text-xs text-right">DEBIT</TableHead>
                                <TableHead className="text-xs text-right">CREDIT</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {batch.entries?.map((entry, idx) => (
                                <TableRow
                                    key={entry.id || entry.reference}
                                    className={`${idx % 2 === 0 ? "bg-white" : "bg-stone-50/30"} hover:bg-stone-50 transition-colors border-b-stone-100`}
                                >
                                    <TableCell className="text-xs font-semibold text-stone-600 font-mono">{entry.code}</TableCell>
                                    <TableCell className="">
                                        <div className="font-semibold text-stone-900 text-sm whitespace-nowrap">{entry.account}</div>
                                        <div className="text-[10px] text-stone-500 font-mono flex items-center gap-1.5 mt-0.5">
                                            <span className="w-1 h-1 rounded bg-stone-300"></span>
                                            {entry.account_details?.code || "No account code"}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right font-mono text-stone-900 font-semibold">
                                        {Number(entry.debit) > 0 ? Number(entry.debit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                                    </TableCell>
                                    <TableCell className="text-right font-mono text-stone-900 font-semibold">
                                        {Number(entry.credit) > 0 ? Number(entry.credit).toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {(!batch.entries || batch.entries.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-32 text-center text-stone-500 italic">
                                        No entries found in this batch.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {/* Footer */}

                
                <div className="bg-stone-50/80 p-4 border-t flex justify-end gap-3">
                    {!batch.posted && (
                        <Button variant="outline"
                            onClick={handlePost}
                            disabled={loading}
                            className="h-9 text-xs active:scale-95"
                        >
                            {loading ? "Posting..." : "Post Batch"}
                        </Button>
                    )}
                    <Button
                        onClick={onClose}
                        variant="outline"
                        className="text-stone-600 h-9 text-xs"
                    >
                        Close
                    </Button>
                </div>
            </div>

            {/* Backdrop click to close */}
            <div className="absolute inset-0 -z-10" onClick={onClose} />
        </div>
    );
}

