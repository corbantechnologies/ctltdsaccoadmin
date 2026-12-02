"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LifeBuoy, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useFetchTickets, useSupportSummary } from "@/hooks/support/actions";
import { SACCO_CONFIG } from "@/lib/sacco-config";
import { IS_STAFF_PORTAL, LoginPagePill, PriorityBadge, StatusBadge, SUPPORT_BASE, inputClass, timeAgo } from "./parts";

const STAFF_VIEWS = [
  { key: "active", label: "Active", params: { status: "active" } },
  { key: "mine", label: "Assigned to me", params: { status: "active", mine: "1" } },
  { key: "unassigned", label: "Unassigned", params: { status: "active", unassigned: "1" } },
  { key: "login", label: "Can't sign in", params: { status: "active", source: "login_page" } },
  { key: "waiting", label: "Waiting for member", params: { status: "waiting" } },
  { key: "resolved", label: "Resolved", params: { status: "resolved" } },
  { key: "raised", label: "Raised by me", params: { raised_by_me: "1" } },
  { key: "all", label: "All", params: {} },
];

function Tiles({ summary }) {
  const tiles = [
    { label: "Needs a reply", value: summary?.needs_reply },
    { label: "Waiting for member", value: summary?.waiting },
    { label: "Unassigned", value: summary?.unassigned },
    { label: "High or urgent", value: summary?.urgent, bad: true },
  ];
  return (
    <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-lg border border-stone-200 bg-white px-4 py-3 shadow-sm">
          <p className="text-xs font-medium text-stone-500">{t.label}</p>
          <p className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${t.bad && t.value ? "text-red-600" : "text-stone-900"}`}>{t.value ?? "–"}</p>
        </div>
      ))}
    </div>
  );
}

export default function TicketList() {
  const router = useRouter();
  const [view, setView] = useState(IS_STAFF_PORTAL ? "active" : "all");
  const [q, setQ] = useState("");
  const params = { ...(STAFF_VIEWS.find((v) => v.key === view)?.params || {}), ...(q.trim() ? { q: q.trim() } : {}) };
  const { data: tickets = [], isLoading, isError } = useFetchTickets(params);
  const { data: summary } = useSupportSummary();
  const staff = IS_STAFF_PORTAL;

  return (
    <div className="w-full">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold text-stone-900">{staff ? "Support desk" : "Support"}</h1>
          <p className="mt-1 max-w-2xl text-sm text-stone-600">
            {staff
              ? "Issues members log in the member portal, and requests from people who can't sign in. Reply here; they get your reply by email too."
              : `Log an issue for ${SACCO_CONFIG.name} and follow the replies here.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => router.push(`${SUPPORT_BASE}/new`)}>
            <Plus className="h-4 w-4" /> {staff ? "Raise a ticket" : "Log an issue"}
          </Button>
        </div>
      </div>

      {staff && <Tiles summary={summary} />}
      {staff && summary?.login_page > 0 && view !== "login" && (
        <button type="button" onClick={() => setView("login")}
          className="mb-4 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm text-rose-800 hover:bg-rose-100">
          <span className="font-medium">
            {summary.login_page === 1 ? "1 person can't sign in." : `${summary.login_page} people can't sign in.`}
          </span>
          <span>They asked for help from the login page. Show them</span>
          <span aria-hidden="true">&rarr;</span>
        </button>
      )}
      {!staff && summary?.needs_reply > 0 && (
        <p className="mb-4 rounded-md border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-800">
          {summary.needs_reply === 1 ? "One of your requests needs your reply." : `${summary.needs_reply} of your requests need your reply.`}
        </p>
      )}

      <div className="rounded-lg border border-stone-200 bg-white shadow-sm">
        {staff && (
          <div className="flex flex-col gap-3 border-b border-stone-200 p-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-1">
              {STAFF_VIEWS.map((v) => (
                <button key={v.key} type="button" onClick={() => setView(v.key)}
                  className={`rounded-md px-2.5 py-1.5 text-sm ${view === v.key ? "bg-stone-900 font-medium text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"}`}>
                  {v.label}
                </button>
              ))}
            </div>
            <div className="relative w-full lg:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ticket, subject, name, number or phone" className={`${inputClass} pl-9`} />
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="px-4 py-10 text-sm text-stone-500">Loading...</p>
        ) : isError ? (
          <p className="m-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not load tickets. Refresh to try again.</p>
        ) : tickets.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <LifeBuoy className="mx-auto h-8 w-8 text-stone-300" />
            <p className="mt-3 font-medium text-stone-800">{staff ? "No tickets here" : "No requests yet"}</p>
            <p className="mt-1 text-sm text-stone-500">
              {staff ? "Nothing matches this view." : "When something is wrong, log an issue and the office will reply here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200">
              <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Ticket</th>
                  <th className="px-4 py-2.5 font-medium">Subject</th>
                  {staff && <th className="whitespace-nowrap px-4 py-2.5 font-medium">From</th>}
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Topic</th>
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Status</th>
                  {staff && <th className="whitespace-nowrap px-4 py-2.5 font-medium">Priority</th>}
                  {staff && <th className="whitespace-nowrap px-4 py-2.5 font-medium">Handled by</th>}
                  <th className="whitespace-nowrap px-4 py-2.5 font-medium">Last update</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {tickets.map((t) => (
                  <tr key={t.id} className="cursor-pointer hover:bg-stone-50" onClick={() => router.push(`${SUPPORT_BASE}/${t.number}`)}>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                      <Link href={`${SUPPORT_BASE}/${t.number}`} className="text-stone-900 hover:underline">{t.number}</Link>
                    </td>
                    <td className="min-w-[16rem] px-4 py-3 text-stone-900">
                      {t.subject}
                      {staff && t.source === "login_page" && <span className="ml-2 align-middle"><LoginPagePill /></span>}
                    </td>
                    {staff && (
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="text-stone-900">{t.raised_by_name}</span>
                        <span className="block text-xs text-stone-500">{t.raised_by_member_no}{t.portal && t.portal !== "member" ? ` · ${t.portal}` : ""}</span>
                      </td>
                    )}
                    <td className="whitespace-nowrap px-4 py-3 text-stone-600">{t.category_label}</td>
                    <td className="whitespace-nowrap px-4 py-3"><StatusBadge ticket={t} member={!staff} /></td>
                    {staff && <td className="whitespace-nowrap px-4 py-3"><PriorityBadge ticket={t} /></td>}
                    {staff && <td className="whitespace-nowrap px-4 py-3 text-stone-600">{t.assigned_to_name || <span className="text-stone-400">No one yet</span>}</td>}
                    <td className="whitespace-nowrap px-4 py-3 text-stone-600" title={t.last_activity_at}>{timeAgo(t.last_activity_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
