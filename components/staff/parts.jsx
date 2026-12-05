"use client";

import { Badge } from "@/components/ui/badge";

// Mirrors AREAS in the API (accounts/staff.py). `pages` are where each area
// lives in this portal, for the staff home page.
export const AREAS = [
  { key: "members", label: "Members", view: "See the members list and member profiles.", manage: "Add and edit members, reset passwords, send activation links.",
    pages: [{ label: "Members", href: "/sacco-admin/members" }] },
  { key: "savings", label: "Savings", view: "See savings accounts, deposits and withdrawals.", manage: "Record deposits, approve withdrawals, bulk uploads, savings types.",
    pages: [{ label: "Savings accounts", href: "/sacco-admin/saving-accounts" }, { label: "Deposits", href: "/sacco-admin/saving-deposits" }] },
  { key: "fees", label: "Fees", view: "See fee accounts and fee payments.", manage: "Record fee payments, bulk uploads, fee types.",
    pages: [{ label: "Fee accounts", href: "/sacco-admin/fee-payments" }] },
  { key: "loans", label: "Loans", view: "See loans, applications, repayments and guarantors.", manage: "Approve and disburse loans, record repayments, onboard existing loans, loan products.",
    pages: [{ label: "Loans", href: "/sacco-admin/loans" }, { label: "Loan applications", href: "/sacco-admin/loan-applications" }] },
  { key: "accounting", label: "Accounting", view: "See GL accounts, journals, transactions and upload history.", manage: "Post journals, reversals, month-end, periods, dividends, payment accounts.",
    pages: [{ label: "Accounting", href: "/sacco-admin/accounting" }, { label: "Transactions", href: "/sacco-admin/transactions" }] },
  { key: "reports", label: "Reports", view: "Run financial reports and statements.", manage: null,
    pages: [{ label: "Reports", href: "/sacco-admin/reports" }] },
  { key: "support", label: "Support desk", view: "Read support tickets.", manage: "Reply to, assign and close tickets.",
    pages: [{ label: "Support desk", href: "/sacco-admin/support" }] },
  { key: "audit", label: "Audit log", view: "See who did what in the admin portal.", manage: null,
    pages: [] },
];

export const inputClass =
  "h-9 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200";

export const labelClass = "mb-1 block text-sm font-medium text-stone-700";

export function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

const STATUS = {
  active: { label: "Active", variant: "success" },
  invited: { label: "Invite sent", variant: "info" },
  expired: { label: "Access ended", variant: "warning" },
  off: { label: "Switched off", variant: "secondary" },
};

export function StaffStatusBadge({ status }) {
  const s = STATUS[status] || { label: status, variant: "secondary" };
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

/** "Savings: change · Loans: view" */
export function permissionSummary(permissions = []) {
  return AREAS.map((a) => {
    if (permissions.includes(`${a.key}.manage`)) return `${a.label}: change`;
    if (permissions.includes(`${a.key}.view`)) return `${a.label}: view`;
    return null;
  }).filter(Boolean);
}

export function errorText(error, fallback = "Something went wrong. Try again.") {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return fallback;
  if (data.detail) return String(data.detail);
  const first = Object.entries(data)[0];
  if (!first) return fallback;
  const [field, value] = first;
  const msg = Array.isArray(value) ? value[0] : String(value);
  return field === "non_field_errors" ? msg : `${field.replace(/_/g, " ")}: ${msg}`;
}

/** Where the Staff & Roles pages live in this portal. */
export const STAFF_BASE = "/sacco-admin/staff";

/** Every area at its highest level: for someone helping set the SACCO up. */
export const ONBOARDING_ROLE = {
  name: "Onboarding support",
  description: "For Corban Technologies staff helping to set up the SACCO. Always give them an end date.",
  permissions: AREAS.map((a) => (a.manage ? `${a.key}.manage` : `${a.key}.view`)),
};

/**
 * The full list of what each permission allows, for the Permissions tab and
 * the role editor. Mirrors the API's checks in accounts/staff.py.
 */
export const PERMISSION_GUIDE = {
  members: {
    view: ["Members list and member profiles", "Next of kin", "Member summaries and statements"],
    manage: ["Add members, one by one or by CSV", "Edit member details", "Reset passwords and send activation links", "Add and edit next of kin"],
  },
  savings: {
    view: ["Savings accounts and balances", "Deposits and withdrawals", "Savings types"],
    manage: ["Record deposits, one by one or by CSV", "Approve or reject withdrawals", "Create and edit savings types"],
  },
  fees: {
    view: ["Fee accounts and balances", "Fee payments", "Fee types"],
    manage: ["Record fee payments, one by one or by CSV", "Create and edit fee types"],
  },
  loans: {
    view: ["Loans, schedules and balances", "Loan applications and guarantors", "Repayments, penalties and top-ups", "Loan products"],
    manage: ["Approve or reject loan applications", "Disburse loans", "Record repayments, penalties and processing fees", "Top up loans", "Onboard existing loans", "Create and edit loan products"],
  },
  accounting: {
    view: ["GL accounts and journals", "Transactions and upload history", "Payment accounts (bank, M-Pesa, cash)"],
    manage: ["Post journals and reversals", "Month-end, periods and dividends", "Create and edit GL accounts and payment accounts"],
  },
  reports: {
    view: ["Financial reports and statements", "Exports to PDF and Excel"],
    manage: [],
  },
  support: {
    view: ["Read support tickets"],
    manage: ["Reply to, assign and close tickets"],
  },
  audit: {
    view: ["The activity log: who did what, and when"],
    manage: [],
  },
};

/** What staff can never do, whatever their role. */
export const NEVER_FOR_STAFF = [
  "Change SACCO settings, branding or switches",
  "Change member registration fields",
  "Add, change or remove staff and roles",
  "Make anyone a SACCO admin",
  "Open or change SACCO admin and other staff accounts",
  "Use the superuser portal",
];

export function userTypeLabel(type) {
  return type === "hybrid" ? "Member and staff" : type === "staff" ? "Staff only" : "Member";
}
