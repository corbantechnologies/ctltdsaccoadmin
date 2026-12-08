"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { AlertTriangle, CheckCircle2, ChevronDown, ClipboardCheck, MinusCircle, RefreshCw, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useSetupChecks } from "@/hooks/setupmode/actions";
import { closeSetupMode } from "@/services/setupmode";

const ICON = {
  pass: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
  warning: <AlertTriangle className="h-5 w-5 text-amber-500" />,
  fail: <XCircle className="h-5 w-5 text-red-600" />,
  skipped: <MinusCircle className="h-5 w-5 text-stone-400" />,
};
const BADGE = {
  pass: ["success", "Pass"],
  warning: ["warning", "Warning"],
  fail: ["destructive", "Fail"],
  skipped: ["secondary", "Skipped"],
};
const INPUT =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200";

const kes = (v) =>
  v == null || v === "" ? "" : `KES ${Number(v).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const errorText = (err) => {
  const d = err?.response?.data;
  if (!d) return "Something went wrong. Please try again.";
  return d.detail || (typeof d === "string" ? d : Object.values(d).flat().join(" "));
};

function Figures({ check }) {
  if (check.expected == null && check.actual == null) return null;
  return (
    <dl className="mt-2 grid grid-cols-3 gap-2 text-xs sm:max-w-md">
      {check.expected != null && (
        <div><dt className="text-stone-500">{check.key === "trial_balance" ? "Debits" : "Member records"}</dt><dd className="font-medium tabular-nums text-stone-800">{kes(check.expected)}</dd></div>
      )}
      {check.actual != null && (
        <div><dt className="text-stone-500">{check.key === "trial_balance" ? "Credits" : check.expected != null ? "GL" : "Total"}</dt><dd className="font-medium tabular-nums text-stone-800">{kes(check.actual)}</dd></div>
      )}
      {check.difference != null && (
        <div><dt className="text-stone-500">Difference</dt><dd className={`font-medium tabular-nums ${check.difference === "0.00" ? "text-stone-800" : "text-red-700"}`}>{kes(check.difference)}</dd></div>
      )}
    </dl>
  );
}

function Details({ rows }) {
  const [open, setOpen] = useState(false);
  if (!rows?.length) return null;
  return (
    <div className="mt-2">
      <button type="button" onClick={() => setOpen((v) => !v)} className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900">
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "" : "-rotate-90"}`} /> {open ? "Hide" : "Show"} {rows.length} {rows.length === 1 ? "line" : "lines"}
      </button>
      {open && (
        <div className="mt-1 max-h-64 overflow-auto rounded border border-stone-200">
          <table className="w-full text-left text-xs">
            <tbody>
              {rows.map((d, i) => (
                <tr key={i} className="border-b border-stone-100 last:border-0">
                  <td className="px-2 py-1.5 text-stone-800">
                    {d.label || d.account_number}
                    {d.member_no && <span className="text-stone-500"> · {d.member_no} · {d.product}</span>}
                    {d.gl_code && <span className="text-stone-500"> · GL {d.gl_code}</span>}
                  </td>
                  <td className="px-2 py-1.5 text-right tabular-nums text-stone-700">
                    {d.difference != null ? kes(d.difference) : d.amount != null ? kes(d.amount) : d.count != null ? d.count : ""}
                  </td>
                  <td className="px-2 py-1.5 text-stone-500">{d.needs || d.note || ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/**
 * The checks run before setup mode closes. A failing check blocks closing
 * unless the admin types a reason for it, which is kept in the session report.
 */
export default function ClosingChecklist({ canClose, adminBase = "/sacco-admin", onClosed }) {
  const token = useAxiosAuth();
  const qc = useQueryClient();
  const { data, isLoading, isError, isFetching, refetch } = useSetupChecks();
  const [reasons, setReasons] = useState({});
  const [note, setNote] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const checks = data?.checks || [];
  const fails = checks.filter((c) => c.status === "fail");
  const warnings = checks.filter((c) => c.status === "warning");
  const unexplained = fails.filter((c) => (reasons[c.key] || "").trim().length < 5);

  const close = async () => {
    setBusy(true);
    try {
      const overrides = Object.fromEntries(fails.map((c) => [c.key, (reasons[c.key] || "").trim()]));
      const closed = await closeSetupMode({ note: note.trim(), overrides }, token);
      toast.success("Setup mode is off. Member emails send again.");
      qc.invalidateQueries({ queryKey: ["setup-mode"] });
      onClosed?.(closed);
    } catch (err) {
      toast.error(errorText(err));
      if (err?.response?.data?.checks) refetch();
      setBusy(false);
      setConfirming(false);
    }
  };

  const fixHref = (path) => (path && adminBase !== "/sacco-admin" ? null : path);

  return (
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <ClipboardCheck className="h-4 w-4 text-stone-500" /> Closing checklist
        </h2>
        <div className="flex items-center gap-2">
          {!isLoading && !isError && (
            <span className="text-xs text-stone-500">
              {fails.length ? `${fails.length} failing` : "Nothing failing"}{warnings.length ? ` · ${warnings.length} to look at` : ""}
            </span>
          )}
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} /> Run again
          </Button>
        </div>
      </div>

      {isLoading ? <p className="px-4 py-6 text-sm text-stone-500">Running the checks...</p>
        : isError ? <p className="m-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not run the checks. Try again.</p>
        : (
          <ul className="divide-y divide-stone-100">
            {checks.map((c) => {
              const [variant, label] = BADGE[c.status] || ["secondary", c.status];
              const href = fixHref(c.fix);
              return (
                <li key={c.key} className="flex gap-3 px-4 py-3">
                  <span className="mt-0.5 shrink-0">{ICON[c.status]}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-medium text-stone-900">{c.title}</p>
                      <Badge variant={variant}>{label}</Badge>
                      {href && c.status !== "pass" && c.status !== "skipped" && (
                        <Link href={href} className="text-xs font-medium text-[var(--primary)] hover:underline">Fix this</Link>
                      )}
                    </div>
                    <p className="mt-0.5 text-sm text-stone-600">{c.summary}</p>
                    <Figures check={c} />
                    <Details rows={c.details} />
                    {c.status === "fail" && canClose && (
                      <div className="mt-2">
                        <label className="mb-1 block text-xs font-medium text-stone-600" htmlFor={`why-${c.key}`}>
                          To close anyway, say why (kept in the session report)
                        </label>
                        <input id={`why-${c.key}`} className={INPUT} value={reasons[c.key] || ""}
                          onChange={(e) => setReasons((r) => ({ ...r, [c.key]: e.target.value }))}
                          placeholder="Difference is a 2019 write-off, accountant to journal" />
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

      {canClose ? (
        <div className="space-y-3 border-t border-stone-200 bg-stone-50 px-4 py-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="sm-note">Closing note (optional)</label>
            <textarea id="sm-note" rows={2} className={INPUT} value={note} onChange={(e) => setNote(e.target.value)}
              placeholder="Balances checked against the old ledger" />
          </div>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-stone-700">
                {fails.length ? `Close with ${fails.length} failing ${fails.length === 1 ? "check" : "checks"}? ` : ""}Member emails will send again from now on.
              </span>
              <Button onClick={close} disabled={busy}>{busy ? "Closing..." : "Yes, close setup mode"}</Button>
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={() => setConfirming(true)} disabled={isLoading || isError || unexplained.length > 0}>
                Close setup mode
              </Button>
              {unexplained.length > 0 && (
                <span className="text-sm text-stone-600">
                  Fix the failing {unexplained.length === 1 ? "check" : "checks"}, or give a reason for each, to close.
                </span>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="border-t border-stone-200 bg-stone-50 px-4 py-3 text-sm text-stone-600">A SACCO admin reviews the checklist and closes setup mode.</p>
      )}
    </section>
  );
}
