"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, HelpCircle } from "lucide-react";
import { areaForPath, useAccess } from "@/lib/access";

// "How do I...?": the everyday jobs, each with the clicks it takes and a
// button straight to the right page. Staff only see jobs their role allows.
// Keep the steps in the words the screens use.
const TASKS = [
  {
    q: "Record one member's deposit",
    steps: ["Open Deposits.", "Actions (top right) > Single Deposit.", "Pick the account, type the amount and date, Save."],
    href: "/sacco-admin/saving-deposits",
    go: "Open Deposits",
  },
  {
    q: "Record the month's deposits for everyone",
    steps: [
      "Pick the saving type and date, then Download template (it lists every member).",
      "Fill in only the Amount column and save the file.",
      "Choose the file and press Import.",
    ],
    href: "/sacco-admin/saving-deposits/upload",
    go: "Upload deposits",
  },
  {
    q: "Record loan repayments",
    steps: [
      "Pick the loan product and date, then Download template (it lists every open loan).",
      "Fill in the Amount paid on each loan (one row is fine).",
      "Check file, then Record repayments.",
    ],
    href: "/sacco-admin/loans/repayments/upload",
    go: "Record repayments",
  },
  {
    q: "Record fee payments",
    steps: ["Open Fee Payments.", "Actions > Record Fee Payment for one, or CSV Import for many.", "Fill in the amount and date, then save or import."],
    href: "/sacco-admin/fee-payments",
    go: "Open Fee Payments",
  },
  {
    q: "Approve and pay out a loan",
    steps: ["Open Loan Applications and pick the application.", "Check the details, then approve it.", "Disburse it when the money is sent."],
    href: "/sacco-admin/loan-applications",
    go: "Open applications",
  },
  {
    q: "Add new members",
    steps: ["Open Members.", "New Member > Single Member, or Bulk CSV Upload for many.", "Members with an email get a link to set their password."],
    href: "/sacco-admin/members",
    go: "Open Members",
  },
  {
    q: "Look up a member's savings and loans",
    steps: ["Open Members and search by name or number.", "Press Manage on the member.", "Savings, fees and loans are on their page."],
    href: "/sacco-admin/members",
    go: "Find a member",
    view: true,
  },
  {
    q: "Fix something recorded by mistake",
    steps: [
      "Don't record it again. Reverse it first.",
      "Pick the type (deposits, fees or repayments) and the wrong entries.",
      "Press Reverse, then record the correct entry.",
    ],
    href: "/sacco-admin/reversals",
    go: "Open reversals",
  },
  {
    q: "Print or download a report",
    steps: ["Open Reports.", "Pick the report and the dates.", "Export to PDF or Excel."],
    href: "/sacco-admin/reports",
    go: "Open Reports",
    view: true,
  },
];

export default function HowDoI() {
  const access = useAccess();
  const [open, setOpen] = useState(null);

  const allowed = (task) => {
    const area = areaForPath(task.href);
    if (area === "anyone") return true;
    if (area === "admins") return !access.isStaff;
    return access.can(area, task.view ? "view" : "manage");
  };
  const tasks = TASKS.filter(allowed);
  if (!tasks.length) return null;

  return (
    <div className="rounded-lg border border-stone-200 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-stone-100 px-4 py-3">
        <HelpCircle className="size-4 text-stone-500" />
        <h2 className="text-sm font-semibold text-stone-900">How do I…?</h2>
        <Link href="/sacco-admin/guide" className="ml-auto text-xs font-medium text-stone-500 hover:text-stone-900">
          Full guide
        </Link>
      </div>
      <ul className="grid divide-y divide-stone-100 md:grid-cols-2 md:divide-y-0">
        {tasks.map((t, i) => {
          const isOpen = open === i;
          return (
            <li key={t.q} className="md:border-b md:border-stone-100 md:odd:border-r">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-left text-sm text-stone-800 hover:bg-stone-50"
              >
                <span className="flex-1">{t.q}</span>
                <ChevronDown className={`size-4 shrink-0 text-stone-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>
              {isOpen && (
                <div className="space-y-2 px-4 pb-3">
                  <ol className="list-decimal space-y-0.5 pl-5 text-xs text-stone-600">
                    {t.steps.map((s) => <li key={s}>{s}</li>)}
                  </ol>
                  <Link
                    href={t.href}
                    className="inline-flex items-center gap-1 rounded-md bg-stone-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-stone-800"
                  >
                    {t.go} <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
