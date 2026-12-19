"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUploadFeePayments, downloadFeePaymentsTemplate } from "@/services/feepayments";
import { useFetchFeeTypes } from "@/hooks/feetypes/actions";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import CsvUploadCard, { CsvField, CSV_FIELD } from "@/components/general/CsvUploadCard";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";
import BulkUploadResult, { BulkUploadDateHint, hasBulkCounts, toastBulkResult } from "@/components/general/BulkUploadResult";

function BulkFeePaymentUpload({ onBatchSuccess }) {
    const getLastDayOfCurrentMonth = () => {
        const today = new Date();
        const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
        return lastDay.toISOString().split("T")[0];
    };

    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [result, setResult] = useState(null);
    const [selectedFeeType, setSelectedFeeType] = useState("");
    const [targetDate, setTargetDate] = useState(getLastDayOfCurrentMonth());
    const fileInputRef = useRef(null);
    const token = useAxiosAuth();
    const { data: feeTypes } = useFetchFeeTypes();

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
            await downloadFeePaymentsTemplate(token, selectedFeeType, targetDate);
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

            const data = await bulkUploadFeePayments(formData, token);
            setResult(data);
            if (!toastBulkResult(data, "fee payments")) toast.success("Upload complete.");
            clearFile();
            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Upload error:", error.response?.data);
            const data = error?.response?.data;
            if (hasBulkCounts(data)) {
                setResult(data);
                toastBulkResult(data, "fee payments");
            } else {
                toast.error(apiErrorMessage(error, "Failed to upload fee payments."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <CsvUploadCard
            title="Import fee payments"
            description="Import multiple fee payments at once using a CSV file."
            onTemplate={handleDownloadTemplate}
            templateFields={
                <>
                <CsvField label="Transaction date">
                    <input type="date" value={targetDate}
                                onChange={(e) => setTargetDate(e.target.value)} className={`${CSV_FIELD} w-40`} />
                </CsvField>
                <CsvField label="Fee type">
                    <select value={selectedFeeType}
                                onChange={(e) => setSelectedFeeType(e.target.value)} className={`${CSV_FIELD} w-48`}>
                                <option value="">-- All Fee Types --</option>
                                {feeTypes?.map((ft) => (
                                    <option key={ft.id || ft.reference} value={ft.name}>
                                        {ft.name}
                                    </option>
                                ))}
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

export default BulkFeePaymentUpload;
