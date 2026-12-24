"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import toast from "react-hot-toast";

// Shown on every bulk CSV upload that has a date column. Excel rewrites
// dates in the computer's own format when the file is saved; the API reads them.
export function BulkUploadDateHint() {
    return (
        <p className="text-[11px] text-stone-500">
            Dates can be DD/MM/YYYY (e.g. 31/01/2026) or YYYY-MM-DD (e.g. 2026-01-31). Dates changed by Excel are fine.
            A date like 05/03/2026 is read as 5 March.
        </p>
    );
}

// The API returns {success_count, error_count, errors: [...]}. Each error names
// its row (row / batch_identifier / index / reference) and has `error` (text)
// or `errors` (field -> messages).
function describe(item) {
    if (typeof item === "string") return item;
    const where =
        item.row != null ? `Row ${item.row}`
            : item.batch_identifier ? `Batch ${item.batch_identifier}`
                : item.index != null ? `Item ${item.index}`
                    : item.reference ? `Ref ${item.reference}`
                        : "";
    let message = item.error ?? "";
    if (!message && item.errors) {
        message = Object.entries(item.errors)
            .map(([field, msgs]) => `${field}: ${[].concat(msgs).join(" ")}`)
            .join("; ");
    }
    return where ? `${where}: ${message}` : String(message);
}

export function hasBulkCounts(data) {
    return data && typeof data === "object" && ("success_count" in data || "error_count" in data);
}

// In setup mode the API checks an upload but saves nothing until another
// admin approves it on the Setup Mode page. It answers 202 with staged: true.
export function isStaged(data) {
    return !!(data && typeof data === "object" && data.staged);
}

export function toastStaged(data, label) {
    const ok = data.success_count;
    toast.success(
        ok != null
            ? `Checked: ${ok} ${label} will be saved once the upload is approved on the Setup Mode page.`
            : "Checked. Nothing is saved until the upload is approved on the Setup Mode page.",
        { duration: 7000 }
    );
}

// The "waiting for approval" notice, for upload screens of their own.
export function StagedUploadNotice({ result, label = "rows" }) {
    const pathname = usePathname() || "";
    if (!isStaged(result)) return null;
    const base = pathname.startsWith("/superuser") ? "/superuser" : "/sacco-admin";
    const failed = result.error_count || 0;
    return (
        <div className="rounded-md border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900 space-y-1">
            <p className="font-semibold">Waiting for approval: nothing is saved yet</p>
            <p>
                Setup mode is on, so this upload was checked and stored.
                {result.success_count != null && <> {result.success_count} {label} will be saved once another admin approves it.</>}
                {failed > 0 && <> {failed} {failed === 1 ? "row has" : "rows have"} problems and will not be saved.</>}
            </p>
            <Link href={`${base}/setup-mode`} className="font-medium underline underline-offset-2">
                Open Setup Mode to approve or reject it
            </Link>
        </div>
    );
}

// Nothing saved and nothing failed: the file had no usable rows (often the wrong template).
const EMPTY_FALLBACK =
    "Nothing was saved: no row in this file had anything to record. Check that it is the template from this page and that the amount column is filled.";
export function emptyUploadMessage(data) {
    if (!data || (data.success_count || 0) !== 0 || (data.error_count || 0) !== 0) return null;
    if ((data.errors || []).length) return null;
    return typeof data.error === "string" && data.error ? data.error : EMPTY_FALLBACK;
}

// Toast for a finished upload. Returns true when the response had counts.
export function toastBulkResult(data, label) {
    if (isStaged(data)) {
        toastStaged(data, label);
        return true;
    }
    if (!hasBulkCounts(data)) return false;
    const empty = emptyUploadMessage(data);
    if (empty) {
        toast.error(empty, { duration: 10000 });
        return true;
    }
    const ok = data.success_count || 0;
    const failed = data.error_count || 0;
    if (failed && ok) toast.error(`${ok} ${label} saved, ${failed} failed. See the list below.`);
    else if (failed) toast.error(`No ${label} saved: ${failed} failed. See the list below.`);
    else toast.success(`${ok} ${label} saved.`);
    return true;
}

export function BulkErrorList({ result }) {
    const errors = result?.errors || [];
    if (!errors.length) return null;
    return (
        <ul className="list-disc pl-5 space-y-1 text-stone-700 break-words">
            {errors.map((item, i) => (
                <li key={i}>{describe(item)}</li>
            ))}
        </ul>
    );
}

export default function BulkUploadResult({ result }) {
    if (isStaged(result)) {
        return (
            <div className="space-y-2">
                <StagedUploadNotice result={result} />
                {(result.errors || []).length > 0 && (
                    <div className="rounded border border-amber-200 bg-amber-50 p-4 text-sm">
                        <p className="mb-1 font-semibold text-stone-800">Rows with problems (these will not be saved)</p>
                        <BulkErrorList result={result} />
                    </div>
                )}
            </div>
        );
    }
    if (!hasBulkCounts(result)) return null;
    const empty = emptyUploadMessage(result);
    if (empty) {
        return (
            <div className="rounded border border-red-200 bg-red-50 p-4 text-sm space-y-1">
                <p className="font-semibold text-red-800">Nothing was saved</p>
                <p className="text-stone-700 break-words">{empty}</p>
            </div>
        );
    }
    const errors = result.errors || [];
    const failed = result.error_count || 0;
    return (
        <div className={`rounded border p-4 text-sm space-y-2 ${failed ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
            <p className="font-semibold text-stone-800">
                {result.success_count || 0} saved, {failed} failed
            </p>
            {errors.length > 0 && (
                <ul className="list-disc pl-5 space-y-1 text-stone-700 break-words">
                    {errors.map((item, i) => (
                        <li key={i}>{describe(item)}</li>
                    ))}
                </ul>
            )}
            {failed > errors.length && (
                <p className="text-xs text-stone-500">Showing the first {errors.length} problems.</p>
            )}
        </div>
    );
}
