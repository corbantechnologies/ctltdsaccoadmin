"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { bulkUploadFeeTypes, downloadFeeTypesTemplate } from "@/services/feetypes";
import { FileUp, X, Download, FileCheck } from "lucide-react";
import CsvUploadCard, { CsvField, CSV_FIELD } from "@/components/general/CsvUploadCard";
import { NEW_ROWS_STEPS } from "@/components/general/StepsHint";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";

function BulkFeeTypeUpload({ onBatchSuccess }) {
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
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
            await downloadFeeTypesTemplate(token);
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
            const formData = new FormData();
            formData.append("file", file);

            await bulkUploadFeeTypes(formData, token);
            toast.success("Fee Types uploaded successfully!");
            clearFile();
            if (onBatchSuccess) onBatchSuccess();
        } catch (error) {
            console.error("Upload error:", error.response?.data);
            toast.error(apiErrorMessage(error, "Failed to upload fee types."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <CsvUploadCard
            steps={NEW_ROWS_STEPS}
            title="Import fee types"
            description="GL account names in the file must match exactly."
            onTemplate={handleDownloadTemplate}
            file={file}
            inputRef={fileInputRef}
            onFileChange={handleFileChange}
            onClear={clearFile}
            onSubmit={handleSubmit}
            loading={loading}
        ></CsvUploadCard>
    );
}

export default BulkFeeTypeUpload;
