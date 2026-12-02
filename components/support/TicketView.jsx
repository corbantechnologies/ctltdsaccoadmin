"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useFetchTicket, useSupportOptions } from "@/hooks/support/actions";
import { replyToTicket, updateTicket } from "@/services/support";
import { PORTAL, SACCO_CONFIG } from "@/lib/sacco-config";
import { IS_STAFF_PORTAL, LoginPagePill, PriorityBadge, StatusBadge, SUPPORT_BASE, errorText, fullDate, inputClass } from "./parts";

const MEMBERS_BASE = { admin: "/sacco-admin/members", superuser: "/superuser/members" }[PORTAL];

// Login-page tickets: what the person typed, and the member account it points to.
function LoginPageContact({ ticket }) {
  const match = ticket.matched_member;
  return (
    <div className="space-y-3 rounded-lg border border-rose-200 bg-white p-4 text-sm shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-stone-900">Could not sign in</h2>
        <LoginPagePill />
      </div>
      <p className="text-xs text-stone-500">
        Sent from the {ticket.portal || "member"}{" "}portal&apos;s login page, without signing in. Check who it is before changing anything.
      </p>
      <div className="space-y-1">
        <p className="text-xs font-medium text-stone-500">They typed</p>
        <p className="text-stone-900">{ticket.raised_by_name}</p>
        {ticket.raised_by_member_no && <p className="text-stone-600">Member no. {ticket.raised_by_member_no}</p>}
        {ticket.raised_by_phone && <p className="text-stone-600"><a className="hover:underline" href={`tel:${ticket.raised_by_phone}`}>{ticket.raised_by_phone}</a></p>}
        {ticket.raised_by_email
          ? <p className="break-all text-stone-600"><a className="hover:underline" href={`mailto:${ticket.raised_by_email}`}>{ticket.raised_by_email}</a></p>
          : <p className="text-stone-500">No email given: call them, replies can&apos;t be emailed.</p>}
      </div>
      <div className="space-y-1 border-t border-stone-100 pt-3">
        <p className="text-xs font-medium text-stone-500">Matching member</p>
        {match?.found ? (
          <>
            <p className="text-stone-900">
              {MEMBERS_BASE && match.member_no
                ? <Link className="hover:underline" href={`${MEMBERS_BASE}/${encodeURIComponent(match.member_no)}`}>{match.name}</Link>
                : match.name}
            </p>
            <p className="text-stone-600">Member no. {match.member_no}</p>
            <p className="break-all text-stone-600">{match.email || <span className="text-amber-700">No email on the account</span>}</p>
            {match.phone && <p className="text-stone-600">{match.phone}</p>}
            {!match.is_active && <p className="text-red-700">This account is inactive.</p>}
          </>
        ) : (
          <p className="text-amber-700">No member matches these details. Call them to confirm who they are.</p>
        )}
      </div>
      <p className="border-t border-stone-100 pt-3 text-xs text-stone-500">
        Common fixes: correct their email on the member page (Actions, Member No. &amp; Email), then send the activation link again.
      </p>
    </div>
  );
}

export default function TicketView({ number }) {
  const token = useAxiosAuth();
  const queryClient = useQueryClient();
  const { data: ticket, isLoading, isError } = useFetchTicket(number);
  const { data: options } = useSupportOptions();
  const [body, setBody] = useState("");
  const [internal, setInternal] = useState(false);
  const [replyStatus, setReplyStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const staff = IS_STAFF_PORTAL;

  const refresh = (data) => {
    queryClient.setQueryData(["support-ticket", number], data);
    queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    queryClient.invalidateQueries({ queryKey: ["support-summary"] });
  };

  const change = async (patch, done) => {
    try {
      refresh(await updateTicket(number, patch, token));
      if (done) toast.success(done);
    } catch (err) {
      toast.error(errorText(err));
    }
  };

  const send = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const values = { body, internal: staff && internal };
      if (staff && replyStatus) values.status = replyStatus;
      refresh(await replyToTicket(number, values, token));
      setBody("");
      setReplyStatus("");
      toast.success(internal ? "Note added" : staff ? "Reply sent" : "Message sent");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <p className="py-10 text-sm text-stone-500">Loading...</p>;
  if (isError || !ticket)
    return (
      <div className="w-full">
        <Link href={SUPPORT_BASE} className="text-sm text-stone-500 hover:underline">&larr; Support</Link>
        <p className="mt-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">This ticket could not be found.</p>
      </div>
    );

  const fromLoginPage = ticket.source === "login_page";
  const isRequester = !staff || (!fromLoginPage && ticket.portal !== "member");
  const closed = ["resolved", "closed"].includes(ticket.status);

  return (
    <div className="w-full">
      <Link href={SUPPORT_BASE} className="text-sm text-stone-500 hover:underline">&larr; {staff ? "Support desk" : "Support"}</Link>
      <div className="mb-4 mt-1 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="break-words text-xl font-semibold text-stone-900">{ticket.subject}</h1>
          <p className="mt-1 text-sm text-stone-600">
            <span className="font-mono text-xs">{ticket.number}</span> · {ticket.category_label} · opened {fullDate(ticket.created_at)}
            {fromLoginPage && " · from the login page"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge ticket={ticket} member={!staff} />
          {staff && <PriorityBadge ticket={ticket} />}
          {!staff && (closed
            ? <Button variant="outline" size="sm" onClick={() => change({ status: "open" }, "Opened again")}>Open again</Button>
            : <Button variant="outline" size="sm" onClick={() => change({ status: "resolved" }, "Marked as solved")}>Mark as solved</Button>)}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 rounded-lg border border-stone-200 bg-white shadow-sm">
          <ul className="space-y-3 p-4">
            {ticket.messages.map((m) => {
              const mine = staff ? m.from_staff : !m.from_staff;
              return (
                <li key={m.id}
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.internal ? "ml-auto border border-dashed border-amber-300 bg-amber-50" : mine ? "ml-auto bg-[color-mix(in_srgb,var(--primary)_10%,white)]" : "bg-stone-100"}`}>
                  <p className="whitespace-pre-line break-words text-stone-900">{m.body}</p>
                  <p className="mt-1 text-xs text-stone-500">
                    {m.author_name}
                    {m.internal ? " (private note)" : m.from_staff ? ` (${SACCO_CONFIG.shortName || SACCO_CONFIG.name})` : ""} · {fullDate(m.created_at)}
                  </p>
                </li>
              );
            })}
          </ul>
          <form onSubmit={send} className="space-y-2 border-t border-stone-100 p-4">
            <textarea required rows={4} maxLength={5000} value={body} onChange={(e) => setBody(e.target.value)} className={inputClass}
              placeholder={internal ? "A note only staff see" : fromLoginPage ? (ticket.raised_by_email ? "Reply by email (they can't sign in to read it here)" : "No email given: add a note of your call instead") : staff && !isRequester ? "Reply to the member (also emailed to them)" : closed ? "Write to open this request again" : "Write a reply"} />
            {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              {staff ? (
                <div className="flex flex-wrap items-center gap-3 text-sm text-stone-700">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={internal} onChange={(e) => setInternal(e.target.checked)} /> Private note</label>
                  {!internal && (
                    <select value={replyStatus} onChange={(e) => setReplyStatus(e.target.value)} className="px-3 py-2 rounded-md border border-stone-300 bg-white text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[var(--primary)] focus:ring-2 focus:ring-[color-mix(in_srgb,var(--primary)_18%,transparent)] disabled:bg-stone-50 disabled:opacity-60">
                      <option value="">{isRequester ? "Keep status" : "Then: waiting for member"}</option>
                      <option value="resolved">Then: resolved</option>
                      <option value="closed">Then: closed</option>
                    </select>
                  )}
                </div>
              ) : <span />}
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{internal ? "Add note" : "Send"}</Button>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          {staff && (
            <div className="space-y-3 rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-stone-900">Ticket</h2>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-500">Status</span>
                <select value={ticket.status} onChange={(e) => change({ status: e.target.value }, "Status changed")} className={inputClass}>
                  {(options?.statuses || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-500">Priority</span>
                <select value={ticket.priority} onChange={(e) => change({ priority: e.target.value }, "Priority changed")} className={inputClass}>
                  {(options?.priorities || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-500">Topic</span>
                <select value={ticket.category} onChange={(e) => change({ category: e.target.value }, "Topic changed")} className={inputClass}>
                  {(options?.categories || []).map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-stone-500">Handled by</span>
                <select value={ticket.assigned_to || ""} onChange={(e) => change({ assigned_to: e.target.value || null }, "Handler changed")} className={inputClass}>
                  <option value="">No one yet</option>
                  {(options?.admins || []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            </div>
          )}
          {staff && fromLoginPage ? (
            <LoginPageContact ticket={ticket} />
          ) : staff ? (
            <div className="space-y-1 rounded-lg border border-stone-200 bg-white p-4 text-sm shadow-sm">
              <h2 className="mb-2 text-sm font-semibold text-stone-900">Raised by</h2>
              <p className="text-stone-900">{ticket.raised_by_name}</p>
              <p className="text-stone-600">Member no. {ticket.raised_by_member_no}</p>
              {ticket.raised_by_email && <p className="break-all text-stone-600"><a className="hover:underline" href={`mailto:${ticket.raised_by_email}`}>{ticket.raised_by_email}</a></p>}
              {ticket.raised_by_phone && <p className="text-stone-600"><a className="hover:underline" href={`tel:${ticket.raised_by_phone}`}>{ticket.raised_by_phone}</a></p>}
              {ticket.portal && ticket.portal !== "member" && <p className="text-stone-600">From the {ticket.portal} portal</p>}
              {ticket.page && <p className="break-all text-xs text-stone-500">Page: {ticket.page}</p>}
            </div>
          ) : (
            <div className="space-y-1 rounded-lg border border-stone-200 bg-white p-4 text-sm text-stone-600 shadow-sm">
              <h2 className="mb-2 text-sm font-semibold text-stone-900">Need to talk?</h2>
              <p>Replies come here and to your email.</p>
              {SACCO_CONFIG.supportPhone && <p>Call <a className="text-stone-900 hover:underline" href={`tel:${SACCO_CONFIG.supportPhone}`}>{SACCO_CONFIG.supportPhone}</a></p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
