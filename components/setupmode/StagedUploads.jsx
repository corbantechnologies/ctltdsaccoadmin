"use client";

import { confirmToast } from "@/lib/confirm-toast";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Check, ChevronDown, ChevronRight, FileUp, Loader2, Undo2, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BulkErrorList } from "@/components/general/BulkUploadResult";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useStagedUpload, useStagedUploads } from "@/hooks/setupmode/actions";
import { decideStagedUpload } from "@/services/setupmode";

// Round 3 of setup mode: every bulk upload made while setup mode is on is
// checked and stored. Nothing is saved until another admin approves it here.
// An approved upload can be undone while setup mode is still on.

const TABLE =
  "w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200";
const THEAD = "border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500";
const TH = "whitespace-nowrap px-3 py-2 font-medium";
const TD = "px-3 py-2 align-top";
const INPUT =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200";

const STATUS = {
  awaiting: { label: "Waiting for approval", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "secondary" },
  undone: { label: "Undone", variant: "info" },
};

// The figures the API compares when the upload is approved.
const COUNT_LABELS = {
  success_count: "Rows ready",
  error_count: "Rows with problems",
  created_count: "Members ready",
  failed_count: "Rows with problems",
  rows: "Rows",
};

const when = (v) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";

const errorText = (err) => {
  const d = err?.response?.data;
  if (!d) return "Something went wrong. Please try again.";
  if (typeof d === "string") return d;
  if (d.problems) return `${d.detail} ${d.problems.join(" ")}`;
  if (d.detail) return d.detail;
  return Object.values(d).flat().join(" ");
};

function Counts({ summary }) {
  const items = Object.entries(summary || {}).filter(([k]) => k !== "status" && COUNT_LABELS[k]);
  if (!items.length) return null;
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {items.map(([k, v]) => (
        <span key={k}>
          <span className="text-stone-500">{COUNT_LABELS[k]}:</span>{" "}
          <span className="font-medium tabular-nums text-stone-900">{v}</span>
        </span>
      ))}
    </div>
  );
}

function Totals({ data }) {
  const t = data?.totals;
  if (!t || typeof t !== "object") return null;
  const fmt = (v) => `KES ${Number(v || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  return (
    <p className="text-sm text-stone-700">
      {t.outstanding_principal !== undefined && <>Outstanding principal {fmt(t.outstanding_principal)}</>}
      {t.outstanding_balance !== undefined && <> · Outstanding balance {fmt(t.outstanding_balance)}</>}
      {t.arrears !== undefined && <> · Arrears {fmt(t.arrears)}</>}
    </p>
  );
}

// Every row of the uploaded file, so the approver can check what they approve.
function FileRows({ file }) {
  const [onlyProblems, setOnlyProblems] = useState(false);
  if (!file) return null;
  if (!file.readable) return <p className="text-sm text-stone-500">{file.reason}</p>;
  const fmt = (v) => Number(v || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rows = onlyProblems ? file.rows.filter((r) => r.problem) : file.rows;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-700">
          <span className="font-medium text-stone-900">{file.row_count}</span> {file.row_count === 1 ? "row" : "rows"} in the file
          {file.totals?.map((t) => (
            <span key={t.column}>
              {" "}· {t.column} total <span className="font-medium tabular-nums text-stone-900">{fmt(t.total)}</span>
            </span>
          ))}
        </p>
        {file.problem_count > 0 && (
          <label className="flex items-center gap-2 text-xs text-stone-600">
            <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} />
            Only rows with problems ({file.problem_count})
          </label>
        )}
      </div>
      <div className="overflow-x-auto rounded-md border border-stone-200 bg-white">
        <table className={`${TABLE} text-xs`}>
          <thead className={`${THEAD} sticky top-0`}>
            <tr>
              <th className={TH}>#</th>
              {file.headers.map((h, i) => (
                <th key={i} className={TH}>{h}</th>
              ))}
              {file.problem_count > 0 && <th className={TH}>Problem</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.row} className={`border-b border-stone-100 ${r.problem ? "bg-amber-50" : ""}`}>
                <td className="px-3 py-1.5 tabular-nums text-stone-400">{r.row}</td>
                {r.cells.map((c, i) => (
                  <td key={i} className="whitespace-nowrap px-3 py-1.5 text-stone-800">{c}</td>
                ))}
                {file.problem_count > 0 && <td className="min-w-[14rem] px-3 py-1.5 text-amber-800">{r.problem}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {file.truncated && (
        <p className="text-xs text-stone-500">
          Showing the first {file.shown} of {file.row_count} rows. The totals above cover the whole file.
        </p>
      )}
    </div>
  );
}

function Detail({ upload, onDone }) {
  const token = useAxiosAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useStagedUpload(upload.id);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");
  const [mismatch, setMismatch] = useState(null);

  const act = async (action) => {
    if (action === "undo" && note.trim().length < 5) return toast.error("Say why this upload is being undone.");
    if (action === "approve" && !(await confirmToast("Save this upload for real?", { confirmLabel: "Approve and save" }))) return;
    if (action === "withdraw" && !(await confirmToast("Withdraw this upload? Nothing from it is saved. You can upload a corrected file afterwards.", { confirmLabel: "Withdraw upload", danger: true }))) return;
    if (action === "undo" && !(await confirmToast("Undo everything this upload saved? Payments are reversed and loans and members it added are removed.", { confirmLabel: "Undo upload", danger: true }))) return;
    setBusy(action);
    setMismatch(null);
    try {
      await decideStagedUpload(upload.id, action, note.trim(), token);
      toast.success(action === "approve" ? "Approved and saved." : action === "reject" ? "Rejected. Nothing was saved." : action === "withdraw" ? "Withdrawn. Nothing was saved." : "Upload undone.");
      qc.invalidateQueries({ queryKey: ["setup-mode"] });
      onDone?.();
    } catch (err) {
      if (err?.response?.status === 409 && err.response.data?.now) setMismatch(err.response.data);
      toast.error(errorText(err));
    } finally {
      setBusy("");
    }
  };

  if (isLoading || !data) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 text-sm text-stone-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading the upload…
      </div>
    );
  }
  const shown = data.status === "awaiting" ? data.preview : data.result || data.preview;

  return (
    <div className="space-y-3 bg-stone-50/60 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
        {data.status === "awaiting" ? "What the check found (nothing saved yet)" : "What was saved"}
      </p>
      <Counts summary={data.summary} />
      <Totals data={shown} />
      <FileRows file={data.file} />
      {(shown?.errors || []).length > 0 && (
        <div className="rounded border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="mb-1 font-medium text-stone-800">Rows with problems{data.status === "awaiting" ? " (these will not be saved)" : ""}</p>
          <BulkErrorList result={shown} />
        </div>
      )}
      {data.decision_note && <p className="text-sm text-stone-600">Note: {data.decision_note}</p>}
      {data.undo_summary?.reason && <p className="text-sm text-stone-600">Undone because: {data.undo_summary.reason}</p>}

      {mismatch && (
        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          The upload now gives a different result from when it was checked, so nothing was saved. Reject it and upload the file again.
        </div>
      )}

      {(data.can_decide || data.can_undo || data.can_withdraw) && (
        <div className="space-y-2 border-t border-stone-200 pt-3">
          <textarea
            rows={2}
            className={INPUT}
            placeholder={data.can_undo ? "Why is this upload being undone? (required)" : "Note (optional)"}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {data.can_decide && (
              <>
                <Button size="sm" disabled={!!busy} onClick={() => act("approve")}>
                  {busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Approve and save
                </Button>
                <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("reject")}>
                  <X className="h-4 w-4" /> Reject
                </Button>
              </>
            )}
            {data.can_withdraw && !data.can_decide && (
              <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("withdraw")}>
                {busy === "withdraw" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Withdraw my upload
              </Button>
            )}
            {data.can_undo && (
              <Button size="sm" variant="outline" disabled={!!busy} onClick={() => act("undo")}>
                {busy === "undo" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo2 className="h-4 w-4" />} Undo this upload
              </Button>
            )}
          </div>
        </div>
      )}
      {data.status === "awaiting" && !data.can_decide && data.cannot_decide_reason && (
        <p className="text-xs text-stone-500">{data.cannot_decide_reason}</p>
      )}
    </div>
  );
}

export default function StagedUploads({ sessionId, onlyWaiting = false }) {
  const { data: all = [], isLoading } = useStagedUploads(sessionId);
  // The Approvals page shows only what still waits.
  const uploads = onlyWaiting ? all.filter((u) => u.status === "awaiting") : all;
  const [open, setOpen] = useState(null);
  const waiting = uploads.filter((u) => u.status === "awaiting").length;

  return (
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <FileUp className="h-4 w-4 text-stone-500" /> Uploads
        </h2>
        {waiting > 0 ? <Badge variant="warning">{waiting} waiting for approval</Badge> : null}
      </div>
      <p className="px-4 pt-3 text-xs text-stone-500">
        While setup mode is on, bulk uploads are checked and stored here. Nothing is saved until another admin approves
        the upload. A SACCO with one admin can approve its own. An approved upload can be undone until setup mode closes.
      </p>
      {isLoading ? (
        <div className="flex items-center gap-2 px-4 py-4 text-sm text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading uploads…
        </div>
      ) : uploads.length === 0 ? (
        <p className="px-4 py-4 text-sm text-stone-500">{onlyWaiting ? "No uploads are waiting." : "No uploads yet in this session."}</p>
      ) : (
        // A list, not a table: the opened upload's details get the full
        // width on a phone instead of being squeezed into a table cell.
        <div className="mt-3 border-t border-stone-200">
          <div className="hidden grid-cols-[2rem_8rem_1fr_1fr_9rem_12rem] gap-3 bg-stone-50 px-2 py-2 text-[11px] font-medium uppercase tracking-wide text-stone-500 md:grid">
            <span /><span>Uploaded</span><span>Type</span><span>File</span><span>By</span><span>Status</span>
          </div>
          {uploads.map((u) => {
            const s = STATUS[u.status] || { label: u.status_label, variant: "secondary" };
            const isOpen = open === u.id;
            return (
              <div key={u.id} className="border-t border-stone-100">
                <button
                  type="button"
                  className="grid w-full grid-cols-[1.5rem_1fr] gap-x-2 gap-y-1 px-2 py-2.5 text-left text-sm hover:bg-stone-50 md:grid-cols-[2rem_8rem_1fr_1fr_9rem_12rem] md:items-center md:gap-3"
                  onClick={() => setOpen(isOpen ? null : u.id)}
                  aria-expanded={isOpen}
                >
                  <span className="row-span-3 pt-0.5 text-stone-400 md:row-span-1 md:pt-0">
                    {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                  </span>
                  <span className="whitespace-nowrap text-stone-500 md:text-stone-900">
                    {when(u.uploaded_at)}
                    <span className="md:hidden"> · {u.uploaded_by?.name}</span>
                  </span>
                  <span className="font-medium md:font-normal">{u.kind}</span>
                  <span className="hidden truncate md:block">{u.file_name}</span>
                  <span className="hidden truncate md:block">{u.uploaded_by?.name}</span>
                  <span className="flex flex-wrap items-center gap-2">
                    <Badge variant={s.variant}>{s.label}</Badge>
                    {u.decided_by && u.status !== "awaiting" && (
                      <span className="text-xs text-stone-500">by {u.decided_by.name}</span>
                    )}
                  </span>
                </button>
                {isOpen && <Detail upload={u} onDone={() => setOpen(null)} />}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

