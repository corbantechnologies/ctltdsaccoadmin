"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUpdateSavingsDepositsCSV, downloadBulkUpdateTemplate } from "@/services/savingsdeposits";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import BulkUploadResult, { BulkUploadDateHint, hasBulkCounts, toastBulkResult } from "@/components/general/BulkUploadResult";

function BulkSavingDepositEditUpload({ onBatchSuccess }) {
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [result, setResult] = useState(null);
    const [depositType, setDepositType] = useState("");
    const fileInputRef = useRef(null);
    const token = useAxiosAuth();

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const selectedFile = e.target.files[0];
            if (selectedFile.type === "text/csv" || selectedFile.name.endsWith(".csv")) {
                setFile(selectedFile);
            } else {
                toast.error("Please select a valid CSV file.");
                e.target.value = null;
            }
        }
    };

    const clearFile = () => {
        setFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleDownloadTemplate = async () => {
        try {
            await downloadBulkUpdateTemplate(token, depositType);
            toast.success("Prefilled template downloaded successfully!");
        } catch (error) {
            toast.error("Failed to download template.");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!file) {
            toast.error("Please select a file first.");
            return;
        }

        try {
            setLoading(true);
            setResult(null);
            const formData = new FormData();
            formData.append("file", file);

            const data = await bulkUpdateSavingsDepositsCSV(formData, token);
            setResult(data);
            if (!toastBulkResult(data, "deposit dates")) toast.success("Upload complete.");
            clearFile();
            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Upload error:", error.response?.data);
            const data = error?.response?.data;
            if (hasBulkCounts(data)) {
                setResult(data);
                toastBulkResult(data, "deposit dates");
            } else {
                toast.error(error?.response?.data?.error || "Failed to update deposits.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-3xl mx-auto space-y-8 py-4">
            <div className="text-center space-y-2">
                <h2 className="text-2xl font-semibold text-emerald-800">Bulk Edit Deposit Dates (CSV)</h2>
                <p className="text-stone-500 text-sm max-w-lg mx-auto">
                    Download a prefilled template of existing deposits, edit the transaction dates, and upload to update them in bulk.
                </p>
            </div>

            <div className="bg-emerald-50 rounded p-6 border border-emerald-100 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-4">
                    <div className="bg-white p-3 rounded shadow-sm border border-emerald-50">
                        <Download className="w-6 h-6 text-emerald-600" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-stone-800 uppercase tracking-tighter">Deposit Template</p>
                        <p className="text-[11px] text-stone-500 font-medium italic">Pre-filled template with member account details.</p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <select
                        value={depositType}
                        onChange={(e) => setDepositType(e.target.value)}
                        className="px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60"
                    >
                        <option value="">All Deposit Types</option>
                        <option value="Opening Balance">Opening Balance</option>
                        <option value="Payroll Deduction">Payroll Deduction</option>
                        <option value="Group Deposit">Group Deposit</option>
                        <option value="Dividend Deposit">Dividend Deposit</option>
                        <option value="Member Deposit">Member Deposit</option>
                        <option value="Other">Other</option>
                    </select>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadTemplate}
                        className="border-emerald-600 text-emerald-600 hover:bg-emerald-600 hover:text-white"
                    >
                        Get Prefilled Template
                    </Button>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div
                    className={`border border-dashed rounded-lg p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${file
                        ? "border-emerald-500 bg-emerald-50/20"
                        : "border-stone-200 bg-white hover:border-emerald-500 hover:bg-emerald-50/5"
                        }`}
                    onClick={() => !file && fileInputRef.current?.click()}
                >
                    <Input
                        type="file"
                        accept=".csv"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        className="hidden"
                    />

                    {file ? (
                        <div className="flex flex-col items-center space-y-3 animate-in fade-in zoom-in-95">
                            <div className="p-4 bg-emerald-600 rounded text-white shadow-sm ring-4 ring-emerald-50">
                                <FileCheck className="w-8 h-8" />
                            </div>
                            <div className="space-y-1">
                                <p className="font-semibold text-lg text-stone-900 tracking-tight">{file.name}</p>
                                <p className="text-[10px] text-emerald-600 font-semibold uppercase tracking-[0.2em]">
                                    {(file.size / 1024).toFixed(2)} KB • BATCH READY
                                </p>
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    clearFile();
                                }}
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 h-8 mt-2 text-xs"
                            >
                                <X className="w-3.5 h-3.5 mr-1" /> Reset
                            </Button>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center space-y-2">
                            <div className="p-4 bg-stone-50 rounded text-emerald-500 border border-stone-100 shadow-sm">
                                <FileUp className="w-8 h-8" />
                            </div>
                            <div className="space-y-1">
                                <p className="font-semibold text-base text-stone-800 tracking-tight">
                                    Drop Deposit Manifest
                                </p>
                                <p className="text-xs text-stone-400 font-medium">
                                    Click here to upload your CSV file
                                </p>
                            </div>
                        </div>
                    )}
                </div>

                <div className="flex justify-center pt-2">
                    <Button
                        type="submit"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm active:scale-95 disabled:opacity-30"
                        disabled={loading || !file}
                    >
                        {loading ? "Processing Batch..." : "Execute Bulk Deposit"}
                    </Button>
                </div>
            </form>
            <BulkUploadDateHint />
            <BulkUploadResult result={result} />
        </div>
    );
}

export default BulkSavingDepositEditUpload;
