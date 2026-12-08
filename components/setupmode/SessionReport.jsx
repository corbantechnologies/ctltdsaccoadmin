"use client";

import { AlertTriangle, CheckCircle2, Download, FileText, MinusCircle, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSetupSession } from "@/hooks/setupmode/actions";
import { downloadSetupReport } from "./reportPdf";

const ICON = {
  pass: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  warning: <AlertTriangle className="h-4 w-4 text-amber-500" />,
  fail: <XCircle className="h-4 w-4 text-red-600" />,
  skipped: <MinusCircle className="h-4 w-4 text-stone-400" />,
};
const TABLE =
  "w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200";
const THEAD = "border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500";
const TH = "whitespace-nowrap px-3 py-2 font-medium";
const TD = "px-3 py-2 align-top";

const when = (v) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
const kes = (v) =>
  v == null || v === "" ? "" : `KES ${Number(v).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function Heading({ children }) {
  return <h3 className="px-4 pb-2 pt-4 text-xs font-semibold uppercase tracking-wide text-stone-500">{children}</h3>;
}

/** The report frozen when a setup session closed. */
export default function SessionReport({ id, onDone }) {
  const { data: session, isLoading, isError } = useSetupSession(id);
  const r = session?.report || {};
  const added = r.added || {};
  const hasReport = !!r.closed_at;

  return (
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
          <FileText className="h-4 w-4 text-stone-500" /> Session report{session ? `: ${session.purpose}` : ""}
        </h2>
        <div className="flex gap-2">
          {hasReport && (
            <Button size="sm" onClick={() => downloadSetupReport(session)}>
              <Download className="h-3.5 w-3.5" /> Download PDF
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onDone}>Close</Button>
        </div>
      </div>
      {isLoading ? <p className="px-4 py-6 text-sm text-stone-500">Loading...</p>
        : isError ? <p className="m-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not load the report.</p>
        : !hasReport ? (
          <p className="px-4 py-6 text-sm text-stone-500">This session closed before session reports were kept, so there&apos;s no report for it.</p>
        ) : (
          <div className="pb-2">
            <dl className="grid gap-x-6 gap-y-3 px-4 pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div><dt className="text-xs text-stone-500">Started</dt><dd className="text-stone-800">{when(r.opened_at)}</dd><dd className="text-xs text-stone-500">{r.opened_by?.name}</dd></div>
              <div><dt className="text-xs text-stone-500">Closed</dt><dd className="text-stone-800">{when(r.closed_at)}</dd><dd className="text-xs text-stone-500">{r.closed_by?.name}</dd></div>
              <div><dt className="text-xs text-stone-500">Member emails not sent</dt><dd className="text-stone-800">{r.skipped_emails ?? 0}</dd></div>
              <div><dt className="text-xs text-stone-500">Closing note</dt><dd className="text-stone-800">{r.close_note || "-"}</dd></div>
            </dl>

            <Heading>Added during the session</Heading>
            <div className="overflow-x-auto border-y border-stone-200">
              <table className={TABLE}>
                <thead className={THEAD}><tr><th className={TH}>Type</th><th className={TH}>Count</th><th className={TH}>Total</th></tr></thead>
                <tbody>
                  <tr className="border-b border-stone-100"><td className={TD}>Members</td><td className={TD}>{added.members?.count ?? 0}</td><td className={TD}>{added.members?.with_email ?? 0} with an email</td></tr>
                  <tr className="border-b border-stone-100"><td className={TD}>Savings deposits</td><td className={TD}>{added.deposits?.count ?? 0}</td><td className={`${TD} tabular-nums`}>{kes(added.deposits?.total)}</td></tr>
                  <tr className="border-b border-stone-100"><td className={TD}>Fee payments</td><td className={TD}>{added.fee_payments?.count ?? 0}</td><td className={`${TD} tabular-nums`}>{kes(added.fee_payments?.total)}</td></tr>
                  <tr className="border-b border-stone-100"><td className={TD}>Loan repayments</td><td className={TD}>{added.loan_repayments?.count ?? 0}</td><td className={`${TD} tabular-nums`}>{kes(added.loan_repayments?.total)}</td></tr>
                  {(added.loans || []).map((l) => (
                    <tr key={l.method} className="border-b border-stone-100"><td className={TD}>Loans: {l.method}</td><td className={TD}>{l.count}</td><td className={`${TD} tabular-nums`}>{kes(l.total)}</td></tr>
                  ))}
                  <tr><td className={TD}>Journal batches</td><td className={TD}>{added.journal_batches ?? 0}</td><td className={TD}></td></tr>
                </tbody>
              </table>
            </div>

            <Heading>Closing checklist</Heading>
            <ul className="divide-y divide-stone-100 border-y border-stone-200">
              {(r.checks || []).map((c) => (
                <li key={c.key} className="flex gap-2 px-4 py-2 text-sm">
                  <span className="mt-0.5">{ICON[c.status]}</span>
                  <span><span className="font-medium text-stone-900">{c.title}.</span> <span className="text-stone-600">{c.summary}</span></span>
                </li>
              ))}
            </ul>

            {(r.overrides || []).length > 0 && (
              <>
                <Heading>Closed with failing checks</Heading>
                <div className="overflow-x-auto border-y border-stone-200">
                  <table className={TABLE}>
                    <thead className={THEAD}><tr><th className={TH}>Check</th><th className={TH}>Difference</th><th className={TH}>Reason</th><th className={TH}>By</th></tr></thead>
                    <tbody>
                      {r.overrides.map((o) => (
                        <tr key={o.key} className="border-b border-stone-100 last:border-0"><td className={TD}>{o.title}</td><td className={`${TD} tabular-nums`}>{kes(o.difference)}</td><td className={TD}>{o.reason}</td><td className={TD}>{o.by?.name}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {(r.staged_uploads || []).length > 0 && (
              <>
                <Heading>Uploads checked and approved</Heading>
                <div className="overflow-x-auto border-y border-stone-200">
                  <table className={TABLE}>
                    <thead className={THEAD}><tr><th className={TH}>When</th><th className={TH}>Type</th><th className={TH}>File</th><th className={TH}>Uploaded by</th><th className={TH}>Outcome</th><th className={TH}>Decided by</th><th className={TH}>Note</th></tr></thead>
                    <tbody>
                      {r.staged_uploads.map((u, i) => (
                        <tr key={i} className="border-b border-stone-100 last:border-0"><td className={`${TD} whitespace-nowrap`}>{when(u.at)}</td><td className={TD}>{u.kind}</td><td className={TD}>{u.file}</td><td className={TD}>{u.uploaded_by}</td><td className={TD}>{u.status}</td><td className={TD}>{u.decided_by}</td><td className={TD}>{u.undo_reason || u.note}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {(r.uploads || []).length > 0 && (
              <>
                <Heading>Uploads</Heading>
                <div className="overflow-x-auto border-y border-stone-200">
                  <table className={TABLE}>
                    <thead className={THEAD}><tr><th className={TH}>When</th><th className={TH}>Type</th><th className={TH}>File</th><th className={TH}>Saved</th><th className={TH}>Failed</th><th className={TH}>By</th></tr></thead>
                    <tbody>
                      {r.uploads.map((u) => (
                        <tr key={u.reference} className="border-b border-stone-100 last:border-0"><td className={`${TD} whitespace-nowrap`}>{when(u.at)}</td><td className={TD}>{u.type}</td><td className={TD}>{u.file || u.reference}</td><td className={TD}>{u.saved}</td><td className={TD}>{u.failed}</td><td className={TD}>{u.by}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
    </section>
  );
}
