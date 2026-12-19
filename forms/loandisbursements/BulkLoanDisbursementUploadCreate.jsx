"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUploadLoanDisbursements, downloadLoanDisbursementsTemplate } from "@/services/loandisbursements";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import CsvUploadCard, { CsvField, CSV_FIELD } from "@/components/general/CsvUploadCard";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";
import BulkUploadResult, { BulkUploadDateHint, hasBulkCounts, toastBulkResult } from "@/components/general/BulkUploadResult";

function BulkLoanDisbursementUpload({ onBatchSuccess }) {
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [result, setResult] = useState(null);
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
            await downloadLoanDisbursementsTemplate(token);
            toast.success("Template downloaded successfully!");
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

            const data = await bulkUploadLoanDisbursements(formData, token);
            setResult(data);
            if (!toastBulkResult(data, "disbursements")) toast.success("Upload complete.");
            clearFile();
            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Upload error:", error.response?.data);
            const data = error?.response?.data;
            if (hasBulkCounts(data)) {
                setResult(data);
                toastBulkResult(data, "disbursements");
            } else {
                toast.error(apiErrorMessage(error, "Failed to upload disbursements."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <CsvUploadCard
            title="Disburse approved loans from a file"
            description="Export pending disbursements to CSV, complete the payment methods, and upload here to fund multiple members at once."
            onTemplate={handleDownloadTemplate}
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

export default BulkLoanDisbursementUpload;
