"use client";

import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CheckCircle2, History, MailX, Send, UserPlus, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import useAxiosAuth from "@/hooks/authentication/useAxiosAuth";
import { useSetupMode, useSetupSessionMembers, useSetupSessions } from "@/hooks/setupmode/actions";
import { closeSetupMode, sendActivationLinks, startSetupMode, updateSetupMode } from "@/services/setupmode";

const TABLE =
  "w-full text-left text-sm [&_td:not(:first-child)]:border-l [&_td]:border-stone-100 [&_th:not(:first-child)]:border-l [&_th]:border-stone-200";
const THEAD = "border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500";
const TH = "whitespace-nowrap px-3 py-2 font-medium";
const TD = "px-3 py-2 align-top";
const INPUT =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-500 focus:outline-none focus:ring-2 focus:ring-stone-200";

const errorText = (err) => {
  const d = err?.response?.data;
  if (!d) return "Something went wrong. Please try again.";
  if (typeof d === "string") return d;
  if (d.detail) return d.detail;
  return Object.values(d).flat().join(" ");
};

const when = (v) =>
  v ? new Date(v).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

function Card({ title, icon: Icon, action, children }) {
  return (
    <section className="rounded-lg border border-stone-200 bg-white shadow-sm">
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-stone-200 px-4 py-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-stone-900">
            {Icon && <Icon className="h-4 w-4 text-stone-500" />} {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

function Toggle({ checked, onChange, disabled, label, hint }) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? "opacity-60" : "cursor-pointer"}`}>
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--primary)]" checked={checked} disabled={disabled}
        onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-medium text-stone-800">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

const PAUSES = [
  { key: "pause_loan_applications", label: "Pause member loan applications", hint: "Members see \"temporarily unavailable\" if they try to apply." },
  { key: "pause_withdrawals", label: "Pause member withdrawal requests", hint: "Only matters if withdrawals are switched on for your SACCO." },
];

function WhatItDoes() {
  return (
    <ul className="space-y-1.5 text-sm text-stone-600">
      <li>• Automatic emails to members are not sent: new account, deposit, fee and loan payment, loan status and disbursement. They are dropped, not saved for later.</li>
      <li>• Password resets, staff emails, M-Pesa receipts and anything a member does themselves still send.</li>
      <li>• Members can still sign in. They are not told.</li>
      <li>• When you close it, you choose which new members get their activation link.</li>
    </ul>
  );
}

function StartForm({ canStart }) {
  const token = useAxiosAuth();
  const qc = useQueryClient();
  const [purpose, setPurpose] = useState("");
  const [pauses, setPauses] = useState({ pause_loan_applications: true, pause_withdrawals: true });
  const [saving, setSaving] = useState(false);

  const start = async (e) => {
    e.preventDefault();
    if (!purpose.trim()) return toast.error("Say what you're entering, for example \"Opening balances from the old system\".");
    setSaving(true);
    try {
      await startSetupMode({ purpose: purpose.trim(), ...pauses }, token);
      toast.success("Setup mode is on. Member emails are paused.");
      qc.invalidateQueries({ queryKey: ["setup-mode"] });
      setPurpose("");
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title="Setup mode is off" icon={Wrench}>
      <form onSubmit={start} className="grid gap-5 p-4 lg:grid-cols-2">
        <div className="space-y-3">
          <p className="text-sm text-stone-700">
            Turn this on while you enter a SACCO&apos;s existing members, balances and loans, so members aren&apos;t sent an email for every record.
          </p>
          <WhatItDoes />
        </div>
        {canStart ? (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-stone-700" htmlFor="sm-purpose">What are you entering?</label>
              <input id="sm-purpose" className={INPUT} value={purpose} onChange={(e) => setPurpose(e.target.value)}
                placeholder="Opening balances from the old system" maxLength={200} />
            </div>
            <div className="space-y-3">
              {PAUSES.map((p) => (
                <Toggle key={p.key} label={p.label} hint={p.hint} checked={pauses[p.key]}
                  onChange={(v) => setPauses((prev) => ({ ...prev, [p.key]: v }))} />
              ))}
            </div>
            <Button type="submit" disabled={saving}>{saving ? "Starting..." : "Start setup mode"}</Button>
          </div>
        ) : (
          <p className="self-start rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-600">
            Only SACCO admins, and staff whose role can change members, savings and loans, can start setup mode.
          </p>
        )}
      </form>
    </Card>
  );
}

function OpenSession({ session, canClose, onClosed }) {
  const token = useAxiosAuth();
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const setPause = async (key, value) => {
    setBusy(true);
    try {
      await updateSetupMode({ [key]: value }, token);
      qc.invalidateQueries({ queryKey: ["setup-mode"] });
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  const close = async () => {
    setBusy(true);
    try {
      const closed = await closeSetupMode({ note: note.trim() }, token);
      toast.success("Setup mode is off. Member emails send again.");
      qc.invalidateQueries({ queryKey: ["setup-mode"] });
      onClosed(closed);
    } catch (err) {
      toast.error(errorText(err));
      setBusy(false);
    }
  };

  return (
    <Card title="Setup mode is on" icon={Wrench} action={<Badge variant="warning">On</Badge>}>
      <div className="grid gap-5 p-4 lg:grid-cols-2">
        <div className="space-y-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div className="col-span-2">
              <dt className="text-xs text-stone-500">Entering</dt>
              <dd className="font-medium text-stone-900">{session.purpose}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Started</dt>
              <dd className="text-stone-800">{when(session.opened_at)}</dd>
              <dd className="text-xs text-stone-500">{session.opened_by?.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">So far</dt>
              <dd className="text-stone-800">{session.members_added} members added</dd>
              <dd className="text-xs text-stone-500">{session.skipped_emails} member emails not sent</dd>
            </div>
          </dl>
          <div className="space-y-3 border-t border-stone-100 pt-4">
            {PAUSES.map((p) => (
              <Toggle key={p.key} label={p.label} hint={p.hint} checked={!!session[p.key]} disabled={!canClose || busy}
                onChange={(v) => setPause(p.key, v)} />
            ))}
          </div>
        </div>
        <div className="space-y-3">
          <WhatItDoes />
          {canClose ? (
            <div className="space-y-3 rounded-md border border-stone-200 bg-stone-50 p-3">
              <label className="block text-sm font-medium text-stone-700" htmlFor="sm-note">Closing note (optional)</label>
              <textarea id="sm-note" rows={2} className={INPUT} value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="Balances checked against the old ledger" />
              {confirming ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm text-stone-700">Member emails will send again from now on.</span>
                  <Button onClick={close} disabled={busy}>{busy ? "Closing..." : "Yes, close setup mode"}</Button>
                  <Button variant="outline" onClick={() => setConfirming(false)} disabled={busy}>Cancel</Button>
                </div>
              ) : (
                <Button onClick={() => setConfirming(true)}>Close setup mode</Button>
              )}
            </div>
          ) : (
            <p className="rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-600">
              A SACCO admin changes the pauses and closes setup mode.
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

/** After closing: choose which members added in the session get an activation link. */
export function ActivationPicker({ session, onDone }) {
  const token = useAxiosAuth();
  const { data: members = [], isLoading, isError } = useSetupSessionMembers(session.id);
  const canSend = (m) => !!m.email && !m.has_signed_in;
  const [chosen, setChosen] = useState(null);
  const [sending, setSending] = useState(false);
  // By default: everyone with an email who hasn't signed in yet.
  const selected = useMemo(
    () => chosen ?? new Set(members.filter(canSend).map((m) => m.member_no)),
    [chosen, members]
  );
  const toggle = (no) => {
    const next = new Set(selected);
    next.has(no) ? next.delete(no) : next.add(no);
    setChosen(next);
  };
  const sendable = members.filter(canSend);
  const allOn = sendable.length > 0 && sendable.every((m) => selected.has(m.member_no));

  const send = async () => {
    setSending(true);
    try {
      const r = await sendActivationLinks([...selected], token);
      toast.success(`Activation links sent to ${r.sent} member${r.sent === 1 ? "" : "s"}${r.failed ? `. ${r.failed} failed.` : "."}`);
      onDone?.();
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <Card title={`Send activation links: ${session.purpose}`} icon={UserPlus}
      action={onDone && <Button variant="outline" size="sm" onClick={onDone}>Not now</Button>}>
      <p className="border-b border-stone-100 px-4 py-3 text-sm text-stone-600">
        These members were added while setup mode was on, so they haven&apos;t had an email yet. Choose who should get their activation link now.
        You can come back to this later from the history below.
      </p>
      {isLoading ? <p className="px-4 py-6 text-sm text-stone-500">Loading...</p>
        : isError ? <p className="m-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not load the members.</p>
        : members.length === 0 ? <p className="px-4 py-6 text-sm text-stone-500">No members were added during this session.</p>
        : (
          <>
            <div className="max-h-[28rem] overflow-auto">
              <table className={TABLE}>
                <thead className={`${THEAD} sticky top-0`}>
                  <tr>
                    <th className={`${TH} w-10`}>
                      <input type="checkbox" aria-label="Choose all" className="h-4 w-4 accent-[var(--primary)]" checked={allOn}
                        onChange={(e) => setChosen(new Set(e.target.checked ? sendable.map((m) => m.member_no) : []))} />
                    </th>
                    <th className={TH}>Member No.</th>
                    <th className={TH}>Name</th>
                    <th className={TH}>Email</th>
                    <th className={TH}>Signed in</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.member_no} className="border-b border-stone-100 last:border-0">
                      <td className={TD}>
                        <input type="checkbox" aria-label={`Choose ${m.name}`} className="h-4 w-4 accent-[var(--primary)]"
                          disabled={!m.email} checked={selected.has(m.member_no)} onChange={() => toggle(m.member_no)} />
                      </td>
                      <td className={`${TD} whitespace-nowrap font-mono text-xs`}>{m.member_no}</td>
                      <td className={TD}>{m.name}</td>
                      <td className={TD}>{m.email || <span className="text-stone-400">No email</span>}</td>
                      <td className={TD}>{m.has_signed_in ? <Badge variant="success">Yes</Badge> : <span className="text-stone-400">Not yet</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 px-4 py-3">
              <p className="text-sm text-stone-600">{selected.size} of {members.length} chosen</p>
              <Button onClick={send} disabled={sending || selected.size === 0}>
                <Send className="h-4 w-4" /> {sending ? "Sending..." : `Send to ${selected.size} member${selected.size === 1 ? "" : "s"}`}
              </Button>
            </div>
          </>
        )}
    </Card>
  );
}

function HistoryCard({ onPick }) {
  const { data: sessions = [], isLoading } = useSetupSessions();
  return (
    <Card title="History" icon={History}>
      {isLoading ? <p className="px-4 py-6 text-sm text-stone-500">Loading...</p> : sessions.length === 0 ? (
        <p className="px-4 py-6 text-sm text-stone-500">Setup mode hasn&apos;t been used yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr>
                <th className={TH}>Entering</th>
                <th className={TH}>Started</th>
                <th className={TH}>Closed</th>
                <th className={TH}>Members added</th>
                <th className={TH}>Emails not sent</th>
                <th className={TH}></th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className="border-b border-stone-100 last:border-0">
                  <td className={TD}>
                    <p className="font-medium text-stone-900">{s.purpose}</p>
                    {s.close_note && <p className="text-xs text-stone-500">{s.close_note}</p>}
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{when(s.opened_at)}<p className="text-xs text-stone-500">{s.opened_by?.name}</p></td>
                  <td className={`${TD} whitespace-nowrap`}>
                    {s.status === "open" ? <Badge variant="warning">Still on</Badge> : <>{when(s.closed_at)}<p className="text-xs text-stone-500">{s.closed_by?.name}</p></>}
                  </td>
                  <td className={TD}>{s.members_added}</td>
                  <td className={TD}><span className="inline-flex items-center gap-1"><MailX className="h-3.5 w-3.5 text-stone-400" />{s.skipped_emails}</span></td>
                  <td className={TD}>
                    {s.status === "closed" && s.members_added > 0 && (
                      <button type="button" onClick={() => onPick(s)} className="whitespace-nowrap text-sm font-medium text-[var(--primary)] hover:underline">
                        Activation links
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

export default function SetupModePage() {
  const { data, isLoading, isError } = useSetupMode();
  const [picking, setPicking] = useState(null);

  return (
    <div className="w-full space-y-4">
      <div>
        <h1 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-stone-900">
          <Wrench className="h-5 w-5 text-[var(--accent)]" /> Setup mode
        </h1>
        <p className="text-xs text-stone-500">For entering existing records without emailing members about each one.</p>
      </div>
      {isLoading ? <p className="text-sm text-stone-500">Loading...</p>
        : isError ? <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">Could not load setup mode. Refresh to try again.</p>
        : data?.on ? <OpenSession session={data.session} canClose={data.can_close} onClosed={(s) => setPicking(s)} />
        : (
          <>
            {picking && (
              <ActivationPicker key={picking.id} session={picking} onDone={() => setPicking(null)} />
            )}
            {!picking && <StartForm canStart={data?.can_start} />}
            {picking && (
              <p className="flex items-center gap-2 text-sm text-stone-600">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Setup mode is off. Member emails send again.
              </p>
            )}
          </>
        )}
      <HistoryCard onPick={(s) => { setPicking(s); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
    </div>
  );
}
