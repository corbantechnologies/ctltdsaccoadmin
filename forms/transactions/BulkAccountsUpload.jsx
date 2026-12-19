"use client";

import { isUploadFile } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { createBulkCombinedUpdates } from "@/services/transactions";
import { FileUp, X, Loader2 } from "lucide-react";
import { CsvFilePicker } from "@/components/general/CsvUploadCard";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";
import BulkUploadResult, { BulkUploadDateHint, hasBulkCounts, toastBulkResult } from "@/components/general/BulkUploadResult";

function BulkAccountsUpload({ closeModal, openModal, onSuccess }) {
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

            const data = await createBulkCombinedUpdates(formData, token);
            setResult(data);
            if (!toastBulkResult(data, "rows")) toast.success("Upload complete.");
            closeModal();
            clearFile();
            if (onSuccess) onSuccess();
        } catch (error) {
            console.error("Bulk upload error:", error);
            const data = error?.response?.data;
            if (hasBulkCounts(data)) {
                setResult(data);
                toastBulkResult(data, "rows");
            } else {
                toast.error(apiErrorMessage(error, "Failed to upload accounts list."));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={openModal} onOpenChange={(open) => { if (!loading) closeModal(); }}>
            <DialogContent className="w-full sm:max-w-xl h-auto p-4 sm:p-6 bg-white shrink-0">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold">
                        Bulk Combined Accounts Upload (CSV)
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-4">
                        <p className="text-sm text-stone-500">
                            Upload a CSV file containing combined account updates. Make sure it matches the required schema before importing.
                        </p>

                        <CsvFilePicker file={file} inputRef={fileInputRef} onFileChange={handleFileChange} onClear={clearFile} />
                    </div>

                    <DialogFooter className="flex flex-col sm:flex-row gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                clearFile();
                                closeModal();
                            }}
                            disabled={loading}
                            className="w-full sm:w-auto"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            className="w-full sm:w-auto flex items-center justify-center gap-2"
                            disabled={loading || !file}
                        >
                            {loading ? (
                                <>
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    Uploading...
                                </>
                            ) : (
                                "Upload File"
                            )}
                        </Button>
                    </DialogFooter>
                </form>
                <BulkUploadResult result={result} />
            </DialogContent>
        </Dialog>
    );
}

export default BulkAccountsUpload;
