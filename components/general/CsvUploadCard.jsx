"use client";

import { useState } from "react";
import { UPLOAD_ACCEPT } from "@/lib/uploadFiles";
import { Button } from "@/components/ui/button";
import { Download, FileText, Upload, Wand2, X } from "lucide-react";
import ColumnMapper from "@/components/general/ColumnMapper";
import StepsHint from "@/components/general/StepsHint";
import { parseCsv } from "@/lib/csv";
import { SACCO_CONFIG } from "@/lib/sacco-config";

// Compact CSV import used by every bulk upload page:
// one card, step 1 gets the template, step 2 picks the file and imports it.
export const CSV_FIELD =
    "h-8 rounded-md border border-stone-300 bg-white px-2.5 text-sm text-stone-900 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]";

export function CsvField({ label, children }) {
    return (
        <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-stone-600">{label}</span>
            {children}
        </label>
    );
}

// The file row on its own, for dialogs that have their own buttons.
export function CsvFilePicker({ file, inputRef, onFileChange, onClear }) {
    return (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
            <input type="file" accept={UPLOAD_ACCEPT} ref={inputRef} onChange={onFileChange} className="hidden" />
            <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
                <FileText className="size-4" /> {file ? "Change file" : "Choose CSV or Excel file"}
            </Button>
            {file ? (
                <span className="inline-flex min-w-0 items-center gap-1.5 rounded-md bg-stone-100 px-2 py-1 text-xs text-stone-700">
                    <span className="max-w-[16rem] truncate font-medium">{file.name}</span>
                    <span className="text-stone-500">{(file.size / 1024).toFixed(1)} KB</span>
                    <button
                        type="button"
                        onClick={onClear}
                        className="rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-900"
                        aria-label="Remove file"
                    >
                        <X className="size-3.5" />
                    </button>
                </span>
            ) : (
                <span className="text-xs text-stone-500">No file chosen</span>
            )}
        </div>
    );
}

export default function CsvUploadCard({
    title,
    description,
    templateLabel = "Download template",
    onTemplate,
    templateFields,
    file,
    inputRef,
    onFileChange,
    onClear,
    onSubmit,
    loading,
    submitLabel = "Import",
    loadingLabel = "Importing...",
    steps,
    children,
}) {
    const [template, setTemplate] = useState(null);
    const [mapping, setMapping] = useState(false);

    // Remember the template the person downloads, so "Use my own file
    // layout" can fill it. Every template download goes through a Blob URL.
    const downloadTemplate = async () => {
        const original = window.URL.createObjectURL;
        let captured = null;
        window.URL.createObjectURL = (obj) => {
            if (obj instanceof Blob) captured = obj;
            return original.call(window.URL, obj);
        };
        try {
            await onTemplate();
        } finally {
            window.URL.createObjectURL = original;
        }
        if (captured && captured.size < 5 * 1024 * 1024) {
            try {
                const parsed = parseCsv(await captured.text());
                if (parsed.headers.length) setTemplate(parsed);
            } catch {
                // Not a CSV template (e.g. Excel); the mapper just won't offer to fill it.
            }
        }
    };

    const mapped = (newFile) => onFileChange?.({ target: { files: [newFile], value: "" } });

    return (
        <div className="w-full space-y-3">
            <form onSubmit={onSubmit} className="rounded-lg border border-stone-200 bg-white shadow-sm">
                <div className="border-b border-stone-200 px-4 py-3">
                    <h2 className="text-sm font-semibold text-stone-900">{title}</h2>
                    {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
                    {(steps || onTemplate) && steps !== false && <div className="mt-2"><StepsHint steps={steps || undefined} /></div>}
                </div>
                <div className="grid gap-4 px-4 py-3 lg:grid-cols-2 lg:divide-x lg:divide-stone-200">
                    {onTemplate && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">1. Get the template</p>
                            <div className="flex flex-wrap items-end gap-2">
                                {templateFields}
                                <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
                                    <Download className="size-4" /> {templateLabel}
                                </Button>
                            </div>
                        </div>
                    )}
                    <div className={`space-y-2 ${onTemplate ? "lg:pl-4" : ""}`}>
                        <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                            {onTemplate ? "2. Upload the filled file" : "Upload file"}
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                            <CsvFilePicker file={file} inputRef={inputRef} onFileChange={onFileChange} onClear={onClear} />
                            <Button type="submit" size="sm" disabled={loading || !file} className="ml-auto">
                                <Upload className="size-4" /> {loading ? loadingLabel : submitLabel}
                            </Button>
                        </div>
                        {file && onTemplate && !mapping && SACCO_CONFIG.enableInsights && (
                            <button type="button" onClick={() => setMapping(true)}
                                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900">
                                <Wand2 className="size-3.5" /> My file is in a different layout
                            </button>
                        )}
                    </div>
                </div>
            </form>
            {mapping && file && (
                <ColumnMapper template={template} file={file} onMapped={mapped} onClose={() => setMapping(false)} />
            )}
            {children}
        </div>
    );
}
