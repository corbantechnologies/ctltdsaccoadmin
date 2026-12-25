"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUploadJournalBatches, downloadJournalBatchesTemplate } from "@/services/journalbatches";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import CsvUploadCard, { CsvField, CSV_FIELD } from "@/components/general/CsvUploadCard";
import { NEW_ROWS_STEPS } from "@/components/general/StepsHint";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";
import BulkUploadResult, { BulkUploadDateHint, hasBulkCounts, toastBulkResult } from "@/components/general/BulkUploadResult";

function BulkJournalBatchUpload({ onBatchSuccess }) {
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
            await downloadJournalBatchesTemplate(token);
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

            const data = await bulkUploadJournalBatches(formData, token);
            setResult(data);
            if (!toastBulkResult(data, "journal batches")) toast.success("Upload complete.");
            clearFile();
            // Stay on this screen when some batches failed, so the list of problems stays visible.
            if (onBatchSuccess && !data?.error_count) onBatchSuccess();
        } catch (error) {
            console.error("Upload error:", error.response?.data);
            const data = error?.response?.data;
            if (hasBulkCounts(data)) {
                setResult(data);
                toastBulkResult(data, "journal batches");
            } else {
                toast.error(apiErrorMessage(error, "Failed to upload journal batches."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <CsvUploadCard
            steps={NEW_ROWS_STEPS}
            title="Import journal batches"
            description="Import multiple transaction batches at once using a CSV manifest."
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

export default BulkJournalBatchUpload;
