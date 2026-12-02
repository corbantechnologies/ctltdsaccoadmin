"use client";

import { PORTAL } from "@/lib/sacco-config";

/** Where the support pages live in this portal. */
export const SUPPORT_BASE = { member: "/member/support", admin: "/sacco-admin/support", superuser: "/superuser/support" }[PORTAL];
export const IS_STAFF_PORTAL = PORTAL !== "member";

export const inputClass =
  "block w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[var(--primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)]";

const STATUS_TONE = {
  open: "bg-sky-50 text-sky-700",
  in_progress: "bg-amber-50 text-amber-700",
  waiting: "bg-violet-50 text-violet-700",
  resolved: "bg-emerald-50 text-emerald-700",
  closed: "bg-stone-100 text-stone-600",
};

// Members read the status from their side of the conversation.
const MEMBER_STATUS = { open: "Received", in_progress: "Being worked on", waiting: "Needs your reply", resolved: "Solved", closed: "Closed" };

export function StatusBadge({ ticket, member = false }) {
  const label = member ? MEMBER_STATUS[ticket.status] : ticket.status_label;
  return <Pill className={STATUS_TONE[ticket.status]}>{label}</Pill>;
}

const PRIORITY_TONE = { low: "bg-stone-100 text-stone-600", normal: "bg-stone-100 text-stone-700", high: "bg-orange-50 text-orange-700", urgent: "bg-red-50 text-red-700" };

export function PriorityBadge({ ticket }) {
  return <Pill className={PRIORITY_TONE[ticket.priority]}>{ticket.priority_label}</Pill>;
}

/** Tickets sent from the login page by someone who could not sign in. */
export function LoginPagePill() {
  return <Pill className="bg-rose-50 text-rose-700">Can&apos;t sign in</Pill>;
}

export function Pill({ className = "", children }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{children}</span>;
}

export function timeAgo(value) {
  if (!value) return "";
  const then = new Date(value);
  const mins = Math.round((Date.now() - then.getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days} d ago`;
  return then.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
}

export function fullDate(value) {
  return value ? new Date(value).toLocaleString("en-KE", { dateStyle: "medium", timeStyle: "short" }) : "";
}

export function errorText(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return fallback;
  if (data.detail) return data.detail;
  const first = Object.values(data)[0];
  return Array.isArray(first) ? first[0] : String(first || fallback);
}
