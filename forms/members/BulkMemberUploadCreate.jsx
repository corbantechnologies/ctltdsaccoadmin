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
import { createBulkMembersUpload } from "@/services/members";
import { FileUp, X, CheckCircle2, Download } from "lucide-react";
import { useRouter } from "next/navigation";
import { CsvFilePicker } from "@/components/general/CsvUploadCard";
import React, { useState, useRef } from "react";
import toast from "react-hot-toast";
import { apiErrorMessage } from "@/lib/apiError";
import { isStaged, toastStaged } from "@/components/general/BulkUploadResult";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function BulkMemberUploadCreate({ closeModal, openModal }) {
    const [loading, setLoading] = useState(false);
    const [file, setFile] = useState(null);
    const [createdMembers, setCreatedMembers] = useState(null);
    const fileInputRef = useRef(null);
    const token = useAxiosAuth();
    const router = useRouter();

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

    const handleDownloadCSV = () => {
        if (!createdMembers || createdMembers.length === 0) return;
        const headers = ["Member No", "Name", "Email", "Phone", "Temporary Password"];
        const rows = createdMembers.map(m => [
            m.member_no,
            m.name,
            m.email || "",
            m.phone || "",
            m.temporary_password || ""
        ]);
        const csvContent = "data:text/csv;charset=utf-8," 
            + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `bulk_members_credentials.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Credentials downloaded!");
    };

    const handleDone = () => {
        setCreatedMembers(null);
        clearFile();
        closeModal();
        router.refresh();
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
            formData.append("csv_file", file);

            const response = await createBulkMembersUpload(formData, token);
            if (isStaged(response?.data)) {
                // Setup mode: checked, waiting for approval. Passwords come after approval.
                toastStaged({ success_count: response.data.created_count }, "members");
                closeModal();
                clearFile();
                return;
            }
            toast.success("Members uploaded successfully!");

            const members = response?.data?.created_members;
            if (members && members.length > 0) {
                setCreatedMembers(members);
            } else {
                closeModal();
                router.refresh();
                clearFile();
            }
        } catch (error) {
            console.log(error);
            toast.error(apiErrorMessage(error, "Failed to upload members."));
        } finally {
            setLoading(false);
        }
    };

    if (createdMembers) {
        return (
            <Dialog open={openModal} onOpenChange={handleDone}>
                <DialogContent className="w-full sm:max-w-2xl h-auto p-4 sm:p-6 bg-white overflow-y-auto max-h-[90vh]">
                    <DialogHeader className="text-center flex flex-col items-center">
                        <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <DialogTitle className="text-2xl font-semibold text-stone-900">
                            Bulk Import Complete!
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 my-4">
                        <p className="text-sm text-stone-500 text-center">
                            Successfully onboarded <strong>{createdMembers.length}</strong> members. Below are their generated credentials. Please download the CSV file to preserve them.
                        </p>

                        <div className="border rounded-lg overflow-hidden max-h-[40vh] overflow-y-auto">
                            <Table>
                                <TableHeader className="bg-stone-50">
                                    <TableRow>
                                        <TableHead>Member No</TableHead>
                                        <TableHead>Name</TableHead>
                                        <TableHead>Temporary Password</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {createdMembers.map((member, idx) => (
                                        <TableRow key={idx}>
                                            <TableCell className="font-mono text-xs">{member.member_no}</TableCell>
                                            <TableCell className="font-medium">{member.name}</TableCell>
                                            <TableCell className="font-mono text-xs font-semibold text-emerald-700">{member.temporary_password}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </div>

                    <DialogFooter className="flex flex-col sm:flex-row gap-3">
                        <Button
                            type="button"
                            onClick={handleDownloadCSV}
                            variant="outline"
                            className="w-full sm:w-auto"
                        >
                            <Download className="w-4 h-4 mr-2" /> Download CSV
                        </Button>
                        <Button variant="outline"
                            onClick={handleDone}
                            className="w-full sm:w-auto"
                        >
                            Done
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }

    return (
        <Dialog open={openModal} onOpenChange={closeModal}>
            <DialogContent className="w-full sm:max-w-xl h-auto p-4 sm:p-6 bg-white shrink-0">
                <DialogHeader>
                    <DialogTitle className="text-lg font-semibold">
                        Bulk Upload Members (CSV)
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-4">
                        <p className="text-sm text-stone-500">
                            Upload a CSV file containing member data. Ensure it has the correct headers: first_name, middle_name, last_name, member_no, email, gender, phone, payroll_number (optional). Leave email blank for members without one; they get a temporary password.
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
                            className="w-full sm:w-auto"
                        >
                            Cancel
                        </Button>
                        <Button variant="outline"
                            type="submit"
                            className="w-full sm:w-auto"
                            disabled={loading || !file}
                        >
                            {loading ? "Uploading..." : "Upload Members"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export default BulkMemberUploadCreate;