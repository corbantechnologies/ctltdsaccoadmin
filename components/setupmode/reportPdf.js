"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { SACCO_CONFIG } from "@/lib/sacco-config";

const STATUS = { pass: "Pass", warning: "Warning", fail: "Fail", skipped: "Skipped" };

const when = (v) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

const kes = (v) => (v == null || v === "" ? "" : `KES ${Number(v).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

/** The frozen session report as a PDF, for the SACCO's records. */
export function downloadSetupReport(session) {
  const r = session.report || {};
  const added = r.added || {};
  const doc = new jsPDF();
  const name = SACCO_CONFIG.name || "SACCO";
  let y = 18;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(`${name}: setup mode report`, 14, y);
  y += 7;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(r.purpose || session.purpose || "", 14, y);
  y += 4;

  autoTable(doc, {
    startY: y + 2,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.2 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 45 } },
    body: [
      ["Started", `${when(r.opened_at)} by ${r.opened_by?.name || ""}`],
      ["Closed", `${when(r.closed_at)} by ${r.closed_by?.name || ""}`],
      ["Closing note", r.close_note || "-"],
      ["Member emails not sent", String(r.skipped_emails ?? 0)],
    ],
  });

  const section = (title) => {
    y = doc.lastAutoTable.finalY + 9;
    if (y > 265) { doc.addPage(); y = 18; }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(title, 14, y);
    return y + 2;
  };

  const head = { fillColor: [245, 245, 244], textColor: [68, 64, 60], fontStyle: "bold" };

  autoTable(doc, {
    startY: section("Added during the session"),
    headStyles: head,
    styles: { fontSize: 9 },
    head: [["Type", "Count", "Total"]],
    body: [
      ["Members", String(added.members?.count ?? 0), `${added.members?.with_email ?? 0} with an email`],
      ["Savings deposits", String(added.deposits?.count ?? 0), kes(added.deposits?.total)],
      ["Fee payments", String(added.fee_payments?.count ?? 0), kes(added.fee_payments?.total)],
      ["Loan repayments", String(added.loan_repayments?.count ?? 0), kes(added.loan_repayments?.total)],
      ...(added.loans || []).map((l) => [`Loans: ${l.method}`, String(l.count), kes(l.total)]),
      ["Journal batches", String(added.journal_batches ?? 0), ""],
    ],
  });

  autoTable(doc, {
    startY: section("Closing checklist"),
    headStyles: head,
    styles: { fontSize: 8.5 },
    columnStyles: { 0: { cellWidth: 48 }, 1: { cellWidth: 18 } },
    head: [["Check", "Result", "Details"]],
    body: (r.checks || []).map((c) => [
      c.title,
      STATUS[c.status] || c.status,
      [c.summary, c.difference && c.difference !== "0.00" ? `Difference: ${kes(c.difference)}` : ""].filter(Boolean).join(" "),
    ]),
  });

  if ((r.overrides || []).length) {
    autoTable(doc, {
      startY: section("Closed with failing checks"),
      headStyles: head,
      styles: { fontSize: 8.5 },
      head: [["Check", "Difference", "Reason", "By"]],
      body: r.overrides.map((o) => [o.title, kes(o.difference), o.reason, o.by?.name || ""]),
    });
  }

  if ((r.staged_uploads || []).length) {
    autoTable(doc, {
      startY: section("Uploads checked and approved"),
      headStyles: head,
      styles: { fontSize: 8.5 },
      head: [["When", "Type", "File", "Uploaded by", "Outcome", "Decided by", "Note"]],
      body: r.staged_uploads.map((u) => [when(u.at), u.kind, u.file, u.uploaded_by, u.status, u.decided_by, u.undo_reason || u.note || ""]),
    });
  }

  if ((r.uploads || []).length) {
    autoTable(doc, {
      startY: section("Uploads"),
      headStyles: head,
      styles: { fontSize: 8.5 },
      head: [["When", "Type", "File", "Saved", "Failed", "By"]],
      body: r.uploads.map((u) => [when(u.at), u.type, u.file || u.reference, String(u.saved), String(u.failed), u.by]),
    });
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`Generated ${when(new Date())} · Page ${i} of ${pages}`, 14, 290);
  }
  const date = (r.closed_at || session.closed_at || "").slice(0, 10);
  doc.save(`setup-mode-report-${date || "session"}.pdf`);
}
