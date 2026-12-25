"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUpdateSavingsDepositsCSV, downloadBulkUpdateTemplate } from "@/services/savingsdeposits";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import CsvUploadCard, { CsvField, CSV_FIELD } from "@/components/general/CsvUploadCard";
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
            if (isUploadFile(selectedFile)) {
                setFile(selectedFile);
            } else {
                toast.error("Please choose a CSV or Excel file (.csv, .xlsx, .xls).");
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
        <CsvUploadCard
            steps={["Download the template. It lists saved deposits with their current dates.", "Change only the dates that are wrong and save the file.", "Choose the file and import. Amounts are never changed here."]}
            title="Edit deposit dates from a file"
            description="Download a prefilled template of existing deposits, edit the transaction dates, and upload to update them in bulk."
            onTemplate={handleDownloadTemplate}
            templateFields={
                <>
                <CsvField label="Deposit type">
                    <select value={depositType}
                        onChange={(e) => setDepositType(e.target.value)} className={`${CSV_FIELD} w-48`}>
                        <option value="">All Deposit Types</option>
                        <option value="Opening Balance">Opening Balance</option>
                        <option value="Payroll Deduction">Payroll Deduction</option>
                        <option value="Group Deposit">Group Deposit</option>
                        <option value="Dividend Deposit">Dividend Deposit</option>
                        <option value="Member Deposit">Member Deposit</option>
                        <option value="Other">Other</option>
                    </select>
                </CsvField>
                </>
            }
            file={file}
            inputRef={fileInputRef}
            onFileChange={handleFileChange}
            onClear={clearFile}
            onSubmit={handleSubmit}
            loading={loading}
        >
            <BulkUploadDateHint />
            <BulkUploadResult result={result} />
        </CsvUploadCard>
    );
}

export default BulkSavingDepositEditUpload;
